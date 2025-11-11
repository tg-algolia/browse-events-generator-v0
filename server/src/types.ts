export interface AlgoliaConfig {
  appId: string;
  apiKey: string;
  indexName: string;
}

export interface SimulatorConfig {
  algolia: AlgoliaConfig;
  selectedFacets: string[];
  conversionRate: number;
  sessionCount: number;
  usersPerSimulation: number;
  totalEvents: number;
  eventsPerSession: {
    min: number;
    max: number;
  };
}

export interface EventData {
  eventType: 'view' | 'click' | 'conversion' | 'failed';
  eventName: string;
  userToken: string;
  objectIDs: string[];
  timestamp: string;
  sessionId: string;
  facetFilters?: string[];
  errorMessage?: string;
  queryID?: string;
}

export interface SessionConfig {
  userId: string;
  sessionId: string;
  facetFilters: string[];
  eventCount: number;
  willConvert: boolean;
  objectIDToPosition?: Map<string, number>;
  queryID?: string;
}

export interface IndexFacet {
  name: string;
  values: string[];
}

export interface SimulationStatus {
  isRunning: boolean;
  sessionsActive: number;
  eventsGenerated: number;
  startTime?: string;
  complianceMetrics?: ComplianceMetrics;
}

export interface ComplianceMetrics {
  totalEventsSent: number;
  eventsWithQueryID: number;
  eventsWithValidPosition: number;
  eventsDeduplicated: number;
  eventsSkipped: number;
  complianceRate: number; // Percentage of events that meet all requirements
  clickEvents: EventTypeMetrics;
  conversionEvents: EventTypeMetrics;
  purchaseEvents: EventTypeMetrics;
}

export interface EventTypeMetrics {
  total: number;
  compliant: number;
  skippedNoQueryID: number;
  skippedNoPosition: number;
  skippedDuplicate: number;
}
