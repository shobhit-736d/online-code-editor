import { useCallback, useEffect, useRef, useState } from 'react';
import CodeMirror from 'codemirror';

import Header from './components/Header';
import EditorPane from './components/EditorPane';
import PreviewPane from './components/PreviewPane';
import StatusBar from './components/StatusBar';
import ResizableLayout from './components/ResizableLayout';

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My App</title>
</head>
<body>
  <div class="container">
    <h1>Hello, <span id="name">Shobhit</span>!</h1>
    <p>Edit the code in the panes above to see live changes.</p>
    <button onclick="changeColor()">Click me!</button>
    <div class="card">
      <h2>Built with CodeBloom</h2>
      <p>HTML · CSS · JavaScript — all in one place.</p>
    </div>
  </div>
</body>
</html>`;

const DEFAULT_CSS = `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Segoe UI', sans-serif;
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.container {
  text-align: center;
  color: white;
  max-width: 480px;
}

h1 {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
  letter-spacing: -1px;
}

h1 span {
  background: linear-gradient(90deg, #00e5aa, #29b6f6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

p {
  color: rgba(255,255,255,0.6);
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

button {
  padding: 12px 28px;
  background: #00e5aa;
  color: #0f0c29;
  border: none;
  border-radius: 99px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, opacity 0.2s;
  margin-bottom: 2rem;
}

button:hover { transform: scale(1.05); opacity: 0.9; }
button:active { transform: scale(0.97); }

.card {
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 16px;
  padding: 1.5rem;
  backdrop-filter: blur(10px);
}

.card h2 {
  font-size: 1.1rem;
  margin-bottom: 0.4rem;
  color: #00e5aa;
}`;

const DEFAULT_JS = `// JavaScript is live!
function changeColor() {
  const colors = ['#00e5aa', '#29b6f6', '#ff7043', '#ffca28', '#ab47bc'];
  const el = document.getElementById('name');
  const picked = colors[Math.floor(Math.random() * colors.length)];
  el.style.background = \`linear-gradient(90deg, \${picked}, #fff)\`;
  el.style.webkitBackgroundClip = 'text';
  el.style.webkitTextFillColor = 'transparent';
}

// Animate on load
document.addEventListener('DOMContentLoaded', () => {
  const h1 = document.querySelector('h1');
  h1.style.animation = 'none';
  h1.style.opacity = '0';
  h1.style.transform = 'translateY(20px)';
  h1.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  setTimeout(() => {
    h1.style.opacity = '1';
    h1.style.transform = 'translateY(0)';
  }, 100);
});`;

function App() {
  const savedTheme = localStorage.getItem('cf-theme');
  const [isDark, setIsDark] = useState(savedTheme !== 'light');
  const [status, setStatus] = useState({
    line: 1,
    col: 1,
    htmlChars: 0,
    cssChars: 0,
    jsChars: 0
  });
  const [toastMessage, setToastMessage] = useState('');

  const htmlTextareaRef = useRef(null);
  const cssTextareaRef = useRef(null);
  const jsTextareaRef = useRef(null);

  const iframeRef = useRef(null);
  const errorOverlayRef = useRef(null);

  const splitVerticalRef = useRef(null);
  const editorsRowRef = useRef(null);
  const previewPaneRef = useRef(null);
  const hDragRef = useRef(null);
  const vDrag1Ref = useRef(null);
  const vDrag2Ref = useRef(null);

  const paneHtmlRef = useRef(null);
  const paneCssRef = useRef(null);
  const paneJsRef = useRef(null);

  const editorsRef = useRef({ html: null, css: null, js: null });
  const activeEditorRef = useRef(null);
  const previewTimerRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const getCMTheme = useCallback(() => (isDark ? 'dracula' : 'eclipse'), [isDark]);

  const clearError = useCallback(() => {
    if (!errorOverlayRef.current) return;
    errorOverlayRef.current.classList.remove('visible');
  }, []);

  const showError = useCallback((msg) => {
    if (!errorOverlayRef.current) return;
    errorOverlayRef.current.textContent = `⚠ ${msg}`;
    errorOverlayRef.current.classList.add('visible');
  }, []);

  const flashToast = useCallback((msg) => {
    setToastMessage(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2200);
  }, []);

  const loadFromStorage = useCallback(() => {
    try {
      const raw = localStorage.getItem('codeforge-save');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  }, []);

  const updateCursorStatus = useCallback(() => {
    const active = activeEditorRef.current;
    if (!active) return;
    const cursor = active.getCursor();
    setStatus((prev) => ({ ...prev, line: cursor.line + 1, col: cursor.ch + 1 }));
  }, []);

  const updateStatusBar = useCallback(() => {
    const ed = editorsRef.current;
    if (!ed.html || !ed.css || !ed.js) return;
    setStatus((prev) => ({
      ...prev,
      htmlChars: ed.html.getValue().length,
      cssChars: ed.css.getValue().length,
      jsChars: ed.js.getValue().length
    }));
  }, []);

  const saveToStorage = useCallback(
    (showToast) => {
      const ed = editorsRef.current;
      if (!ed.html || !ed.css || !ed.js) return;
      const data = {
        html: ed.html.getValue(),
        css: ed.css.getValue(),
        js: ed.js.getValue(),
        ts: Date.now()
      };
      localStorage.setItem('codeforge-save', JSON.stringify(data));
      if (showToast) flashToast('✓ Saved!');
    },
    [flashToast]
  );

  const autoSave = useCallback(() => {
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => saveToStorage(false), 2000);
  }, [saveToStorage]);

  const buildPreviewDoc = useCallback(() => {
    const ed = editorsRef.current;
    const html = ed.html.getValue();
    const css = ed.css.getValue();
    const js = ed.js.getValue();

    if (html.includes('<html') || html.includes('<!DOCTYPE')) {
      let doc = html;
      if (doc.includes('</head>')) {
        doc = doc.replace('</head>', `<style>${css}</style>\n</head>`);
      } else {
        doc = `<style>${css}</style>\n${doc}`;
      }
      if (doc.includes('</body>')) {
        doc = doc.replace('</body>', `<script>\n${js}\n<\/script>\n</body>`);
      } else {
        doc = `${doc}\n<script>\n${js}\n<\/script>`;
      }
      return doc;
    }

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>${css}</style>
</head>
<body>
${html}
<script>
(function() {
  var _origErr = window.onerror;
  window.onerror = function(msg, src, line, col, err) {
    window.parent.postMessage({type:'cferror', msg: msg + ' (line ' + line + ')'}, '*');
    if (_origErr) _origErr.apply(this, arguments);
    return false;
  };
  try {
    ${js}
  } catch(e) {
    window.parent.postMessage({type:'cferror', msg: e.toString()}, '*');
  }
})();
<\/script>
</body>
</html>`;
  }, []);

  const runCode = useCallback(() => {
    clearError();
    const frame = iframeRef.current;
    if (!frame) return;
    try {
      const doc = buildPreviewDoc();
      frame.srcdoc = doc;
    } catch (e) {
      showError(e.message);
    }
  }, [buildPreviewDoc, clearError, showError]);

  const refreshPreview = useCallback(() => {
    runCode();
  }, [runCode]);

  const schedulePreview = useCallback(() => {
    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(runCode, 800);
    updateStatusBar();
    autoSave();
  }, [runCode, updateStatusBar, autoSave]);

  const clearPane = useCallback(
    (type) => {
      if (window.confirm(`Clear all ${type.toUpperCase()} code?`)) {
        editorsRef.current[type].setValue('');
        schedulePreview();
      }
    },
    [schedulePreview]
  );

  const clearAll = useCallback(() => {
    if (window.confirm('Clear all editors? This cannot be undone.')) {
      editorsRef.current.html.setValue('');
      editorsRef.current.css.setValue('');
      editorsRef.current.js.setValue('');
      schedulePreview();
    }
  }, [schedulePreview]);

  const share = useCallback(() => {
    const data = {
      h: editorsRef.current.html.getValue(),
      c: editorsRef.current.css.getValue(),
      j: editorsRef.current.js.getValue()
    };
    try {
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
      const url = `${window.location.href.split('#')[0]}#code=${encoded}`;
      navigator.clipboard
        .writeText(url)
        .then(() => flashToast('🔗 Link copied!'))
        .catch(() => {
          window.prompt('Copy this link:', url);
        });
    } catch (e) {
      window.alert(`Could not encode: ${e.message}`);
    }
  }, [flashToast]);

  const loadFromHash = useCallback(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes('#code=')) return false;
    try {
      const encoded = hash.replace('#code=', '');
      const data = JSON.parse(decodeURIComponent(escape(atob(encoded))));
      if (data.h !== undefined) editorsRef.current.html.setValue(data.h);
      if (data.c !== undefined) editorsRef.current.css.setValue(data.c);
      if (data.j !== undefined) editorsRef.current.js.setValue(data.j);
      return true;
    } catch (e) {
      return false;
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const theme = getCMTheme();
    const ed = editorsRef.current;
    if (ed.html) ed.html.setOption('theme', theme);
    if (ed.css) ed.css.setOption('theme', theme);
    if (ed.js) ed.js.setOption('theme', theme);
    localStorage.setItem('cf-theme', isDark ? 'dark' : 'light');
  }, [isDark, getCMTheme]);

  useEffect(() => {
    const saved = loadFromStorage();

    const cmOptions = {
      theme: getCMTheme(),
      lineNumbers: true,
      autoCloseBrackets: true,
      matchBrackets: true,
      autoCloseTags: true,
      styleActiveLine: true,
      lineWrapping: false,
      tabSize: 2,
      indentWithTabs: false,
      extraKeys: {
        'Ctrl-Enter': () => runCode(),
        'Cmd-Enter': () => runCode(),
        'Ctrl-/': 'toggleComment',
        'Cmd-/': 'toggleComment',
        Tab: (cm) => {
          if (cm.somethingSelected()) cm.indentSelection('add');
          else cm.replaceSelection('  ');
        }
      }
    };

    const htmlEditor = CodeMirror.fromTextArea(htmlTextareaRef.current, {
      ...cmOptions,
      mode: 'htmlmixed',
      value: saved.html || DEFAULT_HTML
    });
    const cssEditor = CodeMirror.fromTextArea(cssTextareaRef.current, {
      ...cmOptions,
      mode: 'css',
      value: saved.css || DEFAULT_CSS
    });
    const jsEditor = CodeMirror.fromTextArea(jsTextareaRef.current, {
      ...cmOptions,
      mode: 'javascript',
      value: saved.js || DEFAULT_JS
    });

    htmlEditor.setValue(saved.html || DEFAULT_HTML);
    cssEditor.setValue(saved.css || DEFAULT_CSS);
    jsEditor.setValue(saved.js || DEFAULT_JS);

    editorsRef.current = { html: htmlEditor, css: cssEditor, js: jsEditor };
    activeEditorRef.current = htmlEditor;

    [htmlEditor, cssEditor, jsEditor].forEach((ed) => {
      ed.on('change', schedulePreview);
      ed.on('cursorActivity', updateCursorStatus);
      ed.on('focus', () => {
        activeEditorRef.current = ed;
      });
    });

    const fromHash = loadFromHash();
    if (!fromHash) {
    }
    runCode();
    updateStatusBar();

    setTimeout(() => {
      [htmlEditor, cssEditor, jsEditor].forEach((ed) => ed.refresh());
    }, 100);

    return () => {
      clearTimeout(previewTimerRef.current);
      clearTimeout(autoSaveTimerRef.current);
      clearTimeout(toastTimerRef.current);

      [htmlEditor, cssEditor, jsEditor].forEach((ed) => {
        ed.toTextArea();
      });
    };
  }, [getCMTheme, loadFromHash, loadFromStorage, runCode, schedulePreview, updateCursorStatus, updateStatusBar]);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.data && e.data.type === 'cferror') showError(e.data.msg);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [showError]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveToStorage(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runCode();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [runCode, saveToStorage]);

  useEffect(() => {
    const hDrag = hDragRef.current;
    const editorsRow = editorsRowRef.current;
    const previewPane = previewPaneRef.current;
    const workspace = splitVerticalRef.current;
    if (!hDrag || !editorsRow || !previewPane || !workspace) return;

    let dragging = false;
    let startY = 0;
    let startEditH = 0;
    let totalH = 0;

    const refreshAll = () => {
      Object.values(editorsRef.current).forEach((ed) => ed && ed.refresh());
    };

    const onMouseDown = (e) => {
      e.preventDefault();
      dragging = true;
      startY = e.clientY;
      startEditH = editorsRow.getBoundingClientRect().height;
      totalH = workspace.getBoundingClientRect().height - hDrag.offsetHeight;
      hDrag.classList.add('dragging');
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'ns-resize';
    };

    const onMouseMove = (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      const newEditH = Math.max(80, Math.min(totalH - 80, startEditH + dy));
      const pct = ((newEditH / totalH) * 100).toFixed(1);
      editorsRow.style.height = `${pct}%`;
      editorsRow.style.flex = 'none';
      previewPane.style.flex = '1';
      refreshAll();
    };

    const onMouseUp = () => {
      if (!dragging) return;
      dragging = false;
      hDrag.classList.remove('dragging');
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      refreshAll();
    };

    const onTouchStart = (e) => {
      dragging = true;
      startY = e.touches[0].clientY;
      startEditH = editorsRow.getBoundingClientRect().height;
      totalH = workspace.getBoundingClientRect().height - hDrag.offsetHeight;
    };

    const onTouchMove = (e) => {
      if (!dragging) return;
      const dy = e.touches[0].clientY - startY;
      const newEditH = Math.max(80, Math.min(totalH - 80, startEditH + dy));
      const pct = ((newEditH / totalH) * 100).toFixed(1);
      editorsRow.style.height = `${pct}%`;
      refreshAll();
    };

    const onTouchEnd = () => {
      dragging = false;
      refreshAll();
    };

    hDrag.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    hDrag.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd);

    return () => {
      hDrag.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      hDrag.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    const row = editorsRowRef.current;
    const paneHtml = paneHtmlRef.current;
    const paneCss = paneCssRef.current;
    const paneJs = paneJsRef.current;
    const drag1 = vDrag1Ref.current;
    const drag2 = vDrag2Ref.current;
    if (!row || !paneHtml || !paneCss || !paneJs || !drag1 || !drag2) return;

    const makeVDrag = (dragEl, leftEl) => {
      let dragging = false;
      let startX = 0;
      let startW = 0;

      const refreshAll = () => {
        Object.values(editorsRef.current).forEach((ed) => ed && ed.refresh());
      };

      const onMouseDown = (e) => {
        e.preventDefault();
        dragging = true;
        startX = e.clientX;
        startW = leftEl.getBoundingClientRect().width;
        dragEl.classList.add('dragging');
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'ew-resize';
      };

      const onMouseMove = (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const totalW = row.getBoundingClientRect().width;
        const vDrags = row.querySelectorAll('.v-drag');
        const dragW = vDrags[0].offsetWidth * vDrags.length;
        const avail = totalW - dragW;
        const minW = 100;
        const newW = Math.max(minW, Math.min(avail - minW * 2, startW + dx));
        leftEl.style.flex = 'none';
        leftEl.style.width = `${newW}px`;
        refreshAll();
      };

      const onMouseUp = () => {
        if (!dragging) return;
        dragging = false;
        dragEl.classList.remove('dragging');
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        refreshAll();
      };

      dragEl.addEventListener('mousedown', onMouseDown);
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);

      return () => {
        dragEl.removeEventListener('mousedown', onMouseDown);
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };
    };

    const cleanup1 = makeVDrag(drag1, paneHtml);
    const cleanup2 = makeVDrag(drag2, paneCss);

    return () => {
      cleanup1();
      cleanup2();
    };
  }, []);

  return (
    <>
      <Header
        onSave={() => saveToStorage(true)}
        onShare={share}
        onClearAll={clearAll}
        onToggleTheme={() => setIsDark((v) => !v)}
        onRun={runCode}
        isDark={isDark}
      />

      <ResizableLayout
        splitVerticalRef={splitVerticalRef}
        editorsRowRef={editorsRowRef}
        hDragRef={hDragRef}
        vDrag1Ref={vDrag1Ref}
        vDrag2Ref={vDrag2Ref}
        editorPanes={{
          html: <EditorPane type="html" textareaRef={htmlTextareaRef} onClearPane={clearPane} paneRef={paneHtmlRef} />,
          css: <EditorPane type="css" textareaRef={cssTextareaRef} onClearPane={clearPane} paneRef={paneCssRef} />,
          js: <EditorPane type="js" textareaRef={jsTextareaRef} onClearPane={clearPane} paneRef={paneJsRef} />
        }}
        previewPane={
          <PreviewPane
            iframeRef={iframeRef}
            errorOverlayRef={errorOverlayRef}
            onRefresh={refreshPreview}
            previewPaneRef={previewPaneRef}
          />
        }
      />

      <StatusBar
        line={status.line}
        col={status.col}
        htmlChars={status.htmlChars}
        cssChars={status.cssChars}
        jsChars={status.jsChars}
      />

      <div className={`save-toast ${toastMessage ? 'show' : ''}`}>{toastMessage}</div>
    </>
  );
}

export default App;
