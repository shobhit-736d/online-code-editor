function StatusBar({ line, col, htmlChars, cssChars, jsChars }) {
  return (
    <div className="statusbar">
      <div className="status-item">
        Ln <span>{line}</span>
      </div>
      <div className="status-item">
        Col <span>{col}</span>
      </div>
      <div className="status-item">
        HTML <span>{htmlChars}</span>ch
      </div>
      <div className="status-item">
        CSS <span>{cssChars}</span>ch
      </div>
      <div className="status-item">
        JS <span>{jsChars}</span>ch
      </div>
      <div className="status-spacer"></div>
      <div className="status-item">
        Auto-save <span>ON</span>
      </div>
      <div className="status-item">CodeBloom v1.0</div>
      <div className="status-item">Copyright © 2026 Shobhit Yadav. All rights reserved.</div>
    </div>
  );
}

export default StatusBar;
