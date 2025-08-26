import React from 'react';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumb?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({ title, subtitle, actions, breadcrumb }) => {
  return (
    <header className="page-header">
      <div className="container-fluid">
        <div className="header-content">
          <div className="header-left">
            {breadcrumb && (
              <nav className="breadcrumb">
                {breadcrumb}
              </nav>
            )}
            <div className="header-title-section">
              <h1 className="page-title">{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>
          
          {actions && (
            <div className="header-actions">
              {actions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;