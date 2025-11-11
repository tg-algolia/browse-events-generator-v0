import type { SimulationStatus } from '../types';
import './StatusBar.css';

interface StatusBarProps {
  status: SimulationStatus;
}

export default function StatusBar({ status }: StatusBarProps) {
  return (
    <div className="status-bar">
      <div className="status-grid">
        {/* Events Generated */}
        <div className="status-cell status-cell--events">
          <div className="status-header">
            <div className="status-icon status-icon--events">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="status-label">Events Generated</span>
          </div>
          <div className="status-value">{status.eventsGenerated}</div>
        </div>

        {/* Active Sessions */}
        <div className="status-cell status-cell--sessions">
          <div className="status-header">
            <div className="status-icon status-icon--sessions">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <span className="status-label">Active Sessions</span>
          </div>
          <div className="status-value">{status.sessionsActive}</div>
        </div>

        {/* Status */}
        <div className={`status-cell ${status.isRunning ? 'status-cell--status-active' : 'status-cell--status-idle'}`}>
          <div className="status-header">
            <div className={`status-icon ${status.isRunning ? 'status-icon--status-active' : 'status-icon--status-idle'}`}>
              <div className="status-dot" />
            </div>
            <span className="status-label">Status</span>
          </div>
          <div className={`status-value ${status.isRunning ? 'status-value--active' : 'status-value--idle'}`}>
            {status.isRunning ? 'Live' : 'Idle'}
          </div>
        </div>
      </div>
    </div>
  );
}
