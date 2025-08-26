import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppInfo, AppHealthWithInfo } from '../types/health';
import { healthApi } from '../services/healthApi';
import { localStorage } from '../utils/localStorage';
import Header from './common/Header';
import Card from './common/Card';
import Table, { Column } from './common/Table';
import '../styles/variables.css';
import '../styles/base.css';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [appInfos, setAppInfos] = useState<AppInfo[]>([]);
  const [appsWithHealth, setAppsWithHealth] = useState<AppHealthWithInfo[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingApps, setLoadingApps] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('appName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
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

      // If we didn't have cached data, initialize with empty health
      if (!cachedAppInfos) {
        setAppsWithHealth(freshAppInfos.map(info => ({
          appCode: info.appCode,
          appName: info.appName,
          overallStatus: 'LOADING',
          pods: [],
          lastChecked: new Date().toISOString()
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
    setLoadingApps(prev => new Set(prev).add(appCode));
    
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
      setLoadingApps(prev => {
        const newSet = new Set(prev);
        newSet.delete(appCode);
        return newSet;
      });
    }
  };

  const updateAppHealth = (appCode: string, healthData: any) => {
    const appInfo = appInfos.find(info => info.appCode === appCode);
    setAppsWithHealth(prev => {
      const updated = prev.map(app => 
        app.appCode === appCode 
          ? { ...healthData, appName: appInfo?.appName || appCode }
          : app
      );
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

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const sortedApps = React.useMemo(() => {
    return [...appsWithHealth].sort((a, b) => {
      let aValue = a[sortBy as keyof AppHealthWithInfo];
      let bValue = b[sortBy as keyof AppHealthWithInfo];

      // Handle special sorting for health status
      if (sortBy === 'overallStatus') {
        const statusOrder = { 'UP': 3, 'LOADING': 2, 'DOWN': 1, 'ERROR': 0 };
        aValue = statusOrder[a.overallStatus as keyof typeof statusOrder] || 0;
        bValue = statusOrder[b.overallStatus as keyof typeof statusOrder] || 0;
      }

      // Handle pod count sorting
      if (sortBy === 'podCount') {
        aValue = a.pods?.length || 0;
        bValue = b.pods?.length || 0;
      }

      // Handle healthy pods sorting
      if (sortBy === 'healthyPods') {
        aValue = a.pods?.filter(p => p.status === 'UP').length || 0;
        bValue = b.pods?.filter(p => p.status === 'UP').length || 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [appsWithHealth, sortBy, sortOrder]);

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
  const totalApps = appsWithHealth.length;
  const healthyApps = appsWithHealth.filter(app => app.overallStatus === 'UP').length;
  const failedApps = appsWithHealth.filter(app => app.overallStatus === 'DOWN' || app.overallStatus === 'ERROR').length;
  const loadingApps = appsWithHealth.filter(app => app.overallStatus === 'LOADING').length;

  // Define table columns
  const columns: Column[] = [
    {
      key: 'appName',
      title: 'Application Name',
      width: '25%',
      sortable: true,
      render: (value, row) => (
        <div className="app-name-cell">
          <div className="app-primary-name">{value || row.appCode}</div>
          <div className="app-code-secondary">{row.appCode}</div>
        </div>
      )
    },
    {
      key: 'overallStatus',
      title: 'Status',
      width: '15%',
      sortable: true,
      align: 'center',
      render: (status, row) => (
        <div className="status-indicator-wrapper">
          {loadingApps.has(row.appCode) ? (
            <div className="status-indicator loading">
              <div className="status-dot loading animate-spin"></div>
              Loading
            </div>
          ) : (
            <div className={`status-indicator ${status.toLowerCase()}`}>
              <div className={`status-dot ${status.toLowerCase()}`}></div>
              {status}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'podCount',
      title: 'Total Pods',
      width: '12%',
      sortable: true,
      align: 'center',
      render: (_, row) => (
        <div className="metric-value">
          <div className="metric-number">{row.pods?.length || 0}</div>
        </div>
      )
    },
    {
      key: 'healthyPods',
      title: 'Healthy Pods',
      width: '15%',
      sortable: true,
      align: 'center',
      render: (_, row) => {
        const healthy = row.pods?.filter(p => p.status === 'UP').length || 0;
        const total = row.pods?.length || 0;
        return (
          <div className="metric-value">
            <div className="metric-number success">{healthy}</div>
            <div className="metric-label">of {total}</div>
          </div>
        );
      }
    },
    {
      key: 'failedPods',
      title: 'Failed Pods',
      width: '15%',
      sortable: true,
      align: 'center',
      render: (_, row) => {
        const failed = row.pods?.filter(p => p.status !== 'UP').length || 0;
        const total = row.pods?.length || 0;
        return (
          <div className="metric-value">
            <div className={`metric-number ${failed > 0 ? 'error' : 'muted'}`}>{failed}</div>
            <div className="metric-label">of {total}</div>
          </div>
        );
      }
    },
    {
      key: 'lastChecked',
      title: 'Last Checked',
      width: '12%',
      sortable: true,
      render: (value, row) => (
        <div className="timestamp-cell">
          {row.overallStatus === 'LOADING' ? (
            <span className="loading-text">Loading...</span>
          ) : (
            <span>{new Date(value).toLocaleTimeString()}</span>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      title: 'Actions',
      width: '8%',
      align: 'center',
      render: (_, row) => (
        <button
          className="action-button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/app/${row.appCode}`);
          }}
          disabled={row.overallStatus === 'LOADING'}
        >
          Details
        </button>
      )
    }
  ];

  if (initialLoading && appsWithHealth.length === 0) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading application monitoring dashboard...</p>
      </div>
    );
  }

  if (error && appsWithHealth.length === 0) {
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
            <div className="header-status">
              <div className={`header-status-dot ${refreshing ? 'info' : 'success'}`}></div>
              <span>
                {refreshing ? 'Refreshing...' : `Updated ${lastUpdated.toLocaleTimeString()}`}
              </span>
            </div>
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
            <div className="metric-number">{totalApps}</div>
            <div className="metric-label">Total Applications</div>
          </Card>
          
          <Card variant="metric" className="metric-success">
            <div className="metric-number success">{healthyApps}</div>
            <div className="metric-label">Healthy Apps</div>
            <div className="metric-change positive">
              <span>↗</span> {totalApps > 0 ? Math.round((healthyApps / totalApps) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-error">
            <div className="metric-number error">{failedApps}</div>
            <div className="metric-label">Failed Apps</div>
            <div className={`metric-change ${failedApps > 0 ? 'negative' : 'positive'}`}>
              <span>{failedApps > 0 ? '↘' : '→'}</span> {totalApps > 0 ? Math.round((failedApps / totalApps) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-info">
            <div className="metric-number info">{loadingApps}</div>
            <div className="metric-label">Loading</div>
            <div className="metric-change">
              <span className="animate-pulse">⟳</span> Updating...
            </div>
          </Card>
        </div>

        {/* Applications Table */}
        <Card
          title="Application Status Overview"
          subtitle={`${totalApps} applications being monitored`}
        >
          <Table
            columns={columns}
            data={sortedApps}
            loading={initialLoading}
            onRowClick={(row) => navigate(`/app/${row.appCode}`)}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
          />
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;