function Header({
  onSave,
  onShare,
  onClearAll,
  onToggleTheme,
  onRun,
  isDark
}) {
  return (
    <header>
      <div className="logo">
        <div className="logo-mark">&lt;/&gt;</div>
        <div className="logo-name">
          Code<span>Bloom</span>
        </div>
      </div>
      <div className="spacer"></div>
      <div className="header-actions">
        <button className="btn" onClick={onSave} title="Save (Ctrl+S)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
          Save
        </button>

        <button className="btn" onClick={onShare} title="Share via URL">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          Share
        </button>

        <button className="btn" onClick={onClearAll} title="Clear all editors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Clear
        </button>

        <button className="btn btn-icon" onClick={onToggleTheme} title="Toggle theme">
          {isDark ? '🌙' : '☀️'}
        </button>

        <button className="btn btn-run" onClick={onRun} title="Run code (Ctrl+Enter)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          Run
        </button>
      </div>
    </header>
  );
}

export default Header;
