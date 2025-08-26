import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppHealth } from '../types/health';
import { healthApi } from '../services/healthApi';
import './AppDetail.css';

const AppDetail: React.FC = () => {
  const { appCode } = useParams<{ appCode: string }>();
  const [appHealth, setAppHealth] = useState<AppHealth | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAppHealth = async (isRefresh = false) => {
    if (!appCode) return;
    
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!appHealth) {
        setInitialLoading(true);
      }
      setError(null);
      
      const health = await healthApi.getAppHealth(appCode);
      setAppHealth(health);
    } catch (err) {
      setError('Failed to fetch app health details');
      console.error(err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchAppHealth(true);
  };

  useEffect(() => {
    fetchAppHealth();
    const interval = setInterval(() => fetchAppHealth(true), 15000);
    return () => clearInterval(interval);
  }, [appCode]);

  // Show loading only on initial load when no data exists
  if (initialLoading && !appHealth) {
    return <div className="app-detail-loading">Loading app details...</div>;
  }

  // Show error only if no data exists and there's an error
  if (error && !appHealth) {
    return (
      <div className="app-detail-error">
        <p>{error}</p>
        <button onClick={() => fetchAppHealth()}>Retry</button>
        <Link to="/" className="back-link">← Back to Dashboard</Link>
      </div>
    );
  }

  if (!appHealth) {
    return (
      <div className="app-detail-error">
        <p>App not found</p>
        <Link to="/" className="back-link">← Back to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="app-detail">
      <header className="app-detail-header">
        <div className="header-content">
          <Link to="/" className="back-button">← Dashboard</Link>
          <div className="app-title">
            <h1>{appHealth.appCode}</h1>
            <div className={`status-badge ${appHealth.overallStatus.toLowerCase()}`}>
              {appHealth.overallStatus}
            </div>
          </div>
        </div>
        <div className="header-info">
          <p>Last checked: {new Date(appHealth.lastChecked).toLocaleString()}</p>
          {refreshing && <p className="refresh-status">🔄 Refreshing...</p>}
          {error && appHealth && <p className="error-status">⚠️ {error}</p>}
        </div>
      </header>

      <div className="app-overview">
        <div className="overview-card">
          <h3>Overall Status</h3>
          <div className={`status-indicator ${appHealth.overallStatus.toLowerCase()}`}>
            {appHealth.overallStatus}
          </div>
        </div>
        <div className="overview-card">
          <h3>Total Pods</h3>
          <div className="metric-value">{appHealth.pods.length}</div>
        </div>
        <div className="overview-card">
          <h3>Healthy Pods</h3>
          <div className="metric-value healthy">
            {appHealth.pods.filter(pod => pod.status === 'UP').length}
          </div>
        </div>
        <div className="overview-card">
          <h3>Failed Pods</h3>
          <div className="metric-value failed">
            {appHealth.pods.filter(pod => pod.status !== 'UP').length}
          </div>
        </div>
      </div>

      <div className="pods-section">
        <h2>Pod Details</h2>
        <div className="pods-grid">
          {appHealth.pods.map((pod, index) => (
            <div key={index} className={`pod-card ${pod.status.toLowerCase()}`}>
              <div className="pod-header">
                <h4>Pod {index + 1}</h4>
                <div className={`pod-status ${pod.status.toLowerCase()}`}>
                  {pod.status}
                </div>
              </div>
              <div className="pod-details">
                <p><strong>URL:</strong> {pod.podUrl}</p>
                <p><strong>Response Time:</strong> {pod.responseTimeMs}ms</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button 
        className={`refresh-button ${refreshing ? 'refreshing' : ''}`} 
        onClick={handleRefresh}
        disabled={refreshing}
      >
        {refreshing ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>
  );
};

export default AppDetail;