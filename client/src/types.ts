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

export interface IndexFacet {
  name: string;
  values: string[];
}

export interface SimulationStatus {
  isRunning: boolean;
  sessionsActive: number;
  eventsGenerated: number;
  startTime?: string;
}
