import { useState, useMemo } from 'react';
import type { EventData } from '../types';
import './EventMonitor.css';

interface EventMonitorProps {
  events: EventData[];
  eventCounts: {
    view: number;
    click: number;
    conversion: number;
    failed: number;
  };
  onClear: () => void;
}

export default function EventMonitor({ events, eventCounts, onClear }: EventMonitorProps) {
  const [filterType, setFilterType] = useState<'all' | 'view' | 'click' | 'conversion' | 'failed'>('all');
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

  const getEventCardClass = (type: string) => {
    switch (type) {
      case 'view':
        return 'event-card event-card--view';
      case 'click':
        return 'event-card event-card--click';
      case 'conversion':
        return 'event-card event-card--conversion';
      case 'failed':
        return 'event-card event-card--failed';
      default:
        return 'event-card';
    }
  };

  const getEventBadgeClass = (type: string) => {
    switch (type) {
      case 'view':
        return 'event-badge event-badge--view';
      case 'click':
        return 'event-badge event-badge--click';
      case 'conversion':
        return 'event-badge event-badge--conversion';
      case 'failed':
        return 'event-badge event-badge--failed';
      default:
        return 'event-badge';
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
    <div className="event-monitor">
      <div className="event-monitor__header">
        <h2 className="event-monitor__title">Event Monitor</h2>
        <button onClick={onClear} className="btn-clear">
          Clear Events
        </button>
      </div>

      {/* Event Breakdown Stats */}
      <div className="event-breakdown">
        <div className="event-breakdown__card event-breakdown__card--view">
          <div className="event-breakdown__icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div className="event-breakdown__content">
            <div className="event-breakdown__label">Views</div>
            <div className="event-breakdown__value">{eventCounts.view}</div>
          </div>
        </div>

        <div className="event-breakdown__card event-breakdown__card--click">
          <div className="event-breakdown__icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
            </svg>
          </div>
          <div className="event-breakdown__content">
            <div className="event-breakdown__label">Clicks</div>
            <div className="event-breakdown__value">{eventCounts.click}</div>
          </div>
        </div>

        <div className="event-breakdown__card event-breakdown__card--conversion">
          <div className="event-breakdown__icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <div className="event-breakdown__content">
            <div className="event-breakdown__label">Conversions</div>
            <div className="event-breakdown__value">{eventCounts.conversion}</div>
          </div>
        </div>

        <div className="event-breakdown__card event-breakdown__card--failed">
          <div className="event-breakdown__icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="event-breakdown__content">
            <div className="event-breakdown__label">Failed</div>
            <div className="event-breakdown__value">{eventCounts.failed}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-container">
        <button
          onClick={() => setFilterType('all')}
          className={filterType === 'all' ? 'filter-btn filter-btn--active' : 'filter-btn filter-btn--inactive'}
        >
          All ({events.length})
        </button>
        <button
          onClick={() => setFilterType('view')}
          className={filterType === 'view' ? 'filter-btn filter-btn--active' : 'filter-btn filter-btn--inactive'}
        >
          Views
        </button>
        <button
          onClick={() => setFilterType('click')}
          className={filterType === 'click' ? 'filter-btn filter-btn--active' : 'filter-btn filter-btn--inactive'}
        >
          Clicks
        </button>
        <button
          onClick={() => setFilterType('conversion')}
          className={filterType === 'conversion' ? 'filter-btn filter-btn--active' : 'filter-btn filter-btn--inactive'}
        >
          Conversions
        </button>
        <button
          onClick={() => setFilterType('failed')}
          className={filterType === 'failed' ? 'filter-btn filter-btn--active' : 'filter-btn filter-btn--inactive'}
        >
          Failed
        </button>

        {uniqueSessions.length > 0 && (
          <select
            value={selectedSession || ''}
            onChange={(e) => setSelectedSession(e.target.value || null)}
            className="session-select"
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
      <div className="events-list">
        {filteredEvents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="64" height="64">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <p className="empty-state__title">No events yet</p>
            <p className="empty-state__message">Events will appear here as they are generated</p>
          </div>
        ) : (
          filteredEvents.map((event, index) => (
            <div
              key={`${event.sessionId}-${event.timestamp}-${index}`}
              className={getEventCardClass(event.eventType)}
            >
              <div className="event-card__header">
                <div className="event-card__header-left">
                  <span className={getEventBadgeClass(event.eventType)}>
                    {event.eventType}
                  </span>
                  <span className="event-time">
                    {formatTime(event.timestamp)}
                  </span>
                </div>
                <span className="event-session-id">
                  {event.sessionId.slice(0, 8)}
                </span>
              </div>

              <div className="event-name">
                {event.eventName}
              </div>

              <div className="event-details">
                <div className="event-detail-row">
                  <span className="event-detail-label">User:</span>
                  <span className="event-detail-value">{event.userToken.slice(0, 30)}...</span>
                </div>
                {event.queryID && (
                  <div className="event-detail-row">
                    <span className="event-detail-label">Query ID:</span>
                    <span className="event-detail-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{event.queryID}</span>
                  </div>
                )}
                {event.eventType !== 'failed' && (
                  <div className="event-detail-row">
                    <span className="event-detail-label">Objects:</span>
                    <span className="event-detail-value">[{event.objectIDs.length}] {event.objectIDs.join(', ')}</span>
                  </div>
                )}
                {event.facetFilters && event.facetFilters.length > 0 && (
                  <div className="event-detail-row">
                    <span className="event-detail-label">Facets:</span>
                    <span className="event-detail-value">{event.facetFilters.join(', ')}</span>
                  </div>
                )}
                {event.errorMessage && (
                  <div className="event-detail-row">
                    <span className="event-detail-label">Error:</span>
                    <span className="event-detail-value" style={{ color: '#dc2626' }}>{event.errorMessage}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {filteredEvents.length > 0 && (
        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: '#6b7280', fontWeight: 500 }}>
          Showing {filteredEvents.length} of {events.length} events
        </div>
      )}
    </div>
  );
}
