// ─── State ───
const dnd = dragAndDrop();
let originalPieces = { html: [], css: [], js: [] }; // for scoring

// ─── Demo Puzzles ───
const DEMOS = {
  simple: {
    html: `<button class="fancy-btn">Click Me</button>`,
    css: `.fancy-btn {
  padding: 12px 24px;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s;
}
.fancy-btn:hover {
  transform: scale(1.1);
}`,
    js: ``
  },
  medium: {
    html: `<div id="counter-app">
  <h2>Counter: <span id="count">0</span></h2>
  <button onclick="increment()">+</button>
  <button onclick="decrement()">−</button>
</div>`,
    css: `#counter-app {
  text-align: center;
  font-family: sans-serif;
  margin-top: 20px;
}
#counter-app button {
  font-size: 24px;
  padding: 8px 20px;
  margin: 0 5px;
  cursor: pointer;
}`,
    js: `let count = 0;
function increment() {
  count++;
  document.getElementById('count').textContent = count;
}
function decrement() {
  count--;
  document.getElementById('count').textContent = count;
}`
  },
  hard: {
    html: `<div class="card">
  <div class="card-img"></div>
  <div class="card-body">
    <h3 class="card-title">Awesome Card</h3>
    <p class="card-text">This is a neat little component.</p>
    <button class="card-btn" onclick="like(this)">♡ Like</button>
  </div>
</div>`,
    css: `.card {
  width: 280px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
  font-family: sans-serif;
  margin: 20px auto;
}
.card-img {
  height: 140px;
  background: linear-gradient(135deg, #f093fb, #f5576c);
}
.card-body {
  padding: 16px;
}
.card-title {
  margin: 0 0 8px;
}
.card-text {
  color: #666;
  font-size: 14px;
}
.card-btn {
  margin-top: 12px;
  padding: 8px 16px;
  border: 2px solid #f5576c;
  background: white;
  color: #f5576c;
  border-radius: 20px;
  cursor: pointer;
  font-size: 14px;
}
.card-btn.liked {
  background: #f5576c;
  color: white;
}`,
    js: `function like(btn) {
  btn.classList.toggle('liked');
  btn.textContent = btn.classList.contains('liked') ? '♥ Liked' : '♡ Like';
}`
  }
};

// ─── Bootstrap ───
document.addEventListener('DOMContentLoaded', () => {
  // Mode tabs
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.mode-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`mode-${tab.dataset.mode}`).classList.add('active');
    });
  });

  // CodePen load
  document.getElementById('load-pen-button').addEventListener('click', loadFromCodePen);

  // Paste mode
  document.getElementById('paste-make-puzzle').addEventListener('click', loadFromPaste);

  // Demo buttons
  document.querySelectorAll('.demo-btn').forEach(btn => {
    btn.addEventListener('click', () => loadDemo(btn.dataset.demo));
  });

  // FLIP button
  document.getElementById('piece-answer-swapper').addEventListener('click', () => {
    const cover = document.getElementById('box-cover');
    cover.style.display = cover.style.display === 'block' ? 'none' : 'block';
  });

  // Drop zones (drag + tap)
  document.querySelectorAll('.dropZone').forEach(zone => {
    zone.ondrop = dnd.dropOnZone;
    zone.ondragover = dnd.dragOver;
    zone.addEventListener('click', (e) => handleZoneTap(zone, e));
  });

  // Accordion: tap editor label to expand/collapse on mobile
  document.querySelectorAll('.editor-col label').forEach(label => {
    label.addEventListener('click', (e) => {
      e.stopPropagation();
      const col = label.parentElement;
      const wasOpen = col.classList.contains('open');
      // Close all
      document.querySelectorAll('.editor-col').forEach(c => c.classList.remove('open'));
      // Toggle
      if (!wasOpen) col.classList.add('open');
    });
  });

  // Mobile view tabs (Build / Preview)
  document.querySelectorAll('.view-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.view-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.body.classList.remove('view-build', 'view-preview');
      document.body.classList.add(`view-${tab.dataset.view}`);
      // Refresh preview when switching to it
      if (tab.dataset.view === 'preview') {
        updateResultsFrame();
        // Also update mobile preview frame
        const getVal = id => Array.from(
          document.getElementById(id).querySelectorAll('.puzzle-piece')
        ).map(p => p.dataset.pieceText).join('\n');
        writeFrame(document.getElementById('mobile-preview-frame'), getVal('html-editor'), getVal('css-editor'), getVal('js-editor'));
      }
    });
  });
  // Default to build view
  document.body.classList.add('view-build');

  // Click anywhere else to deselect
  document.addEventListener('click', () => {
    if (selectedPiece) {
      selectedPiece.classList.remove('selected');
      selectedPiece = null;
      clearZoneHighlights();
    }
  });
});

// ─── Loading Functions ───

const CORS_PROXY = 'https://api.allorigins.win/raw?url=';

async function loadFromCodePen() {
  const holder = document.getElementById('piece-holder');
  holder.innerHTML = '';
  const loading = buildDraggable('loading...', 'html');
  holder.appendChild(loading);

  const url = document.getElementById('codepen-url').value.trim() || 'https://codepen.io/andcircus/pen/aYgxOy';

  try {
    const [html, css, js] = await Promise.all([
      fetchText(`${CORS_PROXY}${encodeURIComponent(url + '.html')}`),
      fetchText(`${CORS_PROXY}${encodeURIComponent(url + '.css')}`),
      fetchText(`${CORS_PROXY}${encodeURIComponent(url + '.js')}`)
    ]);
    buildPuzzle(html, css, js);

    // Set up answer iframe
    const pieceHolderSize = holder.scrollHeight;
    const embedUrl = url.replace('/pen/', '/embed/') +
      `/?height=${Math.min(pieceHolderSize - 15, 800)}&default-tab=result`;
    document.getElementById('box-cover').src = embedUrl;
  } catch (err) {
    loading.dataset.pieceText = `Error: ${err.message}`;
    loading.firstChild.textContent = `Error: ${err.message}. Try Paste Code mode instead.`;
  }
}

function loadFromPaste() {
  const html = document.getElementById('paste-html').value;
  const css = document.getElementById('paste-css').value;
  const js = document.getElementById('paste-js').value;
  buildPuzzle(html, css, js);
  // Set answer iframe to show the result directly
  updateAnswerFrame(html, css, js);
}

function loadDemo(name) {
  const demo = DEMOS[name];
  if (!demo) return;
  buildPuzzle(demo.html, demo.css, demo.js);
  updateAnswerFrame(demo.html, demo.css, demo.js);
}

// ─── Puzzle Builder ───

function buildPuzzle(html, css, js) {
  const holder = document.getElementById('piece-holder');
  holder.innerHTML = '';

  // Clear editors
  document.querySelectorAll('.editor-input').forEach(e => e.innerHTML = '');

  // Store originals for scoring
  originalPieces.html = splitLines(html);
  originalPieces.css = splitLines(css);
  originalPieces.js = splitLines(js);

  // Build tagged pieces
  const pieces = [
    ...splitLines(html).map(line => buildDraggable(line, 'html')),
    ...splitLines(css).map(line => buildDraggable(line, 'css')),
    ...splitLines(js).map(line => buildDraggable(line, 'js'))
  ];

  shuffle(pieces).forEach(p => holder.appendChild(p));
  updateScore(); autoIndentEditors(); updateEditorCounts();
}

function splitLines(text) {
  return text.split('\n').filter(line => line.trim() !== '').map(line => line.trim());
}

// ─── Draggable Builder ───

function buildDraggable(text, type) {
  const el = document.createElement('pre');
  el.draggable = true;
  el.className = 'puzzle-piece';
  el.dataset.pieceType = type;
  el.dataset.pieceText = text;

  el.appendChild(document.createTextNode(text));

  el.addEventListener('dragstart', dnd.drag, false);
  el.addEventListener('dragover', dnd.dragOver, false);
  el.addEventListener('drop', dnd.dropOnPiece, false);
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    document.querySelectorAll('.drop-before, .drop-after').forEach(e => e.classList.remove('drop-before', 'drop-after'));
  }, false);

  // Tap to select (works on both touch and mouse)
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    tapSelect(el);
  });

  return el;
}

// ─── Tap to Select / Place ───

let selectedPiece = null;

function tapSelect(piece) {
  if (selectedPiece === piece) {
    // Deselect
    piece.classList.remove('selected');
    selectedPiece = null;
    clearZoneHighlights();
    return;
  }
  // If we already have a selected piece, and we tap another piece in an editor,
  // insert before that piece
  if (selectedPiece && piece.parentNode !== document.getElementById('piece-holder')) {
    piece.parentNode.insertBefore(selectedPiece, piece);
    selectedPiece.classList.remove('selected');
    selectedPiece = null;
    clearZoneHighlights();
    updateResultsFrame();
    updateScore(); autoIndentEditors(); updateEditorCounts();
    return;
  }
  // Select this piece
  if (selectedPiece) selectedPiece.classList.remove('selected');
  selectedPiece = piece;
  piece.classList.add('selected');
  highlightZones();
}

function highlightZones() {
  document.querySelectorAll('.dropZone').forEach(z => z.classList.add('zone-ready'));
}

function clearZoneHighlights() {
  document.querySelectorAll('.zone-ready').forEach(z => z.classList.remove('zone-ready'));
}

function handleZoneTap(zone, e) {
  if (!selectedPiece) return;
  e.stopPropagation();

  // Find insert position based on click Y
  const pieces = Array.from(zone.querySelectorAll('.puzzle-piece'));
  let inserted = false;
  for (const piece of pieces) {
    const rect = piece.getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) {
      zone.insertBefore(selectedPiece, piece);
      inserted = true;
      break;
    }
  }
  if (!inserted) zone.append(selectedPiece);

  selectedPiece.classList.remove('selected');
  selectedPiece = null;
  clearZoneHighlights();
  updateResultsFrame();
  updateScore(); autoIndentEditors(); updateEditorCounts();

  // Auto-collapse on mobile after placing
  if (window.matchMedia('(max-width: 800px)').matches) {
    setTimeout(() => {
      document.querySelectorAll('.editor-col').forEach(c => c.classList.remove('open'));
    }, 400);
  }
}

// ─── Drag & Drop ───

function dragAndDrop() {
  let dragSrcEl = null;

  function clearIndicators() {
    document.querySelectorAll('.drop-before, .drop-after').forEach(el => {
      el.classList.remove('drop-before', 'drop-after');
    });
  }

  // Find the closest piece in a zone to the cursor Y, and whether to insert before or after
  function findInsertPoint(zone, y) {
    const pieces = Array.from(zone.querySelectorAll('.puzzle-piece'));
    for (const piece of pieces) {
      const rect = piece.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (y < mid) return { ref: piece, position: 'before' };
    }
    return { ref: null, position: 'after' }; // append
  }

  return {
    drag(e) {
      dragSrcEl = this;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/html', this.innerHTML);
      this.classList.add('dragging');
    },
    dropOnPiece(e) {
      e.stopPropagation?.();
      clearIndicators();
      if (dragSrcEl && dragSrcEl !== this) {
        this.parentNode.insertBefore(dragSrcEl, this);
        dragSrcEl.classList.remove('dragging');
        updateResultsFrame();
        updateScore(); autoIndentEditors(); updateEditorCounts();
      }
    },
    dropOnZone(e) {
      e.stopPropagation?.();
      clearIndicators();
      if (!dragSrcEl || dragSrcEl === this) return;
      const { ref } = findInsertPoint(this, e.clientY);
      if (ref) {
        this.insertBefore(dragSrcEl, ref);
      } else {
        this.append(dragSrcEl);
      }
      dragSrcEl.classList.remove('dragging');
      updateResultsFrame();
      updateScore(); autoIndentEditors(); updateEditorCounts();
    },
    dragOver(e) {
      e.preventDefault?.();
      e.dataTransfer.dropEffect = 'move';
      clearIndicators();
      // Show insert indicator on zones with pieces
      const zone = e.currentTarget;
      if (zone.classList.contains('dropZone')) {
        const { ref, position } = findInsertPoint(zone, e.clientY);
        if (ref) {
          ref.classList.add('drop-before');
        } else {
          // Indicate append at end — highlight last piece
          const pieces = zone.querySelectorAll('.puzzle-piece');
          if (pieces.length) pieces[pieces.length - 1].classList.add('drop-after');
        }
      }
      return false;
    }
  };
}

// ─── Auto-Indent ───

function updateEditorCounts() {
  ['html-editor', 'css-editor', 'js-editor'].forEach(id => {
    const count = document.getElementById(id).querySelectorAll('.puzzle-piece').length;
    const label = document.getElementById(id).parentElement.querySelector('label');
    if (label) label.dataset.count = count || '';
  });
}

function autoIndentEditors() {
  ['html-editor', 'css-editor', 'js-editor'].forEach(id => {
    const pieces = Array.from(document.getElementById(id).querySelectorAll('.puzzle-piece'));
    let depth = 0;
    pieces.forEach(piece => {
      const text = piece.dataset.pieceText;
      // Closing brace/tag reduces depth before rendering this line
      const closes = (text.match(/^\s*\}/) || text.match(/^\s*<\//)) ? 1 : 0;
      depth = Math.max(0, depth - closes);
      piece.style.marginLeft = (depth * 20) + 'px';
      // Opening brace increases depth for next line
      const opens = (text.match(/\{\s*$/) ? 1 : 0);
      depth += opens;
    });
  });
}

// ─── Frame Updates ───

function updateResultsFrame() {
  const getVal = id => Array.from(
    document.getElementById(id).querySelectorAll('.puzzle-piece')
  ).map(p => p.dataset.pieceText).join('\n');

  const html = getVal('html-editor');
  const css = getVal('css-editor');
  const js = getVal('js-editor');
  writeFrame(document.getElementById('editor-output'), html, css, js);
}

function updateAnswerFrame(html, css, js) {
  const cover = document.getElementById('box-cover');
  cover.removeAttribute('src');
  writeFrame(cover, html, css, js);
}

function writeFrame(iframe, html, css, js) {
  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`);
  doc.close();
}

// ─── Scoring ───

function updateScore() {
  const getLines = id => Array.from(
    document.getElementById(id).querySelectorAll('.puzzle-piece')
  ).map(p => p.dataset.pieceText);

  const htmlLines = getLines('html-editor');
  const cssLines = getLines('css-editor');
  const jsLines = getLines('js-editor');

  const totalOriginal = originalPieces.html.length + originalPieces.css.length + originalPieces.js.length;
  if (totalOriginal === 0) return;

  let correct = 0;
  const check = (placed, original) => {
    for (let i = 0; i < original.length; i++) {
      if (placed[i] === original[i]) correct++;
    }
  };
  check(htmlLines, originalPieces.html);
  check(cssLines, originalPieces.css);
  check(jsLines, originalPieces.js);

  const pct = Math.round((correct / totalOriginal) * 100);
  const display = document.getElementById('score-display');
  const bar = document.getElementById('score-bar');

  if (pct === 100) {
    display.textContent = '✓ Correct! All pieces in the right place!';
    bar.classList.add('correct');
  } else {
    display.textContent = `${pct}% correct (${correct}/${totalOriginal} lines matched)`;
    bar.classList.remove('correct');
  }
}

// ─── Utilities ───

async function fetchText(url) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.text();
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
