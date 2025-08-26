import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppHealth, AppInfo } from '../types/health';
import { healthApi } from '../services/healthApi';
import { localStorage } from '../utils/localStorage';
import Header from './common/Header';
import Card from './common/Card';
import Table, { Column } from './common/Table';
import RealTimeStatus from './common/RealTimeStatus';
import '../styles/variables.css';
import '../styles/base.css';
import './AppDetail.css';

const AppDetail: React.FC = () => {
  const { appCode } = useParams<{ appCode: string }>();
  const navigate = useNavigate();
  const [appHealth, setAppHealth] = useState<AppHealth | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [sortBy, setSortBy] = useState<string>('podIndex');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const loadAppInfo = async () => {
    if (!appCode) return;
    
    try {
      // Try cache first
      const cachedAppInfos = localStorage.get<AppInfo[]>('app-infos');
      const foundInfo = cachedAppInfos?.find(info => info.appCode === appCode);
      if (foundInfo) {
        setAppInfo(foundInfo);
      } else {
        // Fetch fresh app infos if not in cache
        const freshAppInfos = await healthApi.getAllAppInfos();
        const foundFreshInfo = freshAppInfos.find(info => info.appCode === appCode);
        if (foundFreshInfo) {
          setAppInfo(foundFreshInfo);
        }
      }
    } catch (err) {
      console.error('Failed to load app info:', err);
    }
  };

  const fetchAppHealth = async (isRefresh = false) => {
    if (!appCode) return;
    
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!appHealth) {
        setInitialLoading(true);
      }
      setError(null);

      // Try cache first (only if not refreshing)
      if (!isRefresh) {
        const cachedHealth = localStorage.get<AppHealth>(`app-health-${appCode}`);
        if (cachedHealth && !localStorage.isExpired(`app-health-${appCode}`)) {
          setAppHealth(cachedHealth);
        }
      }
      
      const health = await healthApi.getAppHealth(appCode);
      setAppHealth(health);
      localStorage.set(`app-health-${appCode}`, health, 2 * 60 * 1000); // Cache for 2 minutes
      setLastUpdated(new Date());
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

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  useEffect(() => {
    loadAppInfo();
    fetchAppHealth();
    const interval = setInterval(() => fetchAppHealth(true), 30000);
    return () => clearInterval(interval);
  }, [appCode]);

  // Sort pods data
  const sortedPods = React.useMemo(() => {
    if (!appHealth?.pods) return [];
    
    return [...appHealth.pods].map((pod, index) => ({ ...pod, podIndex: index + 1 })).sort((a, b) => {
      let aValue: any = a[sortBy as keyof typeof a];
      let bValue: any = b[sortBy as keyof typeof b];

      // Handle special sorting for status
      if (sortBy === 'status') {
        const statusOrder = { 'UP': 2, 'DOWN': 1, 'ERROR': 0 };
        aValue = statusOrder[a.status as keyof typeof statusOrder] || 0;
        bValue = statusOrder[b.status as keyof typeof statusOrder] || 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [appHealth?.pods, sortBy, sortOrder]);

  // Calculate metrics
  const totalPods = appHealth?.pods.length || 0;
  const healthyPods = appHealth?.pods.filter(pod => pod.status === 'UP').length || 0;
  const failedPods = appHealth?.pods.filter(pod => pod.status !== 'UP').length || 0;
  const avgResponseTime = totalPods > 0 
    ? Math.round((appHealth?.pods.reduce((sum, pod) => sum + (pod.responseTimeMs || 0), 0) || 0) / totalPods)
    : 0;

  // Define pod table columns
  const podColumns: Column[] = [
    {
      key: 'podIndex',
      title: 'Pod #',
      width: '10%',
      sortable: true,
      align: 'center',
      render: (value) => (
        <div className="pod-index">
          <span className="pod-number">#{value}</span>
        </div>
      )
    },
    {
      key: 'podUrl',
      title: 'Pod URL',
      width: '35%',
      sortable: true,
      render: (value) => (
        <div className="pod-url-cell">
          <span className="pod-url" title={value}>{value}</span>
        </div>
      )
    },
    {
      key: 'status',
      title: 'Status',
      width: '15%',
      sortable: true,
      align: 'center',
      render: (status) => (
        <div className="status-indicator-wrapper">
          <div className={`status-indicator ${status.toLowerCase()}`}>
            <div className={`status-dot ${status.toLowerCase()}`}></div>
            {status}
          </div>
        </div>
      )
    },
    {
      key: 'responseTimeMs',
      title: 'Response Time',
      width: '20%',
      sortable: true,
      align: 'center',
      render: (value) => (
        <div className="response-time-cell">
          <div className={`response-time ${value > 1000 ? 'slow' : value > 500 ? 'medium' : 'fast'}`}>
            {value}ms
          </div>
        </div>
      )
    },
    {
      key: 'lastChecked',
      title: 'Last Checked',
      width: '20%',
      sortable: true,
      render: () => (
        <div className="timestamp-cell">
          {appHealth?.lastChecked ? new Date(appHealth.lastChecked).toLocaleTimeString() : 'N/A'}
        </div>
      )
    }
  ];

  if (initialLoading && !appHealth) {
    return (
      <div className="app-detail-loading">
        <div className="loading-spinner"></div>
        <p>Loading application details...</p>
      </div>
    );
  }

  if (error && !appHealth) {
    return (
      <div className="app-detail-error">
        <div className="error-icon">⚠️</div>
        <h3>Failed to Load Application</h3>
        <p>{error}</p>
        <div className="error-actions">
          <button className="header-btn" onClick={() => fetchAppHealth()}>
            <span>🔄</span> Retry
          </button>
          <button className="header-btn secondary" onClick={() => navigate('/')}>
            <span>←</span> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!appHealth) {
    return (
      <div className="app-detail-error">
        <div className="error-icon">❓</div>
        <h3>Application Not Found</h3>
        <p>The requested application could not be found.</p>
        <button className="header-btn secondary" onClick={() => navigate('/')}>
          <span>←</span> Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="enterprise-app-detail">
      <Header
        title={appInfo?.appName || appCode || 'Application Details'}
        subtitle={`Monitoring ${totalPods} pod${totalPods !== 1 ? 's' : ''} • App Code: ${appCode}`}
        breadcrumb={
          <>
            <button className="breadcrumb-link" onClick={() => navigate('/')}>
              Dashboard
            </button>
            <span className="breadcrumb-separator">/</span>
            <span>{appCode}</span>
          </>
        }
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

      <div className="app-detail-content container-fluid">
        {/* Status Overview Metrics */}
        <div className="metrics-grid grid grid-cols-4 gap-6 mb-8">
          <Card variant="metric" className={`metric-${appHealth.overallStatus.toLowerCase() === 'up' ? 'success' : 'error'}`}>
            <div className="metric-number">{appHealth.overallStatus}</div>
            <div className="metric-label">Overall Status</div>
            <div className={`metric-change ${appHealth.overallStatus === 'UP' ? 'positive' : 'negative'}`}>
              <span>{appHealth.overallStatus === 'UP' ? '✓' : '✗'}</span>
              System {appHealth.overallStatus === 'UP' ? 'Healthy' : 'Critical'}
            </div>
          </Card>
          
          <Card variant="metric">
            <div className="metric-number">{totalPods}</div>
            <div className="metric-label">Total Pods</div>
            <div className="metric-change">
              <span>🔗</span> Active Endpoints
            </div>
          </Card>
          
          <Card variant="metric" className="metric-success">
            <div className="metric-number success">{healthyPods}</div>
            <div className="metric-label">Healthy Pods</div>
            <div className="metric-change positive">
              <span>↗</span> {totalPods > 0 ? Math.round((healthyPods / totalPods) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className={failedPods > 0 ? "metric-error" : ""}>
            <div className={`metric-number ${failedPods > 0 ? 'error' : 'muted'}`}>{failedPods}</div>
            <div className="metric-label">Failed Pods</div>
            <div className={`metric-change ${failedPods > 0 ? 'negative' : 'positive'}`}>
              <span>{failedPods > 0 ? '↘' : '→'}</span> {totalPods > 0 ? Math.round((failedPods / totalPods) * 100) : 0}%
            </div>
          </Card>
        </div>

        {/* Performance Metrics */}
        <div className="performance-section mb-8">
          <Card
            title="Performance Overview"
            subtitle="Real-time metrics and response time analysis"
          >
            <div className="performance-grid grid grid-cols-3 gap-6">
              <div className="performance-metric">
                <div className="performance-label">Average Response Time</div>
                <div className={`performance-value ${avgResponseTime > 1000 ? 'slow' : avgResponseTime > 500 ? 'medium' : 'fast'}`}>
                  {avgResponseTime}ms
                </div>
              </div>
              <div className="performance-metric">
                <div className="performance-label">Fastest Pod</div>
                <div className="performance-value fast">
                  {totalPods > 0 ? Math.min(...appHealth.pods.map(p => p.responseTimeMs || 0)) : 0}ms
                </div>
              </div>
              <div className="performance-metric">
                <div className="performance-label">Slowest Pod</div>
                <div className="performance-value slow">
                  {totalPods > 0 ? Math.max(...appHealth.pods.map(p => p.responseTimeMs || 0)) : 0}ms
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Pod Details Table */}
        <Card
          title="Pod Status Details"
          subtitle={`Detailed view of all ${totalPods} pod${totalPods !== 1 ? 's' : ''} and their current health status`}
        >
          {totalPods === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No Pods Configured</h3>
              <p>This application doesn't have any pods configured for monitoring.</p>
            </div>
          ) : (
            <Table
              columns={podColumns}
              data={sortedPods}
              loading={initialLoading}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
            />
          )}
        </Card>
      </div>
    </div>
  );
};

export default AppDetail;