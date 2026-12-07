(() => {
  const CATEGORIES = [
    'All',
    'Industries & Track',
    'Locomotives, Stock & Liveries',
    'Operations & Automation',
    'UI, Map & Camera',
  ];

  const state = {
    mods: [],
    category: 'All',
    kind: 'all',
    query: '',
    sort: 'updated',
    activeMod: null,
    shotIndex: 0,
  };

  const els = {
    statCount: document.getElementById('stat-count'),
    statDll: document.getElementById('stat-dll'),
    statData: document.getElementById('stat-data'),
    catTabs: document.getElementById('category-tabs'),
    kindPills: document.querySelectorAll('.kind-pill'),
    search: document.getElementById('search-input'),
    sort: document.getElementById('sort-select'),
    summary: document.getElementById('results-summary'),
    resetBtn: document.getElementById('reset-filters'),
    emptyReset: document.getElementById('empty-reset'),
    grid: document.getElementById('mod-grid'),
    empty: document.getElementById('empty-state'),
    modal: document.getElementById('mod-modal'),
    modalClose: document.getElementById('modal-close'),
    modalImg: document.getElementById('modal-img'),
    modalCaption: document.getElementById('modal-caption'),
    galleryPrev: document.getElementById('gallery-prev'),
    galleryNext: document.getElementById('gallery-next'),
    galleryThumbs: document.getElementById('gallery-thumbs'),
    modalBadges: document.getElementById('modal-badges'),
    modalTitle: document.getElementById('modal-title'),
    modalTagline: document.getElementById('modal-tagline'),
    modalDownload: document.getElementById('modal-download'),
    modalDownloadLabel: document.getElementById('modal-download-label'),
    modalRepo: document.getElementById('modal-repo'),
    modalRelease: document.getElementById('modal-release'),
    modalCopyLink: document.getElementById('modal-copy-link'),
    modalFeatures: document.getElementById('modal-features'),
    modalReqs: document.getElementById('modal-reqs'),
    modalMeta: document.getElementById('modal-meta'),
    modalDescWrap: document.getElementById('modal-description-wrap'),
    modalDesc: document.getElementById('modal-description'),
    modalAiWrap: document.getElementById('modal-ai-wrap'),
    modalAi: document.getElementById('modal-ai'),
    modalGiscus: document.getElementById('modal-giscus'),
  };

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTabs() {
    els.catTabs.innerHTML = '';
    for (const cat of CATEGORIES) {
      const count = cat === 'All'
        ? state.mods.length
        : state.mods.filter((m) => m.category === cat).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `cat-tab${state.category === cat ? ' active' : ''}`;
      btn.setAttribute('aria-selected', String(state.category === cat));
      btn.innerHTML = `<span>${escapeHtml(cat)}</span><span class="count">${count}</span>`;
      btn.addEventListener('click', () => {
        state.category = cat;
        renderTabs();
        renderGrid();
      });
      els.catTabs.appendChild(btn);
    }
  }

  function getFilteredMods() {
    const q = state.query.trim().toLowerCase();
    const list = state.mods.filter((m) => {
      if (state.category !== 'All' && m.category !== state.category) return false;
      if (state.kind !== 'all' && m.kind !== state.kind) return false;
      if (!q) return true;
      const haystack = [
        m.title,
        m.slug,
        m.category,
        m.badge,
        m.tagline,
        (m.description || '').replace(/<[^>]+>/g, ' '),
        ...(m.features || []).map((f) => `${f.t} ${f.s}`),
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      if (state.sort === 'alpha') {
        return a.title.localeCompare(b.title);
      }
      if (state.sort === 'category') {
        const c = a.category.localeCompare(b.category);
        return c !== 0 ? c : a.title.localeCompare(b.title);
      }
      const da = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const db = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      return db !== da ? db - da : a.title.localeCompare(b.title);
    });

    return list;
  }

  function renderGrid() {
    const filtered = getFilteredMods();
    const hasFilters = state.category !== 'All' || state.kind !== 'all' || state.query.trim() !== '';
    els.resetBtn.hidden = !hasFilters;
    els.summary.textContent = filtered.length === state.mods.length
      ? `Showing all ${state.mods.length} mods`
      : `Showing ${filtered.length} of ${state.mods.length} mods`;

    els.grid.innerHTML = '';
    els.empty.hidden = filtered.length > 0;

    for (const mod of filtered) {
      const shot = mod.shots[0];
      const sizeStr = formatBytes(mod.zipSize);
      const dateStr = formatDate(mod.publishedAt);
      const kindLabel = mod.kind === 'data' ? 'Data Mod' : 'DLL Mod';
      const kindClass = mod.kind === 'data' ? 'tag-data' : 'tag-dll';

      const card = document.createElement('article');
      card.className = 'mod-card';
      card.style.setProperty('--card-accent', mod.accent || '#f07d1a');

      const topHighlights = (mod.features || []).slice(0, 3).map(
        (f) => `<li><b>${escapeHtml(f.t)}</b> — ${escapeHtml(f.s)}</li>`
      ).join('');

      card.innerHTML = `
        <div class="card-media" data-open="${escapeHtml(mod.slug)}">
          <img src="${escapeHtml(shot.src)}" alt="${escapeHtml(mod.title)} screenshot" loading="lazy" style="object-position:${escapeHtml(shot.pos || 'center')}">
          <div class="card-media-badges">
            <span class="tag tag-cat">${escapeHtml(mod.category)}</span>
            <span class="tag ${kindClass}">${kindLabel}</span>
          </div>
        </div>
        <div class="card-body">
          <div class="card-header-row">
            <h2 class="card-title" data-open="${escapeHtml(mod.slug)}">${escapeHtml(mod.title)}</h2>
            <span class="card-version">${escapeHtml(mod.version || '')}</span>
          </div>
          <p class="card-tagline">${escapeHtml(mod.tagline)}</p>
          <ul class="card-highlights">${topHighlights}</ul>
          <div class="card-foot">
            <div class="card-meta-line">
              <span>Updated ${escapeHtml(dateStr)}</span>
              <span>${escapeHtml(sizeStr || 'MIT Licensed')}</span>
            </div>
            <div class="card-actions">
              <a class="btn btn-sm btn-download" href="${escapeHtml(mod.zipUrl)}" target="_blank" rel="noopener">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"></path>
                </svg>
                <span>Download</span>
              </a>
              <button type="button" class="btn btn-sm btn-ghost" data-open="${escapeHtml(mod.slug)}">Details</button>
              <a class="btn btn-sm btn-ghost" href="${escapeHtml(mod.repo)}" target="_blank" rel="noopener">GitHub</a>
            </div>
          </div>
        </div>
      `;

      card.querySelectorAll('[data-open]').forEach((el) => {
        el.addEventListener('click', () => openModal(mod.slug));
      });

      els.grid.appendChild(card);
    }
  }

  function renderModalShot() {
    const mod = state.activeMod;
    if (!mod) return;
    const shots = mod.shots || [];
    const current = shots[state.shotIndex] || shots[0];
    if (!current) return;

    els.modalImg.src = current.src;
    els.modalImg.alt = `${mod.title} — ${current.caption || 'screenshot'}`;
    els.modalCaption.textContent = current.caption || '';

    const multi = shots.length > 1;
    els.galleryPrev.hidden = !multi;
    els.galleryNext.hidden = !multi;
    els.galleryThumbs.innerHTML = '';

    if (multi) {
      shots.forEach((s, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `gallery-thumb${idx === state.shotIndex ? ' active' : ''}`;
        b.setAttribute('aria-label', `Screenshot ${idx + 1}`);
        b.innerHTML = `<img src="${escapeHtml(s.src)}" alt="">`;
        b.addEventListener('click', () => {
          state.shotIndex = idx;
          renderModalShot();
        });
        els.galleryThumbs.appendChild(b);
      });
    }
  }

  function formatAiDisclosure(text) {
    const lines = String(text || '').trim().split(/\r?\n/);
    const out = [];
    let list = [];
    const flushList = () => {
      if (list.length) {
        out.push(`<ul>${list.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`);
        list = [];
      }
    };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        continue;
      }
      if (line.startsWith('- ')) {
        list.push(line.slice(2).trim());
      } else {
        flushList();
        out.push(`<p>${escapeHtml(line)}</p>`);
      }
    }
    flushList();
    return out.join('');
  }

  function mountGiscus(mod) {
    if (!els.modalGiscus) return;
    els.modalGiscus.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', 'jamesplotts/railroader-mods');
    script.setAttribute('data-repo-id', 'R_kgDOWKMC4w');
    script.setAttribute('data-category', 'General');
    script.setAttribute('data-category-id', 'DIC_kwDOWKMC484DM48T');
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', mod.title);
    script.setAttribute('data-strict', '1');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', 'noborder_dark');
    script.setAttribute('data-lang', 'en');
    els.modalGiscus.appendChild(script);
  }

  function openModal(slug, updateHash = true) {
    const mod = state.mods.find((m) => m.slug === slug);
    if (!mod) return;
    state.activeMod = mod;
    state.shotIndex = 0;

    renderModalShot();

    const kindLabel = mod.kind === 'data' ? 'Data Mod (No DLL)' : 'DLL Mod';
    const kindClass = mod.kind === 'data' ? 'tag-data' : 'tag-dll';
    els.modalBadges.innerHTML = `
      <span class="tag tag-cat">${escapeHtml(mod.category)}</span>
      <span class="tag ${kindClass}">${kindLabel}</span>
      <span class="tag tag-ver">${escapeHtml(mod.version || '')}</span>
    `;

    els.modalTitle.textContent = mod.title;
    els.modalTagline.textContent = mod.tagline;

    const sizeStr = formatBytes(mod.zipSize);
    els.modalDownload.href = mod.zipUrl;
    els.modalDownloadLabel.textContent = sizeStr
      ? `Download ${mod.version} (${sizeStr})`
      : `Download ${mod.version}`;
    els.modalRepo.href = mod.repo;
    els.modalRelease.href = mod.releaseUrl || `${mod.repo}/releases`;

    els.modalFeatures.innerHTML = (mod.features || []).map(
      (f) => `<li><b>${escapeHtml(f.t)}</b><span>${escapeHtml(f.s)}</span></li>`
    ).join('');

    els.modalReqs.innerHTML = (mod.requirements || []).map(
      (r) => `<li>${escapeHtml(r)}</li>`
    ).join('');

    els.modalMeta.innerHTML = `
      <dt>Release</dt><dd>${escapeHtml(mod.version || '—')}</dd>
      <dt>Updated</dt><dd>${escapeHtml(formatDate(mod.publishedAt) || '—')}</dd>
      <dt>File</dt><dd>${escapeHtml(mod.zipName || '—')}</dd>
      <dt>License</dt><dd>MIT Open Source</dd>
    `;

    if (mod.description) {
      els.modalDesc.innerHTML = mod.description;
      els.modalDescWrap.hidden = false;
    } else {
      els.modalDesc.innerHTML = '';
      els.modalDescWrap.hidden = true;
    }

    if (mod.aiDisclosure) {
      els.modalAi.innerHTML = formatAiDisclosure(mod.aiDisclosure);
      els.modalAiWrap.hidden = false;
    } else {
      els.modalAi.innerHTML = '';
      els.modalAiWrap.hidden = true;
    }

    mountGiscus(mod);

    els.modal.hidden = false;
    const dialog = els.modal.querySelector('.modal-dialog');
    if (dialog) dialog.scrollTop = 0;
    document.body.style.overflow = 'hidden';

    if (updateHash) {
      history.replaceState(null, '', `#mod=${encodeURIComponent(mod.slug)}`);
    }
  }

  function closeModal() {
    if (els.modal.hidden) return;
    els.modal.hidden = true;
    document.body.style.overflow = '';
    if (els.modalGiscus) els.modalGiscus.innerHTML = '';
    state.activeMod = null;
    if (location.hash.startsWith('#mod=')) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function resetAllFilters() {
    state.category = 'All';
    state.kind = 'all';
    state.query = '';
    els.search.value = '';
    els.kindPills.forEach((p) => p.classList.toggle('active', p.dataset.kind === 'all'));
    renderTabs();
    renderGrid();
  }

  // Event wiring
  els.kindPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.kind = pill.dataset.kind;
      els.kindPills.forEach((p) => p.classList.toggle('active', p === pill));
      renderGrid();
    });
  });

  els.search.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderGrid();
  });

  els.sort.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderGrid();
  });

  els.resetBtn.addEventListener('click', resetAllFilters);
  els.emptyReset.addEventListener('click', resetAllFilters);

  els.modalClose.addEventListener('click', closeModal);
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeModal();
  });

  els.galleryPrev.addEventListener('click', () => {
    if (!state.activeMod) return;
    const len = state.activeMod.shots.length;
    state.shotIndex = (state.shotIndex - 1 + len) % len;
    renderModalShot();
  });

  els.galleryNext.addEventListener('click', () => {
    if (!state.activeMod) return;
    const len = state.activeMod.shots.length;
    state.shotIndex = (state.shotIndex + 1) % len;
    renderModalShot();
  });

  els.modalCopyLink.addEventListener('click', async () => {
    if (!state.activeMod) return;
    const url = `${location.origin}${location.pathname}#mod=${encodeURIComponent(state.activeMod.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      els.modalCopyLink.textContent = 'Copied!';
      setTimeout(() => { els.modalCopyLink.textContent = 'Copy Link'; }, 1600);
    } catch {
      prompt('Copy direct mod link:', url);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.modal.hidden) {
      closeModal();
      return;
    }
    if (!els.modal.hidden && state.activeMod && state.activeMod.shots.length > 1) {
      if (e.key === 'ArrowLeft') {
        const len = state.activeMod.shots.length;
        state.shotIndex = (state.shotIndex - 1 + len) % len;
        renderModalShot();
      } else if (e.key === 'ArrowRight') {
        const len = state.activeMod.shots.length;
        state.shotIndex = (state.shotIndex + 1) % len;
        renderModalShot();
      }
      return;
    }
    if (e.key === '/' && document.activeElement !== els.search && els.modal.hidden) {
      e.preventDefault();
      els.search.focus();
    }
  });

  window.addEventListener('hashchange', () => {
    const m = location.hash.match(/^#mod=(.+)$/);
    if (m) {
      openModal(decodeURIComponent(m[1]), false);
    } else if (!els.modal.hidden) {
      closeModal();
    }
  });

  async function init() {
    try {
      const res = await fetch('mods.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.mods = await res.json();

      const dllCount = state.mods.filter((m) => m.kind === 'dll').length;
      const dataCount = state.mods.filter((m) => m.kind === 'data').length;
      els.statCount.textContent = `${state.mods.length} MODS`;
      els.statDll.textContent = String(dllCount);
      els.statData.textContent = String(dataCount);

      renderTabs();
      renderGrid();

      const hashMatch = location.hash.match(/^#mod=(.+)$/);
      if (hashMatch) {
        openModal(decodeURIComponent(hashMatch[1]), false);
      }
    } catch (err) {
      els.summary.textContent = 'Failed to load mods catalog.';
      console.error(err);
    }
  }

  init();
})();
