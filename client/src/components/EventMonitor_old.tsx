import { useState, useMemo } from 'react';
import type { EventData } from '../types';

interface EventMonitorProps {
  events: EventData[];
  onClear: () => void;
}

export default function EventMonitor({ events, onClear }: EventMonitorProps) {
  const [filterType, setFilterType] = useState<'all' | 'view' | 'click' | 'conversion'>('all');
  const [selectedSession, setSelectedSession] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    let filtered = events;

    if (filterType !== 'all') {
      filtered = filtered.filter(e => e.eventType === filterType);
    }

    if (selectedSession) {
      filtered = filtered.filter(e => e.sessionId === selectedSession);
    }

    return filtered;
  }, [events, filterType, selectedSession]);

  const uniqueSessions = useMemo(() => {
    const sessions = new Set(events.map(e => e.sessionId));
    return Array.from(sessions);
  }, [events]);

  const getEventTypeStyles = (type: string) => {
    switch (type) {
      case 'view':
        return 'bg-blue-50 border-blue-200';
      case 'click':
        return 'bg-purple-50 border-purple-200';
      case 'conversion':
        return 'bg-emerald-50 border-emerald-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getEventTypeBadge = (type: string) => {
    switch (type) {
      case 'view':
        return 'bg-blue-600 text-white';
      case 'click':
        return 'bg-purple-600 text-white';
      case 'conversion':
        return 'bg-emerald-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="bg-white border-2 border-gray-100 rounded-2xl p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Event Monitor</h2>
        <button
          onClick={onClear}
          className="h-10 px-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition text-sm font-semibold border-2 border-red-200"
        >
          Clear Events
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <button
          onClick={() => setFilterType('all')}
          className={`h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
            filterType === 'all'
              ? 'bg-[#5468FF] text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All ({events.length})
        </button>
        <button
          onClick={() => setFilterType('view')}
          className={`h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
            filterType === 'view'
              ? 'bg-blue-600 text-white'
              : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
          }`}
        >
          Views
        </button>
        <button
          onClick={() => setFilterType('click')}
          className={`h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
            filterType === 'click'
              ? 'bg-purple-600 text-white'
              : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
          }`}
        >
          Clicks
        </button>
        <button
          onClick={() => setFilterType('conversion')}
          className={`h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
            filterType === 'conversion'
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          Conversions
        </button>

        {uniqueSessions.length > 0 && (
          <select
            value={selectedSession || ''}
            onChange={(e) => setSelectedSession(e.target.value || null)}
            className="h-10 px-4 border-2 border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-[#5468FF] transition-colors"
          >
            <option value="">All Sessions</option>
            {uniqueSessions.slice(0, 20).map((sessionId) => (
              <option key={sessionId} value={sessionId}>
                Session: {sessionId.slice(0, 8)}...
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Event List */}
      <div className="max-h-[600px] overflow-y-auto space-y-3">
        {filteredEvents.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="font-semibold text-gray-500">No events yet</p>
            <p className="text-sm mt-2">Events will appear here as they are generated</p>
          </div>
        ) : (
          filteredEvents.map((event, index) => (
            <div
              key={`${event.sessionId}-${event.timestamp}-${index}`}
              className={`border-2 rounded-2xl p-5 ${getEventTypeStyles(event.eventType)}`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wide ${getEventTypeBadge(event.eventType)}`}>
                    {event.eventType}
                  </span>
                  <span className="text-sm text-gray-600 font-medium">
                    {formatTime(event.timestamp)}
                  </span>
                </div>
                <span className="text-xs font-mono bg-white/70 px-3 py-1.5 rounded-lg border border-gray-300 font-semibold">
                  {event.sessionId.slice(0, 8)}
                </span>
              </div>

              <div className="text-base font-semibold text-gray-900 mb-3">
                {event.eventName}
              </div>

              <div className="text-sm space-y-2 text-gray-700">
                <div className="flex gap-2">
                  <span className="font-semibold min-w-[70px]">User:</span>
                  <span className="font-mono text-gray-600">{event.userToken.slice(0, 30)}...</span>
                </div>
                <div className="flex gap-2">
                  <span className="font-semibold min-w-[70px]">Objects:</span>
                  <span className="font-mono text-gray-600">[{event.objectIDs.length}] {event.objectIDs.join(', ')}</span>
                </div>
                {event.facetFilters && event.facetFilters.length > 0 && (
                  <div className="flex gap-2">
                    <span className="font-semibold min-w-[70px]">Facets:</span>
                    <span className="text-gray-600">{event.facetFilters.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {filteredEvents.length > 0 && (
        <div className="mt-6 text-sm text-gray-500 text-center font-medium">
          Showing {filteredEvents.length} of {events.length} events
        </div>
      )}
    </div>
  );
}
