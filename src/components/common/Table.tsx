import React from 'react';
import './Table.css';

export interface Column {
  key: string;
  title: string;
  width?: string;
  render?: (value: any, row: any) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
}

interface TableProps {
  columns: Column[];
  data: any[];
  loading?: boolean;
  onRowClick?: (row: any) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  className?: string;
  rowClassName?: (row: any) => string;
  emptyStateMessage?: string;
}

const Table: React.FC<TableProps> = ({
  columns,
  data,
  loading = false,
  onRowClick,
  sortBy,
  sortOrder,
  onSort,
  className = '',
  rowClassName,
  emptyStateMessage = 'No data available'
}) => {
  const handleSort = (column: Column) => {
    if (!column.sortable || !onSort) return;
    onSort(column.key);
  };

  const getSortIcon = (column: Column) => {
    if (!column.sortable) return null;
    
    const isActive = sortBy === column.key;
    const icon = sortOrder === 'asc' ? '↑' : '↓';
    
    return (
      <span className={`sort-icon ${isActive ? 'active' : ''}`}>
        {isActive ? icon : '↕'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="table-container">
        <div className="table-loading">
          <div className="loading-spinner"></div>
          <p>Loading data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`table-container ${className}`}>
      <div className="table-wrapper">
        <table className="enterprise-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width, textAlign: column.align || 'left' }}
                  className={column.sortable ? 'sortable' : ''}
                  onClick={() => handleSort(column)}
                >
                  <div className="th-content">
                    <span>{column.title}</span>
                    {getSortIcon(column)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="empty-state">
                  <div className="empty-content">
                    <div className="empty-icon">📊</div>
                    <p>{emptyStateMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={index}
                  className={`${onRowClick ? 'clickable' : ''} ${rowClassName ? rowClassName(row) : ''}`}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      style={{ textAlign: column.align || 'left' }}
                    >
                      {column.render
                        ? column.render(row[column.key], row)
                        : row[column.key] || '-'
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Table;