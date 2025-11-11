import { useState, useEffect } from 'react';
import { testConnection, startSimulation } from '../api';
import type { AlgoliaConfig, IndexFacet, SimulatorConfig } from '../types';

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
  const [conversionRate, setConversionRate] = useState(15);
  const [sessionCount, setSessionCount] = useState(10);
  const [usersPerSimulation, setUsersPerSimulation] = useState(50);
  const [totalEvents, setTotalEvents] = useState(1000);
  const [minEvents, setMinEvents] = useState(5);
  const [maxEvents, setMaxEvents] = useState(15);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="bg-white border-2 border-gray-100 rounded-2xl p-8">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">Configuration</h2>

      {/* Algolia Connection - Horizontal Layout */}
      <div className="mb-8">
        <h3 className="text-sm font-medium text-gray-700 mb-4">Algolia Connection</h3>
        <div className="max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-gray-600 mb-2">Application ID</label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                disabled={isConnected}
                className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 disabled:text-gray-500 transition-colors"
                placeholder="App ID"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-gray-600 mb-2">API Key</label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={isConnected}
                className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 disabled:text-gray-500 transition-colors"
                placeholder="API Key"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-gray-600 mb-2">Index Name</label>
              <input
                type="text"
                value={indexName}
                onChange={(e) => setIndexName(e.target.value)}
                disabled={isConnected}
                className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 disabled:text-gray-500 transition-colors"
                placeholder="Index Name"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleConnect}
                disabled={!appId || !apiKey || !indexName || isConnecting || isConnected}
                className="w-full h-14 bg-[#5468FF] text-white rounded-xl hover:bg-[#4055E6] disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed font-semibold transition-all text-base"
              >
                {isConnecting ? 'Connecting...' : isConnected ? '✓ Connected' : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Facets & Parameters - Side by Side */}
      {isConnected && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Facet Selection */}
          {facets.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-4">Select Facets</h3>
              <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                {facets.map((facet) => (
                  <label
                    key={facet.name}
                    className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-3 rounded-xl transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFacets.includes(facet.name)}
                      onChange={() => toggleFacet(facet.name)}
                      disabled={isRunning}
                      className="w-5 h-5 text-[#5468FF] border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[#5468FF] focus:ring-offset-0"
                    />
                    <span className="text-base text-gray-700 font-medium">
                      {facet.name}
                      <span className="text-gray-400 text-sm font-normal ml-2">({facet.values.length})</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Simulation Parameters */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-4">Simulation Parameters</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm font-medium text-gray-600 mb-2">
                  <label>Conversion Rate</label>
                  <span className="text-[#5468FF] font-semibold">{conversionRate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={conversionRate}
                  onChange={(e) => setConversionRate(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full"
                  style={{ '--slider-progress': `${conversionRate}%` } as React.CSSProperties}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Total Events to Generate</label>
                <input
                  type="number"
                  min="1"
                  max="100000"
                  value={totalEvents}
                  onChange={(e) => setTotalEvents(Number(e.target.value))}
                  disabled={isRunning}
                  className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Concurrent Sessions</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={sessionCount}
                    onChange={(e) => setSessionCount(Number(e.target.value))}
                    disabled={isRunning}
                    className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Total Users</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={usersPerSimulation}
                    onChange={(e) => setUsersPerSimulation(Number(e.target.value))}
                    disabled={isRunning}
                    className="w-full h-14 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Min Events</label>
                  <input
                    type="number"
                    min="1"
                    max={maxEvents}
                    value={minEvents}
                    onChange={(e) => setMinEvents(Number(e.target.value))}
                    disabled={isRunning}
                    className="w-full h-12 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Max Events</label>
                  <input
                    type="number"
                    min={minEvents}
                    max="50"
                    value={maxEvents}
                    onChange={(e) => setMaxEvents(Number(e.target.value))}
                    disabled={isRunning}
                    className="w-full h-12 px-4 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-[#5468FF] disabled:bg-gray-50 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Start Simulation Button */}
      {isConnected && (
        <button
          onClick={handleStartSimulation}
          disabled={isRunning || selectedFacets.length === 0}
          className="w-full h-14 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed font-semibold transition-all text-base shadow-sm"
        >
          {isRunning ? '● Simulation Running...' : '▶ Start Simulation'}
        </button>
      )}
    </div>
  );
}
