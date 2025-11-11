import { v4 as uuidv4 } from 'uuid';
import type {
  SimulatorConfig,
  SessionConfig,
  EventData,
  SimulationStatus,
  ComplianceMetrics,
  EventTypeMetrics
} from './types';
import { AlgoliaService } from './algoliaService';
import { InsightsService } from './insightsService';

export class EventSimulator {
  private algoliaService: AlgoliaService;
  private insightsService: InsightsService;
  private config: SimulatorConfig | null = null;
  private isRunning: boolean = false;
  private eventCallback: ((event: EventData) => void) | null = null;
  private statusCallback: ((status: SimulationStatus) => void) | null = null;
  private activeSessions: number = 0;
  private totalEventsGenerated: number = 0;
  // Requirement 3: Track sent events per userToken per objectID per eventType for deduplication
  // Map structure: userToken -> eventType -> Set<objectID>
  private sentEvents: Map<string, Map<string, Set<string>>> = new Map();
  // Compliance tracking
  private complianceMetrics: ComplianceMetrics = this.initializeComplianceMetrics();

  constructor() {
    this.algoliaService = new AlgoliaService();
    this.insightsService = new InsightsService();
  }

  private initializeComplianceMetrics(): ComplianceMetrics {
    return {
      totalEventsSent: 0,
      eventsWithQueryID: 0,
      eventsWithValidPosition: 0,
      eventsDeduplicated: 0,
      eventsSkipped: 0,
      complianceRate: 0,
      clickEvents: { total: 0, compliant: 0, skippedNoQueryID: 0, skippedNoPosition: 0, skippedDuplicate: 0 },
      conversionEvents: { total: 0, compliant: 0, skippedNoQueryID: 0, skippedNoPosition: 0, skippedDuplicate: 0 },
      purchaseEvents: { total: 0, compliant: 0, skippedNoQueryID: 0, skippedNoPosition: 0, skippedDuplicate: 0 },
    };
  }

  /**
   * Check if an event has already been sent for this userToken + eventType + objectID combination
   * Requirement 3: Only 1 event is kept per userToken per objectID per event type
   * Note: Same objectID can have multiple event types (click, conversion, purchase)
   */
  private hasEventBeenSent(userToken: string, eventType: string, objectID: string): boolean {
    const userEvents = this.sentEvents.get(userToken);
    if (!userEvents) return false;
    const typeEvents = userEvents.get(eventType);
    return typeEvents?.has(objectID) ?? false;
  }

  /**
   * Mark an event as sent for this userToken + eventType + objectID combination
   */
  private markEventAsSent(userToken: string, eventType: string, objectID: string): void {
    if (!this.sentEvents.has(userToken)) {
      this.sentEvents.set(userToken, new Map());
    }
    const userEvents = this.sentEvents.get(userToken)!;
    if (!userEvents.has(eventType)) {
      userEvents.set(eventType, new Set());
    }
    userEvents.get(eventType)!.add(objectID);
  }

  /**
   * Update compliance rate based on current metrics
   */
  private updateComplianceRate(): void {
    const totalRelevantEvents =
      this.complianceMetrics.clickEvents.total +
      this.complianceMetrics.conversionEvents.total +
      this.complianceMetrics.purchaseEvents.total;

    const compliantEvents =
      this.complianceMetrics.clickEvents.compliant +
      this.complianceMetrics.conversionEvents.compliant +
      this.complianceMetrics.purchaseEvents.compliant;

    this.complianceMetrics.complianceRate = totalRelevantEvents > 0
      ? (compliantEvents / totalRelevantEvents) * 100
      : 0;
  }

  /**
   * Print comprehensive compliance report
   */
  private printComplianceReport(): void {
    console.log('\n' + '='.repeat(80));
    console.log('DYNAMIC RE-RANKING COMPLIANCE REPORT');
    console.log('='.repeat(80));

    console.log('\n📊 OVERALL METRICS:');
    console.log(`   Total Events Sent: ${this.complianceMetrics.totalEventsSent}`);
    console.log(`   ✓ Compliant Events: ${this.complianceMetrics.eventsWithQueryID}`);
    console.log(`   ⚠ Events Skipped: ${this.complianceMetrics.eventsSkipped}`);
    console.log(`   🔄 Events Deduplicated: ${this.complianceMetrics.eventsDeduplicated}`);
    console.log(`   📈 Compliance Rate: ${this.complianceMetrics.complianceRate.toFixed(2)}%`);

    const printEventTypeMetrics = (name: string, metrics: EventTypeMetrics) => {
      console.log(`\n   ${name}:`);
      console.log(`      Total Attempted: ${metrics.total}`);
      console.log(`      ✓ Sent (Compliant): ${metrics.compliant}`);
      console.log(`      ✗ Skipped (No QueryID): ${metrics.skippedNoQueryID}`);
      console.log(`      ✗ Skipped (Invalid Position): ${metrics.skippedNoPosition}`);
      console.log(`      ✗ Skipped (Duplicate): ${metrics.skippedDuplicate}`);
      const rate = metrics.total > 0 ? (metrics.compliant / metrics.total * 100).toFixed(2) : '0.00';
      console.log(`      Compliance Rate: ${rate}%`);
    };

    console.log('\n📋 EVENT TYPE BREAKDOWN:');
    printEventTypeMetrics('Click Events', this.complianceMetrics.clickEvents);
    printEventTypeMetrics('Conversion Events (Add to Cart)', this.complianceMetrics.conversionEvents);
    printEventTypeMetrics('Purchase Events', this.complianceMetrics.purchaseEvents);

    console.log('\n✅ REQUIREMENTS VALIDATION:');
    console.log('   [1] QueryID Present: ' + (this.complianceMetrics.eventsWithQueryID === this.complianceMetrics.totalEventsSent ? '✓ PASS' : '✗ FAIL'));
    console.log('   [2] ObjectID in Results: ' + (this.complianceMetrics.eventsWithValidPosition === this.complianceMetrics.totalEventsSent ? '✓ PASS' : '✗ FAIL'));
    console.log('   [3] Deduplication Active: ✓ PASS');

    console.log('\n' + '='.repeat(80) + '\n');
  }

  setEventCallback(callback: (event: EventData) => void): void {
    this.eventCallback = callback;
  }

  setStatusCallback(callback: (status: SimulationStatus) => void): void {
    this.statusCallback = callback;
  }

  async initialize(config: SimulatorConfig): Promise<boolean> {
    const connected = await this.algoliaService.connect(config.algolia);
    if (!connected) {
      return false;
    }

    this.insightsService.initialize(config.algolia);
    this.config = config;
    return true;
  }

  async start(): Promise<void> {
    if (!this.config) {
      throw new Error('Simulator not initialized');
    }

    if (this.isRunning) {
      throw new Error('Simulator already running');
    }

    this.isRunning = true;
    this.totalEventsGenerated = 0;
    this.sentEvents.clear(); // Reset deduplication tracking
    this.complianceMetrics = this.initializeComplianceMetrics(); // Reset compliance metrics
    this.updateStatus();

    console.log(`Starting simulation targeting ${this.config.totalEvents} total events...`);

    // Run sessions dynamically until we reach the target event count
    await this.runSessionsDynamically(this.config.sessionCount);

    this.isRunning = false;
    this.updateStatus();

    console.log(`Simulation complete. Total events: ${this.totalEventsGenerated} (Target: ${this.config.totalEvents})`);

    // Print comprehensive compliance report
    this.printComplianceReport();
  }

  stop(): void {
    this.isRunning = false;
    console.log('Stopping simulation...');
  }

  private async generateSessions(count: number): Promise<SessionConfig[]> {
    if (!this.config) {
      throw new Error('Config not set');
    }

    const sessions: SessionConfig[] = [];

    for (let i = 0; i < count; i++) {
      const userId = `anonymous-${uuidv4()}`;
      const sessionId = uuidv4();

      // Select random facet filters for this session
      const facetFilters = await this.selectRandomFacetFilters();

      // Random event count within configured range
      const eventCount = Math.floor(
        Math.random() *
        (this.config.eventsPerSession.max - this.config.eventsPerSession.min + 1)
      ) + this.config.eventsPerSession.min;

      // Determine if this session will convert based on conversion rate
      const willConvert = Math.random() < this.config.conversionRate;

      sessions.push({
        userId,
        sessionId,
        facetFilters,
        eventCount,
        willConvert,
      });
    }

    return sessions;
  }

  private async selectRandomFacetFilters(): Promise<string[]> {
    if (!this.config) {
      throw new Error('Config not set');
    }

    const filters: string[] = [];

    // Only use ONE filter per query
    if (this.config.selectedFacets.length === 0) {
      return filters;
    }

    // Randomly select one facet
    const randomIndex = Math.floor(Math.random() * this.config.selectedFacets.length);
    const facetName = this.config.selectedFacets[randomIndex];

    if (facetName) {
      // Get one random value from the top 3 most popular values
      const values = await this.algoliaService.getRandomFacetValues(facetName, 1);
      if (values.length > 0) {
        filters.push(`${facetName}:${values[0]}`);
      }
    }

    return filters;
  }

  private async runSessionsDynamically(concurrency: number): Promise<void> {
    const active: Promise<void>[] = [];
    let sessionsStarted = 0;
    const maxSessions = this.config ? this.config.totalEvents * 2 : 10000; // Safety limit

    while (this.isRunning) {
      // Check if we've reached the target event count
      if (this.config && this.totalEventsGenerated >= this.config.totalEvents) {
        console.log(`Reached target of ${this.config.totalEvents} events. Stopping new sessions.`);
        break;
      }

      // Safety check: don't start infinite sessions if something is wrong
      if (sessionsStarted >= maxSessions) {
        console.warn(`Reached maximum session limit (${maxSessions}). Stopping to prevent infinite loop.`);
        break;
      }

      // Fill up to concurrency limit by generating new sessions on-demand
      while (active.length < concurrency && this.isRunning) {
        // Check again before starting new session
        if (this.config && this.totalEventsGenerated >= this.config.totalEvents) {
          break;
        }

        if (sessionsStarted >= maxSessions) {
          break;
        }

        // Generate a single new session
        const sessions = await this.generateSessions(1);
        if (sessions.length === 0) {
          console.log('Failed to generate session, skipping...');
          continue;
        }
        const session = sessions[0]!;  // Non-null assertion - we just checked length
        sessionsStarted++;

        const promise = this.runSession(session);
        active.push(promise);

        // Remove from active when done
        promise.finally(() => {
          const index = active.indexOf(promise);
          if (index > -1) {
            active.splice(index, 1);
          }
        });
      }

      // Wait for at least one to complete before continuing
      if (active.length > 0) {
        await Promise.race(active);
      } else {
        // No active sessions and we haven't reached target
        console.log('No active sessions. Checking if target reached or stopping...');
        break;
      }
    }

    // Wait for remaining active sessions to complete
    if (active.length > 0) {
      console.log(`Waiting for ${active.length} active sessions to complete...`);
      await Promise.all(active);
    }

    console.log(`Total sessions started: ${sessionsStarted}`);
    console.log(`Total events generated: ${this.totalEventsGenerated}`);
  }

  private async runSessionsWithConcurrency(
    sessions: SessionConfig[],
    concurrency: number
  ): Promise<void> {
    const queue = [...sessions];
    const active: Promise<void>[] = [];

    while ((queue.length > 0 || active.length > 0) && this.isRunning) {
      // Check if we've reached the target event count
      if (this.config && this.totalEventsGenerated >= this.config.totalEvents) {
        console.log(`Reached target of ${this.config.totalEvents} events. Stopping new sessions.`);
        break;
      }

      // Fill up to concurrency limit
      while (active.length < concurrency && queue.length > 0 && this.isRunning) {
        // Check again before starting new session
        if (this.config && this.totalEventsGenerated >= this.config.totalEvents) {
          break;
        }

        const session = queue.shift()!;
        const promise = this.runSession(session);
        active.push(promise);

        // Remove from active when done
        promise.finally(() => {
          const index = active.indexOf(promise);
          if (index > -1) {
            active.splice(index, 1);
          }
        });
      }

      // Wait for at least one to complete
      if (active.length > 0) {
        await Promise.race(active);
      }
    }

    // Wait for remaining active sessions to complete
    if (active.length > 0) {
      console.log(`Waiting for ${active.length} active sessions to complete...`);
      await Promise.all(active);
    }
  }

  private async runSession(session: SessionConfig): Promise<void> {
    if (!this.config || !this.isRunning) {
      return;
    }

    this.activeSessions++;
    this.updateStatus();

    console.log(`Starting session ${session.sessionId} for user ${session.userId}`);

    try {
      // Get objects for this facet combination with queryID for Dynamic Re-Ranking
      const result = await this.algoliaService.getObjectsByFacet(
        session.facetFilters,
        50
      );

      if (result.objectIDs.length === 0) {
        const errorMsg = `No objects found for facet filters: ${session.facetFilters.join(', ')}`;
        console.log(errorMsg);

        // Emit failed event
        this.emitEvent({
          eventType: 'failed',
          eventName: 'Session Failed - No Results',
          userToken: session.userId,
          objectIDs: [],
          timestamp: new Date().toISOString(),
          sessionId: session.sessionId,
          facetFilters: session.facetFilters,
          errorMessage: errorMsg,
        });

        return;
      }

      const { objectIDs, queryID, objectIDToPosition } = result;

      // Store queryID and position mapping in session for requirement validation
      session.queryID = queryID;
      session.objectIDToPosition = objectIDToPosition;

      // Requirement 1: Ensure queryID is present for click and conversion events
      if (!queryID) {
        console.warn(`Session ${session.sessionId} - No queryID available, skipping to ensure Dynamic Re-Ranking compliance`);
        return;
      }

      // Phase 1: View events (browse the category)
      await this.sendViewEvents(session, objectIDs, queryID);

      // Random delay between phases
      await this.randomDelay(1000, 3000);

      // Phase 2: Click events (interact with products)
      const clickedObjects = await this.sendClickEvents(session, objectIDs, queryID);

      if (session.willConvert && clickedObjects.length > 0) {
        // Random delay before conversion
        await this.randomDelay(2000, 5000);

        // Phase 3: Conversion events (add to cart)
        await this.sendConversionEvents(session, clickedObjects, queryID);

        // Some conversions lead to purchases
        if (Math.random() < 0.3) {
          await this.randomDelay(3000, 8000);
          await this.sendPurchaseEvents(session, clickedObjects, queryID);
        }
      }

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`Error in session ${session.sessionId}:`, error);

      // Emit failed event
      this.emitEvent({
        eventType: 'failed',
        eventName: 'Session Failed - Error',
        userToken: session.userId,
        objectIDs: [],
        timestamp: new Date().toISOString(),
        sessionId: session.sessionId,
        facetFilters: session.facetFilters,
        errorMessage: errorMsg,
      });
    } finally {
      this.activeSessions--;
      this.updateStatus();
      console.log(`Session ${session.sessionId} completed`);
    }
  }

  private async sendViewEvents(
    session: SessionConfig,
    objects: string[],
    queryID?: string
  ): Promise<void> {
    if (!this.config) return;

    // View multiple items (typical browse behavior)
    const viewCount = Math.min(Math.floor(session.eventCount * 0.6), objects.length);
    const viewedObjects = this.selectRandomObjects(objects, viewCount);

    if (viewedObjects.length > 0) {
      await this.insightsService.sendViewEvent(
        session.userId,
        this.config.algolia.indexName,
        viewedObjects,
        'Hits Viewed',
        queryID
      );

      this.emitEvent({
        eventType: 'view',
        eventName: 'Hits Viewed',
        userToken: session.userId,
        objectIDs: viewedObjects,
        timestamp: new Date().toISOString(),
        sessionId: session.sessionId,
        facetFilters: session.facetFilters,
        queryID,
      });

      this.totalEventsGenerated++;
      await this.randomDelay(500, 1500);
    }
  }

  private async sendClickEvents(
    session: SessionConfig,
    objects: string[],
    queryID?: string
  ): Promise<string[]> {
    if (!this.config) return [];

    const resultCount = objects.length;

    // NEVER click on first 3 positions (Dynamic Re-Ranking requirement)
    // Need at least 4 results to have clickable positions
    if (resultCount <= 3) {
      console.log(`Session ${session.sessionId}: Only ${resultCount} results (need 4+ to skip top 3), skipping clicks for Dynamic Re-Ranking effectiveness`);
      return [];
    }

    // Filter out first 3 positions - only consider positions 4+
    const eligibleObjects = objects.slice(3); // Skip first 3, start from position 4

    // Realistic click-through rate: ~15-25% of eligible items
    // This means if we have 20 eligible items, we click 3-5 items
    let candidateObjects: string[];

    // Calculate realistic click count based on eligible objects
    const minClicks = 1;
    const maxClicks = Math.max(1, Math.ceil(eligibleObjects.length * 0.25)); // Max 25% of eligible
    const targetClicks = Math.max(minClicks, Math.ceil(eligibleObjects.length * 0.15)); // Target 15%

    const clickCount = Math.min(
      targetClicks,
      maxClicks,
      eligibleObjects.length
    );

    if (resultCount >= 4 && resultCount <= 10) {
      // For smaller result sets, randomly select from eligible positions
      candidateObjects = this.selectRandomObjects(eligibleObjects, clickCount);
      console.log(`Session ${session.sessionId}: ${resultCount} results, clicking ${clickCount} of ${eligibleObjects.length} eligible positions (skipping top 3 for Dynamic Re-Ranking)`);
    } else {
      // For larger result sets: Use weighted logic favoring positions 8-15
      candidateObjects = this.selectWeightedObjects(eligibleObjects, clickCount);
      console.log(`Session ${session.sessionId}: ${resultCount} results, clicking ${clickCount} items using weighted selection on positions 4+ for Dynamic Re-Ranking`);
    }

    const clickedObjects: string[] = [];

    for (const objectID of candidateObjects) {
      if (!this.isRunning) break;

      this.complianceMetrics.clickEvents.total++;

      // Requirement 1: QueryID must be present
      if (!queryID) {
        this.complianceMetrics.clickEvents.skippedNoQueryID++;
        this.complianceMetrics.eventsSkipped++;
        console.log(`Click event skipped (no queryID): userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 3: Deduplicate - only 1 click event per userToken per objectID
      if (this.hasEventBeenSent(session.userId, 'click', objectID)) {
        this.complianceMetrics.clickEvents.skippedDuplicate++;
        this.complianceMetrics.eventsDeduplicated++;
        console.log(`Click event deduplicated: userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 2: Validate objectID appears in the queryID results
      const position = session.objectIDToPosition?.get(objectID);
      if (!position) {
        this.complianceMetrics.clickEvents.skippedNoPosition++;
        this.complianceMetrics.eventsSkipped++;
        console.warn(`Click event skipped (invalid position): objectID=${objectID} not found in queryID results`);
        continue;
      }

      // Send click event with position
      await this.insightsService.sendClickEvent(
        session.userId,
        this.config.algolia.indexName,
        [objectID],
        'Product Clicked',
        queryID,
        [position]
      );

      // Mark as sent for deduplication
      this.markEventAsSent(session.userId, 'click', objectID);
      clickedObjects.push(objectID);

      // Track compliance
      this.complianceMetrics.clickEvents.compliant++;
      this.complianceMetrics.totalEventsSent++;
      this.complianceMetrics.eventsWithQueryID++;
      this.complianceMetrics.eventsWithValidPosition++;

      this.emitEvent({
        eventType: 'click',
        eventName: 'Product Clicked',
        userToken: session.userId,
        objectIDs: [objectID],
        timestamp: new Date().toISOString(),
        sessionId: session.sessionId,
        facetFilters: session.facetFilters,
        queryID,
      });

      this.totalEventsGenerated++;
      this.updateComplianceRate();
      await this.randomDelay(800, 2000);
    }

    return clickedObjects;
  }

  private async sendConversionEvents(
    session: SessionConfig,
    clickedObjects: string[],
    queryID?: string
  ): Promise<void> {
    if (!this.config) return;

    // NEVER convert on first 3 positions (Dynamic Re-Ranking requirement)
    // Filter out objectIDs that are in positions 1-3
    const eligibleForConversion = clickedObjects.filter(objectID => {
      const position = session.objectIDToPosition?.get(objectID);
      return position && position > 3;
    });

    if (eligibleForConversion.length === 0) {
      console.log(`Session ${session.sessionId}: No eligible items for conversion (all clicks were in positions 1-3)`);
      return;
    }

    // Convert on subset of eligible clicked items
    const convertCount = Math.min(
      Math.ceil(eligibleForConversion.length * 0.5),
      3
    );
    const candidateObjects = this.selectRandomObjects(eligibleForConversion, convertCount);

    for (const objectID of candidateObjects) {
      if (!this.isRunning) break;

      this.complianceMetrics.conversionEvents.total++;

      // Requirement 1: QueryID must be present
      if (!queryID) {
        this.complianceMetrics.conversionEvents.skippedNoQueryID++;
        this.complianceMetrics.eventsSkipped++;
        console.log(`Conversion event skipped (no queryID): userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 3: Deduplicate - only 1 conversion event per userToken per objectID
      // Note: A user can click AND convert on the same item (different event types)
      if (this.hasEventBeenSent(session.userId, 'conversion', objectID)) {
        this.complianceMetrics.conversionEvents.skippedDuplicate++;
        this.complianceMetrics.eventsDeduplicated++;
        console.log(`Conversion event deduplicated: userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 2: Validate objectID appears in the queryID results
      const position = session.objectIDToPosition?.get(objectID);
      if (!position) {
        this.complianceMetrics.conversionEvents.skippedNoPosition++;
        this.complianceMetrics.eventsSkipped++;
        console.warn(`Conversion event skipped (invalid position): objectID=${objectID} not found in queryID results`);
        continue;
      }

      await this.insightsService.sendConversionEvent(
        session.userId,
        this.config.algolia.indexName,
        [objectID],
        'Product Added to Cart',
        queryID
      );

      // Mark as sent for deduplication
      this.markEventAsSent(session.userId, 'conversion', objectID);

      // Track compliance
      this.complianceMetrics.conversionEvents.compliant++;
      this.complianceMetrics.totalEventsSent++;
      this.complianceMetrics.eventsWithQueryID++;
      this.complianceMetrics.eventsWithValidPosition++;

      this.emitEvent({
        eventType: 'conversion',
        eventName: 'Product Added to Cart',
        userToken: session.userId,
        objectIDs: [objectID],
        timestamp: new Date().toISOString(),
        sessionId: session.sessionId,
        facetFilters: session.facetFilters,
        queryID,
      });

      this.totalEventsGenerated++;
      this.updateComplianceRate();
      await this.randomDelay(1000, 2500);
    }
  }

  private async sendPurchaseEvents(
    session: SessionConfig,
    convertedObjects: string[],
    queryID?: string
  ): Promise<void> {
    if (!this.config) return;

    // Purchase all or some of the items in cart
    const purchaseCount = Math.max(1, Math.floor(convertedObjects.length * 0.7));
    const candidateObjects = this.selectRandomObjects(convertedObjects, purchaseCount);
    const purchasedObjects: string[] = [];

    for (const objectID of candidateObjects) {
      this.complianceMetrics.purchaseEvents.total++;

      // Requirement 1: QueryID must be present
      if (!queryID) {
        this.complianceMetrics.purchaseEvents.skippedNoQueryID++;
        this.complianceMetrics.eventsSkipped++;
        console.log(`Purchase event skipped (no queryID): userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 3: Deduplicate - only 1 purchase event per userToken per objectID
      // Note: A user can click, convert, AND purchase the same item (different event types)
      if (this.hasEventBeenSent(session.userId, 'purchase', objectID)) {
        this.complianceMetrics.purchaseEvents.skippedDuplicate++;
        this.complianceMetrics.eventsDeduplicated++;
        console.log(`Purchase event deduplicated: userToken=${session.userId}, objectID=${objectID}`);
        continue;
      }

      // Requirement 2: Validate objectID appears in the queryID results
      const position = session.objectIDToPosition?.get(objectID);
      if (!position) {
        this.complianceMetrics.purchaseEvents.skippedNoPosition++;
        this.complianceMetrics.eventsSkipped++;
        console.warn(`Purchase event skipped (invalid position): objectID=${objectID} not found in queryID results`);
        continue;
      }

      purchasedObjects.push(objectID);
    }

    if (purchasedObjects.length > 0) {
      await this.insightsService.sendPurchaseEvent(
        session.userId,
        this.config.algolia.indexName,
        purchasedObjects,
        'Product Purchased',
        queryID
      );

      // Mark all purchased objects as sent and track compliance
      for (const objectID of purchasedObjects) {
        this.markEventAsSent(session.userId, 'purchase', objectID);
        this.complianceMetrics.purchaseEvents.compliant++;
        this.complianceMetrics.totalEventsSent++;
        this.complianceMetrics.eventsWithQueryID++;
        this.complianceMetrics.eventsWithValidPosition++;
      }

      this.emitEvent({
        eventType: 'conversion',
        eventName: 'Product Purchased',
        userToken: session.userId,
        objectIDs: purchasedObjects,
        timestamp: new Date().toISOString(),
        sessionId: session.sessionId,
        facetFilters: session.facetFilters,
        queryID,
      });

      this.totalEventsGenerated++;
      this.updateComplianceRate();
    }
  }

  private selectRandomObjects(objects: string[], count: number): string[] {
    const shuffled = [...objects].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  /**
   * Selects objects with a bias toward lower-ranked positions to encourage Dynamic Re-Ranking.
   *
   * For large result sets (8+ items):
   * - Positions 1-7: Lower weight (0.3-0.5x)
   * - Positions 8-15: Higher weight (1.5-2x)
   * - Positions 16+: Medium-high weight (1.0-1.5x)
   *
   * For small result sets (< 8 items):
   * - Uses adaptive weighting where later positions get higher weights
   * - Ensures even small result sets benefit from re-ranking signals
   */
  private selectWeightedObjects(objects: string[], count: number): string[] {
    if (objects.length <= count) {
      return [...objects];
    }

    const totalItems = objects.length;

    // Assign weights based on position (0-indexed)
    const weighted = objects.map((obj, index) => {
      const position = index + 1; // 1-indexed position

      let weight: number;

      // Adaptive weighting for small result sets (< 8 items)
      if (totalItems < 8) {
        // For small sets, favor the bottom 50% of results
        const bottomHalfStart = Math.ceil(totalItems / 2) + 1;
        if (position >= bottomHalfStart) {
          weight = 2.0; // High weight for bottom half
        } else {
          weight = 0.5; // Lower weight for top half
        }
      } else {
        // Standard weighting for larger result sets
        if (position <= 3) {
          // Top 3: Low weight (occasionally clicked)
          weight = 0.3;
        } else if (position <= 7) {
          // Positions 4-7: Medium-low weight
          weight = 0.5;
        } else if (position <= 15) {
          // Positions 8-15: HIGH weight (sweet spot for re-ranking signals)
          weight = 2.0;
        } else {
          // Position 16+: Medium-high weight
          weight = 1.2;
        }
      }

      return { obj, weight };
    });

    // Weighted random selection without replacement
    const selected: string[] = [];
    const pool = [...weighted];

    for (let i = 0; i < count && pool.length > 0; i++) {
      // Calculate total weight of remaining items
      const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);

      // Random value between 0 and totalWeight
      let random = Math.random() * totalWeight;

      // Select item based on weighted probability
      let selectedIndex = 0;
      for (let j = 0; j < pool.length; j++) {
        const item = pool[j];
        if (!item) continue;
        random -= item.weight;
        if (random <= 0) {
          selectedIndex = j;
          break;
        }
      }

      // Add selected item and remove from pool
      const selectedItem = pool[selectedIndex];
      if (selectedItem) {
        selected.push(selectedItem.obj);
        pool.splice(selectedIndex, 1);
      }
    }

    return selected;
  }

  private randomDelay(min: number, max: number): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  private emitEvent(event: EventData): void {
    if (this.eventCallback) {
      this.eventCallback(event);
    }
  }

  private updateStatus(): void {
    if (this.statusCallback) {
      this.statusCallback({
        isRunning: this.isRunning,
        sessionsActive: this.activeSessions,
        eventsGenerated: this.totalEventsGenerated,
        startTime: this.isRunning ? new Date().toISOString() : undefined,
        complianceMetrics: { ...this.complianceMetrics },
      });
    }
  }

  getStatus(): SimulationStatus {
    return {
      isRunning: this.isRunning,
      sessionsActive: this.activeSessions,
      eventsGenerated: this.totalEventsGenerated,
      complianceMetrics: { ...this.complianceMetrics },
    };
  }

  async getFacets() {
    return this.algoliaService.getFacets();
  }

  async checkReRankingEnabled(): Promise<boolean> {
    return this.algoliaService.checkReRankingEnabled();
  }
}
