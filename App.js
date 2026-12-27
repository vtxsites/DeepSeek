/* ============================================================
   NOTAS — App estilo Apple/Notion
   ============================================================ */

const STORAGE_KEY = 'notas-app-v1';

const BLOCK_TYPES = [
  { id: 'paragraph', label: 'Texto',        icon: 'Aa' },
  { id: 'h1',        label: 'Título',       icon: 'H1' },
  { id: 'h2',        label: 'Subtítulo',    icon: 'H2' },
  { id: 'h3',        label: 'Cabeçalho',    icon: 'H3' },
  { id: 'checkbox',  label: 'Tarefa',       icon: '☑' },
  { id: 'bullet',    label: 'Lista',        icon: '•' },
  { id: 'quote',     label: 'Citação',      icon: '❝' },
];

const EMOJIS = ['📝','📄','📔','📓','📒','📕','📗','📘','📙','🎯','💡','⭐','🔥','✅','🚀','💼','🎨','❤️','🌟','🎉','📊','📈','🗓️','🔖'];

const state = {
  pages: [],
  currentPageId: null,
  view: 'home',
  editingBlockId: null,
};

/* ============ Storage ============ */

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      state.pages = data.pages || [];
    }
  } catch (e) { console.error(e); }

  if (state.pages.length === 0) {
    state.pages.push(createWelcomePage());
    saveData();
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ pages: state.pages }));
  } catch (e) { console.error(e); }
}

function uid() {
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function createBlock(type = 'paragraph', content = '') {
  return { id: uid(), type, content, checked: false };
}

function createPage(title = '') {
  return {
    id: uid(),
    title,
    icon: '📝',
    blocks: [createBlock()],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function createWelcomePage() {
  const page = createPage('Bem-vindo ao Notas');
  page.blocks = [
    createBlock('paragraph', 'Este é seu espaço de notas. Estilo Notion, design Apple.'),
    createBlock('h2', 'Como usar'),
    createBlock('bullet', 'Toque em + para adicionar novos blocos'),
    createBlock('bullet', 'Toque no ícone ⋮⋮ para mudar o tipo do bloco'),
    createBlock('bullet', 'Tudo é salvo automaticamente'),
    createBlock('h2', 'Recursos'),
    createBlock('checkbox', 'Criar múltiplas páginas'),
    createBlock('checkbox', 'Editor com blocos'),
    createBlock('checkbox', 'Modo escuro automático'),
    createBlock('checkbox', 'Funciona offline (PWA)'),
  ];
  return page;
}

function getCurrentPage() {
  return state.pages.find(p => p.id === state.currentPageId);
}

/* ============ Utils ============ */

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(ts) {
  const diff = Date.now() - ts;
  const min = 60 * 1000, hour = 60 * min, day = 24 * hour;
  if (diff < min) return 'Agora';
  if (diff < hour) return Math.floor(diff / min) + ' min';
  if (diff < day) return Math.floor(diff / hour) + 'h';
  if (diff < 7 * day) return Math.floor(diff / day) + 'd';
  const d = new Date(ts);
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

/* ============ Rendering ============ */

function render() {
  const app = document.getElementById('app');
  if (state.view === 'home') {
    app.innerHTML = renderHome();
    attachHomeListeners();
  } else {
    app.innerHTML = renderEditor();
    renderBlocks();
    attachEditorListeners();
  }
}

function renderHome() {
  const pages = [...state.pages].sort((a, b) => b.updatedAt - a.updatedAt);
  return `
    <div class="view view-home">
      <header class="home-header">
        <h1 class="home-title">Notas</h1>
        <button class="icon-btn primary" id="newPageBtn" aria-label="Nova página">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </header>
      <div class="search-wrap">
        <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input class="search-input" id="searchInput" type="text" placeholder="Buscar páginas" autocomplete="off">
      </div>
      <div class="pages-list" id="pagesList">
        ${pages.length === 0 ? renderEmpty('📝', 'Nenhuma página', 'Toque em + para criar sua primeira nota') : pages.map(renderPageCard).join('')}
      </div>
    </div>
  `;
}

function renderEmpty(icon, title, subtitle) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      <h2>${title}</h2>
      <p>${subtitle}</p>
    </div>
  `;
}

function renderPageCard(page) {
  const preview = page.blocks
    .filter(b => b.content && b.content.trim())
    .slice(0, 2)
    .map(b => b.content.trim())
    .join(' · ') || 'Página vazia';
  return `
    <button class="page-card" data-page-id="${page.id}">
      <div class="page-card-icon">${page.icon || '📄'}</div>
      <div class="page-card-body">
        <div class="page-card-title">${escapeHtml(page.title || 'Sem título')}</div>
        <div class="page-card-preview">${escapeHtml(preview)}</div>
      </div>
      <div class="page-card-date">${formatDate(page.updatedAt)}</div>
    </button>
  `;
}

function renderEditor() {
  const page = getCurrentPage();
  if (!page) return '';
  return `
    <div class="view view-editor">
      <header class="editor-header">
        <button class="icon-btn" id="backBtn" aria-label="Voltar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="editor-header-actions">
          <button class="icon-btn" id="pageMenuBtn" aria-label="Menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg>
          </button>
        </div>
      </header>
      <div class="editor-scroll" id="editorScroll">
        <div class="editor-content">
          <div class="page-icon-large" id="pageIconLarge">${page.icon || '📝'}</div>
          <input class="page-title-input" id="pageTitleInput" type="text" placeholder="Sem título" value="${escapeHtml(page.title)}" autocomplete="off">
          <div class="blocks-container" id="blocksContainer"></div>
          <button class="add-block-btn" id="addBlockBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Adicionar bloco
          </button>
          <div style="height: 40px"></div>
        </div>
      </div>
    </div>
  `;
}

function renderBlocks() {
  const page = getCurrentPage();
  const container = document.getElementById('blocksContainer');
  if (!page || !container) return;
  container.innerHTML = page.blocks.map(renderBlock).join('');
  attachBlockListeners();
}

function renderBlock(block) {
  const content = escapeHtml(block.content);
  const idAttr = `data-block-id="${block.id}"`;
  let body = '';

  switch (block.type) {
    case 'h1':
      body = `<div class="block-text" contenteditable="true" data-placeholder="Título" ${idAttr}>${content}</div>`;
      break;
    case 'h2':
      body = `<div class="block-text" contenteditable="true" data-placeholder="Subtítulo" ${idAttr}>${content}</div>`;
      break;
    case 'h3':
      body = `<div class="block-text" contenteditable="true" data-placeholder="Cabeçalho" ${idAttr}>${content}</div>`;
      break;
    case 'checkbox':
      body = `
        <button class="checkbox ${block.checked ? 'checked' : ''}" data-action="toggle-check" ${idAttr}></button>
        <div class="block-text ${block.checked ? 'checked' : ''}" contenteditable="true" data-placeholder="Tarefa" ${idAttr}>${content}</div>
      `;
      break;
    case 'bullet':
      body = `
        <span class="bullet-dot">•</span>
        <div class="block-text" contenteditable="true" data-placeholder="Item" ${idAttr}>${content}</div>
      `;
      break;
    case 'quote':
      body = `<div class="block-text" contenteditable="true" data-placeholder="Citação" ${idAttr}>${content}</div>`;
      break;
    default:
      body = `<div class="block-text" contenteditable="true" data-placeholder="Digite algo..." ${idAttr}>${content}</div>`;
  }

  return `
    <div class="block block-${block.type}" ${idAttr}>
      ${body}
      <button class="block-handle" data-action="block-handle" ${idAttr} aria-label="Opções">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="9" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/>
          <circle cx="15" cy="6" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="15" cy="18" r="1.2"/>
        </svg>
      </button>
    </div>
  `;
}

/* ============ Home Listeners ============ */

function attachHomeListeners() {
  document.getElementById('newPageBtn')?.addEventListener('click', () => {
    const page = createPage();
    state.pages.push(page);
    saveData();
    state.currentPageId = page.id;
    state.view = 'editor';
    render();
  });

  document.querySelectorAll('.page-card').forEach(card => {
    card.addEventListener('click', () => {
      state.currentPageId = card.dataset.pageId;
      state.view = 'editor';
      render();
    });
  });

  const search = document.getElementById('searchInput');
  search?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    const list = document.getElementById('pagesList');
    if (!q) {
      const pages = [...state.pages].sort((a, b) => b.updatedAt - a.updatedAt);
      list.innerHTML = pages.map(renderPageCard).join('');
    } else {
      const filtered = state.pages
        .filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.blocks.some(b => b.content.toLowerCase().includes(q))
        )
        .sort((a, b) => b.updatedAt - a.updatedAt);
      list.innerHTML = filtered.length
        ? filtered.map(renderPageCard).join('')
        : renderEmpty('🔍', 'Sem resultados', 'Nada encontrado');
    }
    // Re-attach card listeners
    list.querySelectorAll('.page-card').forEach(card => {
      card.addEventListener('click', () => {
        state.currentPageId = card.dataset.pageId;
        state.view = 'editor';
        render();
      });
    });
  });
}

/* ============ Editor Listeners ============ */

function attachEditorListeners() {
  document.getElementById('backBtn')?.addEventListener('click', () => {
    state.view = 'home';
    render();
  });

  document.getElementById('pageTitleInput')?.addEventListener('input', (e) => {
    const page = getCurrentPage();
    if (!page) return;
    page.title = e.target.value;
    page.updatedAt = Date.now();
    saveData();
  });

  document.getElementById('addBlockBtn')?.addEventListener('click', openAddBlockMenu);
  document.getElementById('pageMenuBtn')?.addEventListener('click', openPageMenu);
  document.getElementById('pageIconLarge')?.addEventListener('click', openEmojiPicker);
}

/* ============ Block Listeners ============ */

function attachBlockListeners() {
  const container = document.getElementById('blocksContainer');
  if (!container) return;

  container.querySelectorAll('.block-text').forEach(el => {
    el.addEventListener('input', handleBlockInput);
    el.addEventListener('keydown', handleBlockKeydown);
    el.addEventListener('paste', handleBlockPaste);
  });

  container.querySelectorAll('[data-action="toggle-check"]').forEach(el => {
    el.addEventListener('click', handleToggleCheck);
  });

  container.querySelectorAll('[data-action="block-handle"]').forEach(el => {
    el.addEventListener('click', openBlockMenu);
  });
}

function handleBlockInput(e) {
  const blockId = e.target.dataset.blockId;
  const page = getCurrentPage();
  const block = page?.blocks.find(b => b.id === blockId);
  if (!block) return;

  if (e.target.innerHTML === '<br>') e.target.innerHTML = '';
  block.content = e.target.textContent;
  page.updatedAt = Date.now();
  saveData();
}

function handleBlockPaste(e) {
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/plain');
  document.execCommand('insertText', false, text);
}

function handleBlockKeydown(e) {
  const blockId = e.target.dataset.blockId;
  const page = getCurrentPage();
  const idx = page.blocks.findIndex(b => b.id === blockId);
  if (idx === -1) return;
  const block = page.blocks[idx];

  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    const newBlock = createBlock();
    if (block.type === 'bullet' || block.type === 'checkbox') newBlock.type = block.type;
    page.blocks.splice(idx + 1, 0, newBlock);
    page.updatedAt = Date.now();
    saveData();
    renderBlocks();
    focusBlock(newBlock.id, 'start');
  } else if (e.key === 'Backspace') {
    const isEmpty = e.target.textContent.trim() === '';
    if (isEmpty && page.blocks.length > 1) {
      e.preventDefault();
      page.blocks.splice(idx, 1);
      page.updatedAt = Date.now();
      saveData();
      renderBlocks();
      const prevIdx = Math.max(0, idx - 1);
      if (page.blocks[prevIdx]) focusBlock(page.blocks[prevIdx].id, 'end');
    }
  }
}

function handleToggleCheck(e) {
  e.preventDefault();
  const blockId = e.currentTarget.dataset.blockId;
  const page = getCurrentPage();
  const block = page.blocks.find(b => b.id === blockId);
  if (!block) return;
  block.checked = !block.checked;
  page.updatedAt = Date.now();
  saveData();
  renderBlocks();
}

function focusBlock(blockId, pos = 'end') {
  setTimeout(() => {
    const el = document.querySelector(`.block-text[data-block-id="${blockId}"]`);
    if (!el) return;
    el.focus();
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(pos === 'start');
    sel.removeAllRanges();
    sel.addRange(range);
  }, 0);
}

/* ============ Menus / Sheets ============ */

function createSheet(contentHTML) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="bottom-sheet">${contentHTML}</div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) overlay.remove();
  });
  return overlay;
}

function openAddBlockMenu() {
  const html = `
    <div class="sheet-handle"></div>
    <div class="sheet-title">Novo bloco</div>
    ${BLOCK_TYPES.map(t => `
      <button class="sheet-item" data-add-type="${t.id}">
        <span class="sheet-item-icon">${t.icon}</span>
        <span class="sheet-item-label">${t.label}</span>
      </button>
    `).join('')}
  `;
  const overlay = createSheet(html);
  overlay.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-add-type]');
    if (!btn) return;
    const page = getCurrentPage();
    const newBlock = createBlock(btn.dataset.addType);
    page.blocks.push(newBlock);
    page.updatedAt = Date.now();
    saveData();
    renderBlocks();
    overlay.remove();
    focusBlock(newBlock.id, 'end');
    setTimeout(() => {
      const sc = document.getElementById('editorScroll');
      if (sc) sc.scrollTop = sc.scrollHeight;
    }, 100);
  });
}

function openBlockMenu(e) {
  e.preventDefault();
  const blockId = e.currentTarget.dataset.blockId;
  state.editingBlockId = blockId;

  const html = `
    <div class="sheet-handle"></div>
    <div class="sheet-title">Opções do bloco</div>
    ${BLOCK_TYPES.map(t => `
      <button class="sheet-item" data-change-type="${t.id}">
        <span class="sheet-item-icon">${t.icon}</span>
        <span class="sheet-item-label">${t.label}</span>
      </button>
    `).join('')}
    <button class="sheet-item danger" data-action="delete-block">
      <span class="sheet-item-icon">🗑</span>
      <span class="sheet-item-label">Excluir bloco</span>
    </button>
  `;
  const overlay = createSheet(html);

  overlay.addEventListener('click', (ev) => {
    const typeBtn = ev.target.closest('[data-change-type]');
    if (typeBtn) {
      const page = getCurrentPage();
      const block = page.blocks.find(b => b.id === blockId);
      if (block) {
        block.type = typeBtn.dataset.changeType;
        page.updatedAt = Date.now();
        saveData();
        renderBlocks();
        focusBlock(blockId, 'end');
      }
      overlay.remove();
      return;
    }
    if (ev.target.closest('[data-action="delete-block"]')) {
      const page = getCurrentPage();
      const idx = page.blocks.findIndex(b => b.id === blockId);
      if (idx !== -1 && page.blocks.length > 1) {
        page.blocks.splice(idx, 1);
        page.updatedAt = Date.now();
        saveData();
        renderBlocks();
      }
      overlay.remove();
    }
  });
}

function openPageMenu() {
  const html = `
    <div class="sheet-handle"></div>
    <div class="sheet-title">Opções da página</div>
    <button class="sheet-item" data-action="change-icon">
      <span class="sheet-item-icon">😀</span>
      <span class="sheet-item-label">Mudar ícone</span>
    </button>
    <button class="sheet-item danger" data-action="delete-page">
      <span class="sheet-item-icon">🗑</span>
      <span class="sheet-item-label">Excluir página</span>
    </button>
  `;
  const overlay = createSheet(html);

  overlay.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-action="change-icon"]')) {
      overlay.remove();
      openEmojiPicker();
      return;
    }
    if (ev.target.closest('[data-action="delete-page"]')) {
      if (confirm('Excluir esta página?')) {
        const page = getCurrentPage();
        const idx = state.pages.findIndex(p => p.id === page.id);
        if (idx !== -1) state.pages.splice(idx, 1);
        saveData();
        overlay.remove();
        state.view = 'home';
        state.currentPageId = null;
        render();
      }
    }
  });
}

function openEmojiPicker() {
  const html = `
    <div class="sheet-handle"></div>
    <div class="sheet-title">Escolha um ícone</div>
    <div class="emoji-grid">
      ${EMOJIS.map(e => `<button class="emoji-btn" data-emoji="${e}">${e}</button>`).join('')}
    </div>
  `;
  const overlay = createSheet(html);

  overlay.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-emoji]');
    if (!btn) return;
    const page = getCurrentPage();
    if (page) {
      page.icon = btn.dataset.emoji;
      page.updatedAt = Date.now();
      saveData();
      const iconEl = document.getElementById('pageIconLarge');
      if (iconEl) iconEl.textContent = page.icon;
    }
    overlay.remove();
  });
}

/* ============ Init ============ */

function init() {
  loadData();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
