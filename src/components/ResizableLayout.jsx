function ResizableLayout({
  splitVerticalRef,
  editorsRowRef,
  hDragRef,
  vDrag1Ref,
  vDrag2Ref,
  editorPanes,
  previewPane
}) {
  return (
    <div className="workspace">
      <div className="split-vertical" ref={splitVerticalRef}>
        <div className="editors-row" ref={editorsRowRef} style={{ height: '55%' }}>
          {editorPanes.html}
          <div className="v-drag" ref={vDrag1Ref}></div>
          {editorPanes.css}
          <div className="v-drag" ref={vDrag2Ref}></div>
          {editorPanes.js}
        </div>

        <div className="h-drag" ref={hDragRef}></div>

        {previewPane}
      </div>
    </div>
  );
}

export default ResizableLayout;
