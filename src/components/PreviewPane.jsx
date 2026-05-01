function PreviewPane({ iframeRef, errorOverlayRef, onRefresh, previewPaneRef }) {
  return (
    <div className="preview-pane" style={{ flex: 1, minHeight: 0 }} ref={previewPaneRef}>
      <div className="preview-tab">
        <div className="preview-title">
          <div className="live-dot"></div>
          Live Preview
        </div>
        <div style={{ flex: 1 }}></div>
        <button className="pane-btn" onClick={onRefresh}>
          ↺ Refresh
        </button>
      </div>
      <div className="preview-frame-wrap">
        <iframe ref={iframeRef} id="preview-frame" sandbox="allow-scripts allow-modals"></iframe>
        <div className="error-overlay" ref={errorOverlayRef}></div>
      </div>
    </div>
  );
}

export default PreviewPane;
