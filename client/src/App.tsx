import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import ConfigPanel from './components/ConfigPanel';
import EventMonitor from './components/EventMonitor';
import StatusBar from './components/StatusBar';
import type { EventData, SimulationStatus, IndexFacet } from './types';
import './App.css';

function App() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [eventCounts, setEventCounts] = useState({
    view: 0,
    click: 0,
    conversion: 0,
    failed: 0,
  });
  const [status, setStatus] = useState<SimulationStatus>({
    isRunning: false,
    sessionsActive: 0,
    eventsGenerated: 0,
  });
  const [facets, setFacets] = useState<IndexFacet[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to Socket.IO server
    const socket = io('http://localhost:3001');

    socket.on('connect', () => {
      console.log('Connected to server');
    });

    socket.on('event', (event: EventData) => {
      setEvents(prev => [event, ...prev].slice(0, 100)); // Keep last 100 events for display

      // Increment cumulative counts by event type
      setEventCounts(prev => ({
        ...prev,
        [event.eventType]: prev[event.eventType as keyof typeof prev] + 1,
      }));
    });

    socket.on('status', (newStatus: SimulationStatus) => {
      setStatus(newStatus);
    });

    socket.on('error', (error: { message: string }) => {
      console.error('Simulation error:', error.message);
      alert(`Simulation error: ${error.message}`);
    });

    return () => {
      socket.close();
    };
  }, []);

  const handleConnect = (connectedFacets: IndexFacet[]) => {
    setFacets(connectedFacets);
    setIsConnected(true);
  };

  const handleSimulationStart = () => {
    setEvents([]);
    setEventCounts({
      view: 0,
      click: 0,
      conversion: 0,
      failed: 0,
    });
  };

  const handleClearEvents = () => {
    setEvents([]);
    setEventCounts({
      view: 0,
      click: 0,
      conversion: 0,
      failed: 0,
    });
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__container">
          <div className="app-header__content">
            <div className="app-header__icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="app-header__text">
              <h1>Browse Events Simulator</h1>
              <p>Generate events for Algolia Dynamic Reranking</p>
            </div>
          </div>
        </div>
      </header>

      <div className="app-main">
        <div className="app-section">
          <StatusBar status={status} />
        </div>

        <div className="app-section">
          <ConfigPanel
            facets={facets}
            isConnected={isConnected}
            isRunning={status.isRunning}
            onConnect={handleConnect}
            onSimulationStart={handleSimulationStart}
          />
        </div>

        <div className="app-section">
          <EventMonitor
            events={events}
            eventCounts={eventCounts}
            onClear={handleClearEvents}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
