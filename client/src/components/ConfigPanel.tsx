import { useState, useEffect } from 'react';
import { testConnection, startSimulation, stopSimulation } from '../api';
import type { AlgoliaConfig, IndexFacet, SimulatorConfig } from '../types';
import './ConfigPanel.css';

interface ConfigPanelProps {
  facets: IndexFacet[];
  isConnected: boolean;
  isRunning: boolean;
  onConnect: (facets: IndexFacet[]) => void;
  onSimulationStart: () => void;
}

export default function ConfigPanel({
  facets,
  isConnected,
  isRunning,
  onConnect,
  onSimulationStart,
}: ConfigPanelProps) {
  const [appId, setAppId] = useState(() => localStorage.getItem('algolia_appId') || '');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('algolia_apiKey') || '');
  const [indexName, setIndexName] = useState(() => localStorage.getItem('algolia_indexName') || '');
  const [selectedFacets, setSelectedFacets] = useState<string[]>([]);
  const [conversionRate, setConversionRate] = useState(25);
  const [sessionCount, setSessionCount] = useState(10);
  const [usersPerSimulation, setUsersPerSimulation] = useState(50);
  const [totalEvents, setTotalEvents] = useState(5000);
  const [minEvents, setMinEvents] = useState(10);
  const [maxEvents, setMaxEvents] = useState(25);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enableReRanking, setEnableReRanking] = useState<boolean | null>(null);

  // Save to localStorage whenever values change
  useEffect(() => {
    localStorage.setItem('algolia_appId', appId);
  }, [appId]);

  useEffect(() => {
    localStorage.setItem('algolia_apiKey', apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem('algolia_indexName', indexName);
  }, [indexName]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);

    const config: AlgoliaConfig = { appId, apiKey, indexName };
    const result = await testConnection(config);

    setIsConnecting(false);

    if (result.success && result.facets) {
      onConnect(result.facets);
      setEnableReRanking(result.enableReRanking ?? null);
    } else {
      setError(result.error || 'Connection failed');
    }
  };

  const toggleFacet = (facetName: string) => {
    setSelectedFacets(prev =>
      prev.includes(facetName)
        ? prev.filter(f => f !== facetName)
        : [...prev, facetName]
    );
  };

  const handleStartSimulation = async () => {
    if (selectedFacets.length === 0) {
      setError('Please select at least one facet');
      return;
    }

    const config: SimulatorConfig = {
      algolia: { appId, apiKey, indexName },
      selectedFacets,
      conversionRate: conversionRate / 100,
      sessionCount,
      usersPerSimulation,
      totalEvents,
      eventsPerSession: { min: minEvents, max: maxEvents },
    };

    const result = await startSimulation(config);

    if (result.success) {
      onSimulationStart();
      setError(null);
    } else {
      setError(result.error || 'Failed to start simulation');
    }
  };

  const handleStopSimulation = async () => {
    const result = await stopSimulation();
    if (!result.success) {
      setError(result.error || 'Failed to stop simulation');
    } else {
      setError(null);
    }
  };

  return (
    <div className="config-panel">
      <h2 className="config-panel__title">Configuration</h2>

      {/* Algolia Connection */}
      <div className="config-section">
        <h3 className="config-section__title">Algolia Connection</h3>
        <div className="connection-container">
          <div className="connection-grid">
            <div className="form-group">
              <label className="form-label">Application ID</label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                disabled={isConnected}
                className="form-input"
                placeholder="App ID"
              />
            </div>

            <div className="form-group">
              <label className="form-label">API Key</label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={isConnected}
                className="form-input"
                placeholder="API Key"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Index Name</label>
              <input
                type="text"
                value={indexName}
                onChange={(e) => setIndexName(e.target.value)}
                disabled={isConnected}
                className="form-input"
                placeholder="Index Name"
              />
            </div>

            <div className="form-group form-group--align-end">
              <button
                onClick={handleConnect}
                disabled={!appId || !apiKey || !indexName || isConnecting || isConnected}
                className="btn btn-primary"
              >
                {isConnecting ? 'Connecting...' : isConnected ? '✓ Connected' : 'Connect'}
              </button>
            </div>
          </div>

          {/* Dynamic Re-Ranking Status */}
          {isConnected && enableReRanking !== null && (
            <div className={`reranking-status ${enableReRanking ? 'reranking-enabled' : 'reranking-disabled'}`}>
              <span className="reranking-icon">{enableReRanking ? '✓' : '⚠'}</span>
              <span className="reranking-text">
                Dynamic Re-Ranking is <strong>{enableReRanking ? 'ENABLED' : 'DISABLED'}</strong>
                {!enableReRanking && ' - Events will be sent but will not affect ranking'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Facets & Parameters */}
      {isConnected && (
        <div className="facets-params-grid">
          {/* Facet Selection */}
          {facets.length > 0 && (
            <div>
              <h3 className="config-section__title">Select Facets</h3>
              <div className="facet-list">
                {facets.map((facet) => (
                  <label key={facet.name} className="facet-item">
                    <input
                      type="checkbox"
                      checked={selectedFacets.includes(facet.name)}
                      onChange={() => toggleFacet(facet.name)}
                      disabled={isRunning}
                      className="facet-checkbox"
                    />
                    <span className="facet-label">
                      {facet.name}
                      <span className="facet-count">({facet.values.length})</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Simulation Parameters */}
          <div>
            <h3 className="config-section__title">Simulation Parameters</h3>
            <div className="params-container">
              <div className="slider-container">
                <div className="slider-header">
                  <label>Conversion Rate</label>
                  <span className="slider-value">{conversionRate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={conversionRate}
                  onChange={(e) => setConversionRate(Number(e.target.value))}
                  disabled={isRunning}
                  style={{ '--slider-progress': `${conversionRate}%` } as React.CSSProperties}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Total Events to Generate</label>
                <input
                  type="number"
                  min="1"
                  max="100000"
                  value={totalEvents}
                  onChange={(e) => setTotalEvents(Number(e.target.value))}
                  disabled={isRunning}
                  className="form-input"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Concurrent Sessions</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={sessionCount}
                    onChange={(e) => setSessionCount(Number(e.target.value))}
                    disabled={isRunning}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Total Users</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={usersPerSimulation}
                    onChange={(e) => setUsersPerSimulation(Number(e.target.value))}
                    disabled={isRunning}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Min Events</label>
                  <input
                    type="number"
                    min="1"
                    max={maxEvents}
                    value={minEvents}
                    onChange={(e) => setMinEvents(Number(e.target.value))}
                    disabled={isRunning}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Max Events</label>
                  <input
                    type="number"
                    min={minEvents}
                    max="50"
                    value={maxEvents}
                    onChange={(e) => setMaxEvents(Number(e.target.value))}
                    disabled={isRunning}
                    className="form-input"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Simulation Control Buttons */}
      {isConnected && (
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleStartSimulation}
            disabled={isRunning || selectedFacets.length === 0}
            className="btn btn-success"
          >
            ▶ Start Simulation
          </button>
          {isRunning && (
            <button
              onClick={handleStopSimulation}
              className="btn btn-danger"
            >
              ■ Stop Simulation
            </button>
          )}
        </div>
      )}
    </div>
  );
}
