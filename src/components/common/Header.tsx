import React from 'react';
import ThemeToggle from './ThemeToggle';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  showThemeToggle?: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  title, 
  subtitle, 
  actions, 
  breadcrumb, 
  showThemeToggle = true 
}) => {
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
          
          <div className="header-actions">
            {actions}
            {showThemeToggle && (
              <div className="header-theme-toggle">
                <ThemeToggle className="compact" />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;