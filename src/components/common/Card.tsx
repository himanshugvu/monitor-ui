import React from 'react';
import './Card.css';

interface CardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  actions?: React.ReactNode;
  loading?: boolean;
  variant?: 'default' | 'metric' | 'status';
}

const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  children,
  className = '',
  onClick,
  actions,
  loading = false,
  variant = 'default'
}) => {
  if (loading) {
    return (
      <div className={`card card-loading ${className}`}>
        <div className="card-skeleton">
          <div className="skeleton-header"></div>
          <div className="skeleton-content">
            <div className="skeleton-line"></div>
            <div className="skeleton-line"></div>
            <div className="skeleton-line short"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`card card-${variant} ${onClick ? 'clickable' : ''} ${className}`}
      onClick={onClick}
    >
      {(title || subtitle || actions) && (
        <div className="card-header">
          <div className="card-title-section">
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {actions && (
            <div className="card-actions">
              {actions}
            </div>
          )}
        </div>
      )}
      
      <div className="card-content">
        {children}
      </div>
    </div>
  );
};

export default Card;