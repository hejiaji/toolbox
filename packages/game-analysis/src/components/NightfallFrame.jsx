import React from 'react';
import { Link } from 'react-router-dom';
import './Analytics.css';

export function NightfallFrame({ className = '', children, actions }) {
  return (
    <div className={`nightfall-analytics ${className}`.trimEnd()}>
      <div className="nf-shell">
        <header className="nf-header">
          <Link to="/" className="nf-brand" aria-label="NIGHTFALL，返回工具箱">
            <span className="nf-logo" aria-hidden="true">☾</span>
            <span>NIGHTFALL<small>狼人杀 · 对局档案</small></span>
          </Link>
          <div className="nf-header-actions">{actions}</div>
        </header>
        {children}
      </div>
    </div>
  );
}

export function NightfallSky({ label }) {
  return (
    <div className="nf-sky" aria-hidden="true">
      <div className="nf-orbit" />
      <div className="nf-moon" />
      {label && <div className="nf-sky-label">{label}</div>}
    </div>
  );
}
