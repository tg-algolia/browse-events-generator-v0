import type { AlgoliaConfig, SimulatorConfig, IndexFacet } from './types';

const API_URL = 'http://localhost:3001';

export async function testConnection(config: AlgoliaConfig): Promise<{ success: boolean; facets?: IndexFacet[]; enableReRanking?: boolean; error?: string }> {
  try {
    const response = await fetch(`${API_URL}/api/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Connection failed' };
    }

    const data = await response.json();
    return { success: true, facets: data.facets, enableReRanking: data.enableReRanking };
  } catch (error: any) {
    return { success: false, error: error.message || 'Network error' };
  }
}

export async function startSimulation(config: SimulatorConfig): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`${API_URL}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to start simulation' };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Network error' };
  }
}

export async function stopSimulation(): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`${API_URL}/api/stop`, {
      method: 'POST',
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to stop simulation' };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Network error' };
  }
}
