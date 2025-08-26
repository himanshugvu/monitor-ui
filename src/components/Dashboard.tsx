import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppInfo, AppHealthWithInfo, AppCodeSummary } from '../types/health';
import { healthApi } from '../services/healthApi';
import { localStorage } from '../utils/localStorage';
import { useValueAnimation } from '../hooks/useValueAnimation';
import Header from './common/Header';
import Card from './common/Card';
import AppCodeList from './AppCodeList';
import RealTimeStatus from './common/RealTimeStatus';
import '../styles/variables.css';
import '../styles/base.css';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [appInfos, setAppInfos] = useState<AppInfo[]>([]);
  const [appCodeSummaries, setAppCodeSummaries] = useState<AppCodeSummary[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingAppCodes, setLoadingAppCodes] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Load app infos first (fast)
  const loadAppInfos = async () => {
    try {
      // Try cache first
      const cachedAppInfos = localStorage.get<AppInfo[]>('app-infos');
      if (cachedAppInfos) {
        setAppInfos(cachedAppInfos);
        // Initialize empty health data for immediate display
        setAppsWithHealth(cachedAppInfos.map(info => ({
          appCode: info.appCode,
          appName: info.appName,
          overallStatus: 'LOADING',
          pods: [],
          lastChecked: new Date().toISOString()
        })));
      }

      // Fetch fresh app infos
      const freshAppInfos = await healthApi.getAllAppInfos();
      setAppInfos(freshAppInfos);
      localStorage.set('app-infos', freshAppInfos, 30 * 60 * 1000); // Cache for 30 minutes

      // Create initial app code summaries
      if (!cachedAppInfos) {
        setAppCodeSummaries(freshAppInfos.map(info => ({
          appCode: info.appCode,
          appName: info.appName,
          totalInstances: 1, // For now, each app code has 1 instance
          healthyInstances: 0,
          failedInstances: 0,
          overallStatus: 'LOADING' as const,
          instances: []
        })));
      }
    } catch (err) {
      setError('Failed to load app information');
      console.error(err);
    } finally {
      setInitialLoading(false);
    }
  };

  // Load health data for each app progressively
  const loadAppHealth = async (appCode: string) => {
    setLoadingAppCodes(prev => new Set(prev).add(appCode));
    
    try {
      // Try cache first
      const cachedHealth = localStorage.get<any>(`app-health-${appCode}`);
      if (cachedHealth && !localStorage.isExpired(`app-health-${appCode}`)) {
        updateAppHealth(appCode, cachedHealth);
      }

      // Fetch fresh data
      const healthData = await healthApi.getAppHealth(appCode);
      updateAppHealth(appCode, healthData);
      localStorage.set(`app-health-${appCode}`, healthData, 2 * 60 * 1000); // Cache for 2 minutes
    } catch (err) {
      console.error(`Failed to load health for ${appCode}:`, err);
      updateAppHealth(appCode, {
        appCode,
        overallStatus: 'ERROR',
        pods: [],
        lastChecked: new Date().toISOString()
      });
    } finally {
      setLoadingAppCodes(prev => {
        const newSet = new Set(prev);
        newSet.delete(appCode);
        return newSet;
      });
    }
  };

  const updateAppHealth = (appCode: string, healthData: any) => {
    const appInfo = appInfos.find(info => info.appCode === appCode);
    setAppCodeSummaries(prev => {
      const updated = prev.map(summary => {
        if (summary.appCode === appCode) {
          const isHealthy = healthData.overallStatus === 'UP';
          return {
            ...summary,
            totalInstances: 1,
            healthyInstances: isHealthy ? 1 : 0,
            failedInstances: isHealthy ? 0 : 1,
            overallStatus: healthData.overallStatus === 'UP' ? 'UP' as const : 
                          healthData.overallStatus === 'DOWN' ? 'DOWN' as const : 
                          'PARTIAL' as const,
            instances: [{ ...healthData, appName: appInfo?.appName || appCode }]
          };
        }
        return summary;
      });
      return updated;
    });
  };

  // Load all app health data
  const loadAllAppHealth = async () => {
    if (appInfos.length === 0) return;
    
    setRefreshing(true);
    const promises = appInfos.map(info => loadAppHealth(info.appCode));
    await Promise.allSettled(promises);
    setRefreshing(false);
  };

  const handleRefresh = () => {
    setLastUpdated(new Date());
    loadAllAppHealth();
  };

  const handleAppCodeClick = (appCode: string) => {
    navigate(`/appcode/${appCode}`);
  };

  useEffect(() => {
    loadAppInfos();
  }, []);

  useEffect(() => {
    if (appInfos.length > 0) {
      loadAllAppHealth();
      const interval = setInterval(loadAllAppHealth, 30000);
      return () => clearInterval(interval);
    }
  }, [appInfos]);

  // Calculate summary stats
  const totalAppCodes = appCodeSummaries.length;
  const healthyAppCodes = appCodeSummaries.filter(summary => summary.overallStatus === 'UP').length;
  const failedAppCodes = appCodeSummaries.filter(summary => summary.overallStatus === 'DOWN' || summary.overallStatus === 'PARTIAL').length;
  const appCodesInLoading = appCodeSummaries.filter(summary => summary.overallStatus === 'LOADING').length;

  // Animation classes for metric changes
  const totalAppCodesAnimation = useValueAnimation(totalAppCodes);
  const healthyAppCodesAnimation = useValueAnimation(healthyAppCodes);
  const failedAppCodesAnimation = useValueAnimation(failedAppCodes);
  const loadingAppCodesAnimation = useValueAnimation(appCodesInLoading);


  if (initialLoading && appCodeSummaries.length === 0) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading application monitoring dashboard...</p>
      </div>
    );
  }

  if (error && appCodeSummaries.length === 0) {
    return (
      <div className="dashboard-error">
        <div className="error-icon">⚠️</div>
        <h3>Failed to Load Dashboard</h3>
        <p>{error}</p>
        <button className="header-btn" onClick={loadAppInfos}>
          <span>🔄</span> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="enterprise-dashboard">
      <Header
        title="Application Health Monitoring"
        subtitle="Real-time monitoring and health status of all registered applications"
        actions={
          <div className="header-actions-group">
            <RealTimeStatus
              className="inline"
              isConnected={!error}
              isUpdating={refreshing}
              lastUpdated={lastUpdated}
              updateInterval={30000}
            />
            <button
              className="header-btn"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <span>🔄</span>
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        }
      />

      <div className="dashboard-content container-fluid">
        {/* Summary Metrics */}
        <div className="metrics-grid grid grid-cols-4 gap-6 mb-8">
          <Card variant="metric">
            <div className={`metric-number ${totalAppCodesAnimation}`}>{totalAppCodes}</div>
            <div className="metric-label">Total App Codes</div>
          </Card>
          
          <Card variant="metric" className="metric-success">
            <div className={`metric-number success ${healthyAppCodesAnimation}`}>{healthyAppCodes}</div>
            <div className="metric-label">Healthy App Codes</div>
            <div className="metric-change positive">
              <span>↗</span> {totalAppCodes > 0 ? Math.round((healthyAppCodes / totalAppCodes) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-error">
            <div className={`metric-number error ${failedAppCodesAnimation}`}>{failedAppCodes}</div>
            <div className="metric-label">Failed App Codes</div>
            <div className={`metric-change ${failedAppCodes > 0 ? 'negative' : 'positive'}`}>
              <span>{failedAppCodes > 0 ? '↘' : '→'}</span> {totalAppCodes > 0 ? Math.round((failedAppCodes / totalAppCodes) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-info">
            <div className={`metric-number info ${loadingAppCodesAnimation}`}>{appCodesInLoading}</div>
            <div className="metric-label">Loading</div>
            <div className="metric-change">
              <span className="animate-pulse">⟳</span> Updating...
            </div>
          </Card>
        </div>

        {/* App Codes Table */}
        <AppCodeList
          appCodeSummaries={appCodeSummaries}
          loading={initialLoading}
          onRowClick={handleAppCodeClick}
        />
      </div>
    </div>
  );
};

export default Dashboard;