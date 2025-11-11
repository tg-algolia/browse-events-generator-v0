import aa from 'search-insights';
import type { AlgoliaConfig, EventData } from './types';

export class InsightsService {
  private initialized: boolean = false;

  initialize(config: AlgoliaConfig): void {
    aa('init', {
      appId: config.appId,
      apiKey: config.apiKey,
    });
    this.initialized = true;
  }

  async sendViewEvent(
    userToken: string,
    indexName: string,
    objectIDs: string[],
    eventName: string = 'Hits Viewed',
    queryID?: string
  ): Promise<void> {
    if (!this.initialized) {
      throw new Error('Insights not initialized');
    }

    const params: any = {
      userToken,
      index: indexName,
      eventName,
      objectIDs,
    };

    if (queryID) {
      params.queryID = queryID;
    }

    aa('viewedObjectIDs', params);
  }

  async sendClickEvent(
    userToken: string,
    indexName: string,
    objectIDs: string[],
    eventName: string = 'Product Clicked',
    queryID?: string,
    positions?: number[]
  ): Promise<void> {
    if (!this.initialized) {
      throw new Error('Insights not initialized');
    }

    // Requirement 1: Only click events with queryID are considered for Dynamic Re-Ranking
    if (!queryID) {
      console.warn('Click event skipped: queryID is required for Dynamic Re-Ranking');
      return;
    }

    // Requirement 2: positions must be provided (validates objectID appears in queryID results)
    if (!positions || positions.length !== objectIDs.length) {
      console.warn('Click event skipped: positions array must match objectIDs length');
      return;
    }

    const params: any = {
      userToken,
      index: indexName,
      eventName,
      objectIDs,
      queryID,
      positions,
    };

    aa('clickedObjectIDsAfterSearch', params);
  }

  async sendConversionEvent(
    userToken: string,
    indexName: string,
    objectIDs: string[],
    eventName: string = 'Product Added to Cart',
    queryID?: string
  ): Promise<void> {
    if (!this.initialized) {
      throw new Error('Insights not initialized');
    }

    // Requirement 1: Only conversion events with queryID are considered for Dynamic Re-Ranking
    if (!queryID) {
      console.warn('Conversion event skipped: queryID is required for Dynamic Re-Ranking');
      return;
    }

    const params: any = {
      userToken,
      index: indexName,
      eventName,
      objectIDs,
      queryID,
    };

    aa('convertedObjectIDsAfterSearch', params);
  }

  async sendPurchaseEvent(
    userToken: string,
    indexName: string,
    objectIDs: string[],
    eventName: string = 'Product Purchased',
    queryID?: string
  ): Promise<void> {
    if (!this.initialized) {
      throw new Error('Insights not initialized');
    }

    // Requirement 1: Only conversion events with queryID are considered for Dynamic Re-Ranking
    if (!queryID) {
      console.warn('Purchase event skipped: queryID is required for Dynamic Re-Ranking');
      return;
    }

    const params: any = {
      userToken,
      index: indexName,
      eventName,
      objectIDs,
      queryID,
    };

    aa('convertedObjectIDsAfterSearch', params);
  }
}
