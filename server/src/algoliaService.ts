import { algoliasearch, type SearchClient } from 'algoliasearch';
import type { AlgoliaConfig, IndexFacet } from './types';

export class AlgoliaService {
  private client: SearchClient | null = null;
  private config: AlgoliaConfig | null = null;

  async connect(config: AlgoliaConfig): Promise<boolean> {
    try {
      this.client = algoliasearch(config.appId, config.apiKey);
      this.config = config;

      // Test connection by fetching a single record
      if (this.client) {
        await this.client.searchSingleIndex({
        indexName: config.indexName,
        searchParams: {
          query: '',
          hitsPerPage: 1,
        },
      });
      }

      return true;
    } catch (error) {
      console.error('Failed to connect to Algolia:', error);
      return false;
    }
  }

  async getFacets(): Promise<IndexFacet[]> {
    if (!this.client || !this.config) {
      throw new Error('Algolia client not initialized');
    }

    try {
      const response = await this.client.searchSingleIndex({
        indexName: this.config.indexName,
        searchParams: {
          query: '',
          hitsPerPage: 0,
          facets: ['*'],
        },
      });

      const facets: IndexFacet[] = [];

      if (response.facets) {
        for (const [facetName, facetValues] of Object.entries(response.facets)) {
          facets.push({
            name: facetName,
            values: Object.keys(facetValues),
          });
        }
      }

      return facets;
    } catch (error) {
      console.error('Failed to fetch facets:', error);
      throw error;
    }
  }

  async getObjectsByFacet(
    facetFilters: string[],
    hitsPerPage: number = 20
  ): Promise<{ objectIDs: string[], queryID: string | undefined, objectIDToPosition: Map<string, number> }> {
    if (!this.client || !this.config) {
      throw new Error('Algolia client not initialized');
    }

    try {
      // Convert facetFilters array to proper Algolia filter format
      // Input: ["category:shoes", "color:red"]
      // Output: category:"shoes" AND color:"red"
      let filters: string | undefined = undefined;

      if (facetFilters.length > 0) {
        filters = facetFilters.map(f => {
          const [facetName, ...valueParts] = f.split(':');
          const value = valueParts.join(':'); // Handle values that contain ":"
          // Escape quotes in the value to prevent syntax errors
          const escapedValue = value.replace(/"/g, '\\"');
          return `${facetName}:"${escapedValue}"`;
        }).join(' AND ');
      }

      console.log('Searching with filters:', filters);

      const response = await this.client.searchSingleIndex({
        indexName: this.config.indexName,
        searchParams: {
          query: '',
          hitsPerPage,
          filters,
          attributesToRetrieve: ['objectID'],
          clickAnalytics: true, // Enable queryID generation for Dynamic Re-Ranking
        },
      });

      if (response.hits.length === 0) {
        console.log(`No results found for filters: ${filters}`);
      } else {
        console.log(`Found ${response.hits.length} objects for filters: ${filters}`);
      }

      // Create a mapping of objectID to position (1-indexed)
      const objectIDToPosition = new Map<string, number>();
      response.hits.forEach((hit: any, index: number) => {
        objectIDToPosition.set(hit.objectID, index + 1);
      });

      return {
        objectIDs: response.hits.map((hit: any) => hit.objectID),
        queryID: response.queryID,
        objectIDToPosition,
      };
    } catch (error) {
      console.error('Failed to fetch objects by facet:', error);
      throw error;
    }
  }

  async getRandomFacetValues(facetName: string, count: number): Promise<string[]> {
    if (!this.client || !this.config) {
      throw new Error('Algolia client not initialized');
    }

    try {
      const response = await this.client.searchSingleIndex({
        indexName: this.config.indexName,
        searchParams: {
          query: '',
          hitsPerPage: 0,
          facets: [facetName],
        },
      });

      if (!response.facets || !response.facets[facetName]) {
        return [];
      }

      // Get facet values with their counts and sort by popularity (count descending)
      const facetData = response.facets[facetName];
      const sortedValues = Object.entries(facetData)
        .sort(([, countA], [, countB]) => countB - countA)
        .map(([value]) => value);

      // Take only the top 3 most popular values
      const top3Values = sortedValues.slice(0, 3);

      // Shuffle the top 3 and return requested count
      const shuffled = top3Values.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, Math.min(count, shuffled.length));
    } catch (error) {
      console.error('Failed to fetch random facet values:', error);
      throw error;
    }
  }

  async checkReRankingEnabled(): Promise<boolean> {
    if (!this.client || !this.config) {
      throw new Error('Algolia client not initialized');
    }

    try {
      const settings = await this.client.getSettings({
        indexName: this.config.indexName,
      });

      return settings.enableReRanking === true;
    } catch (error) {
      console.error('Failed to check enableReRanking setting:', error);
      throw error;
    }
  }
}
