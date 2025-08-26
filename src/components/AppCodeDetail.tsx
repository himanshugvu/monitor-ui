import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppHealth, AppInfo, AppCodeSummary } from '../types/health';
import { healthApi } from '../services/healthApi';
import { localStorage } from '../utils/localStorage';
import { useValueAnimation } from '../hooks/useValueAnimation';
import Header from './common/Header';
import Card from './common/Card';
import Table, { Column } from './common/Table';
import RealTimeStatus from './common/RealTimeStatus';
import '../styles/variables.css';
import '../styles/base.css';
import './AppCodeDetail.css';

const AppCodeDetail: React.FC = () => {
  const { appCode } = useParams<{ appCode: string }>();
  const navigate = useNavigate();
  const [appInstances, setAppInstances] = useState<AppHealth[]>([]);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [sortBy, setSortBy] = useState<string>('appCode');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const loadAppInfo = async () => {
    if (!appCode) return;
    
    try {
      const cachedAppInfos = localStorage.get<AppInfo[]>('app-infos');
      const foundInfo = cachedAppInfos?.find(info => info.appCode === appCode);
      if (foundInfo) {
        setAppInfo(foundInfo);
      } else {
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

  const fetchAppInstances = async (isRefresh = false) => {
    if (!appCode) return;
    
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (appInstances.length === 0) {
        setInitialLoading(true);
      }
      setError(null);

      // For now, we'll simulate multiple instances of the same app
      // In a real system, you'd have different endpoints for different instances
      const health = await healthApi.getAppHealth(appCode);
      
      // Create multiple instances for demonstration
      // In reality, this would come from your backend
      const instances: AppHealth[] = [
        {
          ...health,
          appCode: `${appCode}-INSTANCE-1`,
          lastChecked: health.lastChecked
        }
      ];
      
      setAppInstances(instances);
      setLastUpdated(new Date());
    } catch (err) {
      setError('Failed to fetch app instances');
      console.error(err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchAppInstances(true);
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
    fetchAppInstances();
    const interval = setInterval(() => fetchAppInstances(true), 30000);
    return () => clearInterval(interval);
  }, [appCode]);

  // Calculate metrics
  const totalInstances = appInstances.length;
  const healthyInstances = appInstances.filter(instance => instance.overallStatus === 'UP').length;
  const failedInstances = appInstances.filter(instance => instance.overallStatus !== 'UP').length;
  const totalPods = appInstances.reduce((sum, instance) => sum + instance.pods.length, 0);
  const healthyPods = appInstances.reduce((sum, instance) => 
    sum + instance.pods.filter(pod => pod.status === 'UP').length, 0);

  // Animations
  const totalInstancesAnimation = useValueAnimation(totalInstances);
  const healthyInstancesAnimation = useValueAnimation(healthyInstances);
  const failedInstancesAnimation = useValueAnimation(failedInstances);

  // Sort instances
  const sortedInstances = React.useMemo(() => {
    return [...appInstances].sort((a, b) => {
      let aValue: any = a[sortBy as keyof AppHealth];
      let bValue: any = b[sortBy as keyof AppHealth];

      if (sortBy === 'overallStatus') {
        const statusOrder = { 'UP': 3, 'LOADING': 2, 'DOWN': 1, 'ERROR': 0 };
        aValue = statusOrder[a.overallStatus as keyof typeof statusOrder] || 0;
        bValue = statusOrder[b.overallStatus as keyof typeof statusOrder] || 0;
      }

      if (sortBy === 'podCount') {
        aValue = a.pods?.length || 0;
        bValue = b.pods?.length || 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [appInstances, sortBy, sortOrder]);

  // Define instance table columns
  const instanceColumns: Column[] = [
    {
      key: 'appCode',
      title: 'Instance ID',
      width: '25%',
      sortable: true,
      render: (value, row) => (
        <div className="instance-id-cell">
          <div className="instance-primary">{value}</div>
          <div className="instance-secondary">{row.pods.length} pod{row.pods.length !== 1 ? 's' : ''}</div>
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
          <div className={`status-indicator ${status.toLowerCase()}`}>
            <div className={`status-dot ${status.toLowerCase()}`}></div>
            {status}
          </div>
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
        const healthy = row.pods?.filter((p: any) => p.status === 'UP').length || 0;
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
        const failed = row.pods?.filter((p: any) => p.status !== 'UP').length || 0;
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
      width: '13%',
      sortable: true,
      render: (value) => (
        <div className="timestamp-cell">
          <span>{new Date(value).toLocaleTimeString()}</span>
        </div>
      )
    },
    {
      key: 'actions',
      title: 'Actions',
      width: '10%',
      align: 'center',
      render: (_, row) => (
        <button
          className="action-button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/app/${row.appCode.split('-INSTANCE-')[0]}`);
          }}
        >
          View Pods
        </button>
      )
    }
  ];

  if (initialLoading && appInstances.length === 0) {
    return (
      <div className="app-code-detail-loading">
        <div className="loading-spinner"></div>
        <p>Loading application instances...</p>
      </div>
    );
  }

  if (error && appInstances.length === 0) {
    return (
      <div className="app-code-detail-error">
        <div className="error-icon">⚠️</div>
        <h3>Failed to Load Application Instances</h3>
        <p>{error}</p>
        <div className="error-actions">
          <button className="header-btn" onClick={() => fetchAppInstances()}>
            <span>🔄</span> Retry
          </button>
          <button className="header-btn secondary" onClick={() => navigate('/')}>
            <span>←</span> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="enterprise-app-code-detail">
      <Header
        title={`${appInfo?.appName || appCode} - Instances`}
        subtitle={`Monitoring ${totalInstances} instance${totalInstances !== 1 ? 's' : ''} of ${appCode}`}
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

      <div className="app-code-detail-content container-fluid">
        {/* Summary Metrics */}
        <div className="metrics-grid grid grid-cols-4 gap-6 mb-8">
          <Card variant="metric">
            <div className={`metric-number ${totalInstancesAnimation}`}>{totalInstances}</div>
            <div className="metric-label">Total Instances</div>
          </Card>
          
          <Card variant="metric" className="metric-success">
            <div className={`metric-number success ${healthyInstancesAnimation}`}>{healthyInstances}</div>
            <div className="metric-label">Healthy Instances</div>
            <div className="metric-change positive">
              <span>↗</span> {totalInstances > 0 ? Math.round((healthyInstances / totalInstances) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-error">
            <div className={`metric-number error ${failedInstancesAnimation}`}>{failedInstances}</div>
            <div className="metric-label">Failed Instances</div>
            <div className={`metric-change ${failedInstances > 0 ? 'negative' : 'positive'}`}>
              <span>{failedInstances > 0 ? '↘' : '→'}</span> {totalInstances > 0 ? Math.round((failedInstances / totalInstances) * 100) : 0}%
            </div>
          </Card>
          
          <Card variant="metric" className="metric-info">
            <div className="metric-number info">{totalPods}</div>
            <div className="metric-label">Total Pods</div>
            <div className="metric-change">
              <span>🔗</span> {healthyPods} Healthy
            </div>
          </Card>
        </div>

        {/* Instances Table */}
        <Card
          title={`${appCode} Instances`}
          subtitle={`All running instances of ${appInfo?.appName || appCode}`}
        >
          {totalInstances === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No Instances Running</h3>
              <p>No instances of {appCode} are currently running or configured.</p>
            </div>
          ) : (
            <Table
              columns={instanceColumns}
              data={sortedInstances}
              loading={initialLoading}
              onRowClick={(row) => navigate(`/app/${row.appCode.split('-INSTANCE-')[0]}`)}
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

export default AppCodeDetail;