import React, { useState, useEffect } from 'react';
import './RealTimeStatus.css';

interface RealTimeStatusProps {
  isConnected?: boolean;
  isUpdating?: boolean;
  lastUpdated?: Date;
  updateInterval?: number;
  className?: string;
}

const RealTimeStatus: React.FC<RealTimeStatusProps> = ({
  isConnected = true,
  isUpdating = false,
  lastUpdated,
  updateInterval = 30000,
  className = ''
}) => {
  const [timeSinceUpdate, setTimeSinceUpdate] = useState<string>('');

  useEffect(() => {
    if (!lastUpdated) return;

    const updateTimeDisplay = () => {
      const now = new Date();
      const diffMs = now.getTime() - lastUpdated.getTime();
      const diffSeconds = Math.floor(diffMs / 1000);
      const diffMinutes = Math.floor(diffSeconds / 60);

      if (diffSeconds < 60) {
        setTimeSinceUpdate(`${diffSeconds}s ago`);
      } else if (diffMinutes < 60) {
        setTimeSinceUpdate(`${diffMinutes}m ago`);
      } else {
        const diffHours = Math.floor(diffMinutes / 60);
        setTimeSinceUpdate(`${diffHours}h ago`);
      }
    };

    updateTimeDisplay();
    const interval = setInterval(updateTimeDisplay, 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const getStatusInfo = () => {
    if (!isConnected) {
      return {
        status: 'disconnected',
        text: 'Disconnected',
        description: 'Unable to connect to monitoring service'
      };
    }

    if (isUpdating) {
      return {
        status: 'updating',
        text: 'Updating...',
        description: 'Fetching latest data'
      };
    }

    return {
      status: 'connected',
      text: 'Live',
      description: lastUpdated ? `Updated ${timeSinceUpdate}` : 'Connected'
    };
  };

  const statusInfo = getStatusInfo();

  return (
    <div className={`realtime-status ${statusInfo.status} ${className}`}>
      <div className="status-indicator">
        <div className={`status-dot ${statusInfo.status}`}>
          {isUpdating && <div className="updating-spinner" />}
        </div>
        <span className="status-text">{statusInfo.text}</span>
      </div>
      
      <div className="status-details">
        <span className="status-description">{statusInfo.description}</span>
        {updateInterval && isConnected && (
          <span className="update-interval">
            • Refresh every {Math.floor(updateInterval / 1000)}s
          </span>
        )}
      </div>
    </div>
  );
};

export default RealTimeStatus;