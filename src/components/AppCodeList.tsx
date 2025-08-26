import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppCodeSummary } from '../types/health';
import Card from './common/Card';
import Table, { Column } from './common/Table';
import './AppCodeList.css';

interface AppCodeListProps {
  appCodeSummaries: AppCodeSummary[];
  loading: boolean;
  onRowClick?: (appCode: string) => void;
}

const AppCodeList: React.FC<AppCodeListProps> = ({ 
  appCodeSummaries, 
  loading, 
  onRowClick 
}) => {
  const navigate = useNavigate();

  const handleRowClick = (row: AppCodeSummary) => {
    if (onRowClick) {
      onRowClick(row.appCode);
    } else {
      navigate(`/appcode/${row.appCode}`);
    }
  };

  const columns: Column[] = [
    {
      key: 'appCode',
      title: 'App Code',
      width: '20%',
      sortable: true,
      render: (value, row) => (
        <div className="app-code-cell">
          <div className="app-code-primary">{value}</div>
        </div>
      )
    },
    {
      key: 'appName',
      title: 'Application Name',
      width: '25%',
      sortable: true,
      render: (value, row) => (
        <div className="app-name-cell">
          <div className="app-name-primary">{value}</div>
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
          <div className={`status-indicator ${status.toLowerCase()}`}>
            <div className={`status-dot ${status.toLowerCase()}`}></div>
            {status}
          </div>
        </div>
      )
    },
    {
      key: 'totalInstances',
      title: 'Total Instances',
      width: '12%',
      sortable: true,
      align: 'center',
      render: (value) => (
        <div className="metric-value">
          <div className="metric-number">{value}</div>
        </div>
      )
    },
    {
      key: 'healthyInstances',
      title: 'Healthy Instances',
      width: '15%',
      sortable: true,
      align: 'center',
      render: (value, row) => (
        <div className="metric-value">
          <div className="metric-number success">{value}</div>
          <div className="metric-label">of {row.totalInstances}</div>
        </div>
      )
    },
    {
      key: 'failedInstances',
      title: 'Failed Instances',
      width: '13%',
      sortable: true,
      align: 'center',
      render: (value, row) => (
        <div className="metric-value">
          <div className={`metric-number ${value > 0 ? 'error' : 'muted'}`}>{value}</div>
          <div className="metric-label">of {row.totalInstances}</div>
        </div>
      )
    }
  ];

  return (
    <Card
      title="Application Codes Overview"
      subtitle={`${appCodeSummaries.length} application codes being monitored`}
    >
      <Table
        columns={columns}
        data={appCodeSummaries}
        loading={loading}
        onRowClick={handleRowClick}
        emptyStateMessage="No application codes found"
        rowClassName={(row) => `app-code-row status-${row.overallStatus.toLowerCase()}`}
      />
    </Card>
  );
};

export default AppCodeList;