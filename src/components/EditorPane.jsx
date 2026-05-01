function EditorPane({ type, textareaRef, onClearPane, paneRef }) {
  return (
    <div className={`editor-pane pane-${type}`} ref={paneRef}>
      <div className="pane-tab">
        <div className="tab-indicator"></div>
        <span className="pane-label">{type.toUpperCase()}</span>
        <div className="spacer"></div>
        <button className="pane-btn" onClick={() => onClearPane(type)}>
          Clear
        </button>
      </div>
      <div className="editor-wrap">
        <textarea ref={textareaRef}></textarea>
      </div>
    </div>
  );
}

export default EditorPane;
