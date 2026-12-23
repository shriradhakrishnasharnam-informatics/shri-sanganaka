/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  const THEME_KEY = 'shri_sanganaka_theme';
  const WALLPAPER_KEY = 'shri_sanganaka_wallpaper';
  const FONTSIZE_KEY = 'shri_sanganaka_fontsize';
  const THEMES = ['dark', 'light', 'grayscale'];
  const WALLPAPERS = ['saffron-dawn', 'deep-slate', 'minimal-grid', 'high-contrast'];
  const FONTSIZES = ['sm', 'md', 'lg', 'xl'];

  let zCounter = 20;
  let winCounter = 0;
  const windows = new Map(); // id -> winMeta
  const apps = new Map();    // appId -> definition
  const wmListeners = new Set();

  function emitWm() {
    wmListeners.forEach((fn) => {
      try { fn(Array.from(windows.values())); } catch (_) {}
    });
  }

  function isMobile() {
    return window.innerWidth < 768;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg, duration = 2800) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  function openModal({ title, bodyHtml, bodyEl, buttons = [] }) {
    const overlay = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    const closeBtn = document.getElementById('modal-close');

    titleEl.textContent = title || '';
    body.innerHTML = '';
    if (bodyEl) body.appendChild(bodyEl);
    else body.innerHTML = bodyHtml || '';
    footer.innerHTML = '';

    const close = () => { overlay.hidden = true; };
    closeBtn.onclick = close;
    overlay.onclick = (e) => { if (e.target === overlay) close(); };

    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${b.className || ''}`;
      btn.textContent = b.label;
      btn.onclick = async () => {
        if (b.onClick) {
          const keep = await b.onClick(close);
          if (keep !== true) close();
        } else {
          close();
        }
      };
      footer.appendChild(btn);
    });

    overlay.hidden = false;
    const firstInput = body.querySelector('input, select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 20);
    return close;
  }

  function promptModal(title, message, defaultValue = '') {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      const p = document.createElement('p');
      p.style.margin = '0 0 10px';
      p.textContent = message;
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'input';
      input.style.width = '100%';
      input.value = defaultValue;
      wrap.append(p, input);

      const close = openModal({
        title,
        bodyEl: wrap,
        buttons: [
          { label: ShriI18n.t('cancel'), onClick: () => resolve(null) },
          { label: ShriI18n.t('ok'), className: 'btn-primary', onClick: () => resolve(input.value.trim()) }
        ]
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = input.value.trim();
          close();
          resolve(val);
        } else if (e.key === 'Escape') {
          close();
          resolve(null);
        }
      });
    });
  }

  function confirmModal(title, message, danger = false) {
    return new Promise((resolve) => {
      openModal({
        title,
        bodyHtml: `<p style="margin:0">${escapeHtml(message)}</p>`,
        buttons: [
          { label: ShriI18n.t('cancel'), onClick: () => resolve(false) },
          { label: ShriI18n.t('confirm'), className: danger ? 'btn-danger' : 'btn-primary', onClick: () => resolve(true) }
        ]
      });
    });
  }

  // Context Menu
  function showContextMenu(x, y, items) {
    const menu = document.getElementById('context-menu');
    menu.innerHTML = '';
    items.forEach((item) => {
      if (item.sep) {
        const sep = document.createElement('div');
        sep.className = 'ctx-sep';
        menu.appendChild(sep);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctx-item ${item.danger ? 'is-danger' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(item.icon || '•')}</span><span>${escapeHtml(item.label)}</span>`;
      btn.onclick = () => {
        hideContextMenu();
        item.action && item.action();
      };
      menu.appendChild(btn);
    });
    menu.hidden = false;
    const rect = menu.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - rect.width - 8);
    const top = Math.min(y, window.innerHeight - rect.height - 60);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;
  }

  function hideContextMenu() {
    const menu = document.getElementById('context-menu');
    if (menu) menu.hidden = true;
  }

  // App Registration & Window Management
  function registerApp(def) {
    apps.set(def.id, def);
  }

  function getRegisteredApps() {
    return Array.from(apps.values());
  }

  function openApp(appId, args = {}) {
    const def = apps.get(appId);
    if (!def) return null;
    closeStartMenu();

    if (def.singleton) {
      for (const win of windows.values()) {
        if (win.appId === appId) {
          win.minimized = false;
          win.el.classList.remove('is-minimized');
          focusWindow(win.id);
          if (win.api && win.api.onArgs) win.api.onArgs(args);
          renderTaskbar();
          emitWm();
          return win.id;
        }
      }
    }

    const layer = document.getElementById('window-layer');
    const id = `win_${++winCounter}`;
    const desktopRect = layer.getBoundingClientRect();
    const maxW = Math.max(360, desktopRect.width - 24);
    const maxH = Math.max(260, desktopRect.height - 24);
    const w = Math.min(def.width || 760, maxW);
    const h = Math.min(def.height || 520, maxH);
    const offset = ((winCounter - 1) % 6) * 28;
    const left = Math.max(12, Math.min(60 + offset, desktopRect.width - w - 12));
    const top = Math.max(12, Math.min(28 + offset, desktopRect.height - h - 12));

    const el = document.createElement('section');
    el.className = 'window';
    el.id = id;
    el.setAttribute('role', 'dialog');
    el.dataset.appId = appId;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    const titleText = ShriI18n.t(def.titleKey);
    el.innerHTML = `
      <header class="window-header">
        <div class="window-title-group">
          <span class="window-icon" aria-hidden="true">${escapeHtml(def.icon)}</span>
          <span class="window-title">${escapeHtml(titleText)}</span>
        </div>
        <div class="window-controls">
          <button type="button" class="win-btn win-btn-snap-left" data-act="snap-left" title="${escapeHtml(ShriI18n.t('snapLeft'))}">◧</button>
          <button type="button" class="win-btn win-btn-snap-right" data-act="snap-right" title="${escapeHtml(ShriI18n.t('snapRight'))}">◨</button>
          <button type="button" class="win-btn win-btn-min" data-act="min" title="${escapeHtml(ShriI18n.t('minimize'))}">−</button>
          <button type="button" class="win-btn win-btn-max" data-act="max" title="${escapeHtml(ShriI18n.t('maximize'))}">□</button>
          <button type="button" class="win-btn win-btn-close" data-act="close" title="${escapeHtml(ShriI18n.t('close'))}">×</button>
        </div>
      </header>
      <div class="window-body"></div>
      <div class="resize-handle resize-n" data-dir="n"></div>
      <div class="resize-handle resize-s" data-dir="s"></div>
      <div class="resize-handle resize-e" data-dir="e"></div>
      <div class="resize-handle resize-w" data-dir="w"></div>
      <div class="resize-handle resize-nw" data-dir="nw"></div>
      <div class="resize-handle resize-ne" data-dir="ne"></div>
      <div class="resize-handle resize-sw" data-dir="sw"></div>
      <div class="resize-handle resize-se" data-dir="se"></div>
    `;

    layer.appendChild(el);

    const bodyEl = el.querySelector('.window-body');
    const win = {
      id,
      appId,
      def,
      el,
      bodyEl,
      titleSuffix: '',
      minimized: false,
      maximized: false,
      snapped: null,
      prevRect: { left, top, width: w, height: h },
      api: null
    };
    windows.set(id, win);

    // Focus on pointerdown
    el.addEventListener('pointerdown', () => focusWindow(id));

    // Controls
    el.querySelector('.window-controls').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'close') closeWindow(id);
      else if (act === 'min') minimizeWindow(id);
      else if (act === 'max') toggleMaximize(id);
      else if (act === 'snap-left') toggleSnap(id, 'left');
      else if (act === 'snap-right') toggleSnap(id, 'right');
    });

    // Double-click titlebar to maximize
    const header = el.querySelector('.window-header');
    header.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      if (!isMobile()) toggleMaximize(id);
    });

    // Dragging (mouse + touch via Pointer Events)
    header.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || isMobile() || win.maximized) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      focusWindow(id);

      const startX = e.clientX;
      const startY = e.clientY;
      if (win.snapped) {
        const ratio = (startX - el.getBoundingClientRect().left) / el.offsetWidth;
        win.snapped = null;
        el.classList.remove('is-snapped-left', 'is-snapped-right');
        el.style.width = `${win.prevRect.width}px`;
        el.style.height = `${win.prevRect.height}px`;
        el.style.left = `${Math.max(0, startX - win.prevRect.width * ratio)}px`;
        el.style.top = `${Math.max(0, startY - 20)}px`;
      }
      const origLeft = parseFloat(el.style.left) || 0;
      const origTop = parseFloat(el.style.top) || 0;
      header.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const layerRect = layer.getBoundingClientRect();
        const nextLeft = origLeft + (ev.clientX - startX);
        const nextTop = origTop + (ev.clientY - startY);
        const clampedTop = Math.max(0, Math.min(layerRect.height - 42, nextTop));
        const clampedLeft = Math.max(-el.offsetWidth + 100, Math.min(layerRect.width - 100, nextLeft));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${clampedTop}px`;
      };

      const onUp = (ev) => {
        header.releasePointerCapture(ev.pointerId);
        header.removeEventListener('pointermove', onMove);
        header.removeEventListener('pointerup', onUp);
        header.removeEventListener('pointercancel', onUp);
      };

      header.addEventListener('pointermove', onMove);
      header.addEventListener('pointerup', onUp);
      header.addEventListener('pointercancel', onUp);
    });

    // Resizing via 8 handles
    el.querySelectorAll('.resize-handle').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (isMobile() || win.maximized || win.snapped) return;
        e.preventDefault();
        e.stopPropagation();
        focusWindow(id);
        const dir = handle.dataset.dir;
        const startX = e.clientX;
        const startY = e.clientY;
        const startLeft = parseFloat(el.style.left) || 0;
        const startTop = parseFloat(el.style.top) || 0;
        const startW = el.offsetWidth;
        const startH = el.offsetHeight;
        handle.setPointerCapture(e.pointerId);

        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          const minW = 300;
          const minH = 210;
          let nextLeft = startLeft;
          let nextTop = startTop;
          let nextW = startW;
          let nextH = startH;

          if (dir.includes('e')) nextW = Math.max(minW, startW + dx);
          if (dir.includes('s')) nextH = Math.max(minH, startH + dy);
          if (dir.includes('w')) {
            const wCand = Math.max(minW, startW - dx);
            nextLeft = startLeft + (startW - wCand);
            nextW = wCand;
          }
          if (dir.includes('n')) {
            const hCand = Math.max(minH, startH - dy);
            nextTop = Math.max(0, startTop + (startH - hCand));
            nextH = startTop + startH - nextTop;
          }
          el.style.left = `${nextLeft}px`;
          el.style.top = `${nextTop}px`;
          el.style.width = `${nextW}px`;
          el.style.height = `${nextH}px`;
        };

        const onUp = (ev) => {
          handle.releasePointerCapture(ev.pointerId);
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
        };

        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
    });

    // Mount app inside window body
    try {
      win.api = def.mount(bodyEl, {
        winId: id,
        setTitleSuffix: (suffix) => {
          win.titleSuffix = suffix || '';
          updateWindowTitle(win);
        },
        close: () => closeWindow(id),
        args
      }) || {};
    } catch (err) {
      console.error(`Failed to mount app "${appId}":`, err);
      bodyEl.innerHTML = `<div class="scroll-pane"><p class="term-err">Error launching ${escapeHtml(appId)}: ${escapeHtml(err.message)}</p></div>`;
    }

    focusWindow(id);
    renderTaskbar();
    emitWm();
    return id;
  }

  function updateWindowTitle(win) {
    const titleEl = win.el.querySelector('.window-title');
    const base = ShriI18n.t(win.def.titleKey);
    const full = win.titleSuffix ? `${base} — ${win.titleSuffix}` : base;
    if (titleEl) titleEl.textContent = full;
    win.el.querySelector('.win-btn-snap-left').title = ShriI18n.t('snapLeft');
    win.el.querySelector('.win-btn-snap-right').title = ShriI18n.t('snapRight');
    win.el.querySelector('.win-btn-min').title = ShriI18n.t('minimize');
    win.el.querySelector('.win-btn-max').title = ShriI18n.t(win.maximized ? 'restore' : 'maximize');
    win.el.querySelector('.win-btn-close').title = ShriI18n.t('close');
  }

  function focusWindow(id) {
    const target = windows.get(id);
    if (!target) return;
    windows.forEach((w) => w.el.classList.remove('is-focused'));
    target.el.style.zIndex = String(++zCounter);
    target.el.classList.add('is-focused');
    target.el.classList.remove('is-minimized');
    target.minimized = false;
    renderTaskbar();
    emitWm();
  }

  function minimizeWindow(id) {
    const win = windows.get(id);
    if (!win) return;
    win.minimized = true;
    win.el.classList.add('is-minimized');
    win.el.classList.remove('is-focused');
    renderTaskbar();
    emitWm();
  }

  function toggleMaximize(id) {
    const win = windows.get(id);
    if (!win) return;
    if (!win.maximized) {
      if (!win.snapped) {
        win.prevRect = {
          left: parseFloat(win.el.style.left) || 20,
          top: parseFloat(win.el.style.top) || 20,
          width: win.el.offsetWidth,
          height: win.el.offsetHeight
        };
      }
      win.maximized = true;
      win.snapped = null;
      win.el.classList.remove('is-snapped-left', 'is-snapped-right');
      win.el.classList.add('is-maximized');
    } else {
      win.maximized = false;
      win.el.classList.remove('is-maximized');
      win.el.style.left = `${win.prevRect.left}px`;
      win.el.style.top = `${win.prevRect.top}px`;
      win.el.style.width = `${win.prevRect.width}px`;
      win.el.style.height = `${win.prevRect.height}px`;
    }
    updateWindowTitle(win);
    focusWindow(id);
  }

  function toggleSnap(id, side) {
    const win = windows.get(id);
    if (!win) return;
    if (win.snapped === side) {
      win.snapped = null;
      win.el.classList.remove('is-snapped-left', 'is-snapped-right');
      win.el.style.left = `${win.prevRect.left}px`;
      win.el.style.top = `${win.prevRect.top}px`;
      win.el.style.width = `${win.prevRect.width}px`;
      win.el.style.height = `${win.prevRect.height}px`;
    } else {
      if (!win.maximized && !win.snapped) {
        win.prevRect = {
          left: parseFloat(win.el.style.left) || 20,
          top: parseFloat(win.el.style.top) || 20,
          width: win.el.offsetWidth,
          height: win.el.offsetHeight
        };
      }
      win.maximized = false;
      win.snapped = side;
      win.el.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
      win.el.classList.add(side === 'left' ? 'is-snapped-left' : 'is-snapped-right');
    }
    updateWindowTitle(win);
    focusWindow(id);
  }

  function closeWindow(id) {
    const win = windows.get(id);
    if (!win) return;
    if (win.api && win.api.onClose) {
      try { win.api.onClose(); } catch (_) {}
    }
    win.el.remove();
    windows.delete(id);
    renderTaskbar();
    emitWm();
  }

  function renderTaskbar() {
    const container = document.getElementById('taskbar-windows');
    if (!container) return;
    container.innerHTML = '';
    windows.forEach((win) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'taskbar-win-btn';
      btn.setAttribute('role', 'tab');
      const isActive = win.el.classList.contains('is-focused') && !win.minimized;
      if (isActive) btn.classList.add('is-active');
      const title = ShriI18n.t(win.def.titleKey);
      btn.title = title;
      btn.innerHTML = `<span aria-hidden="true">${escapeHtml(win.def.icon)}</span><span class="taskbar-win-title">${escapeHtml(title)}</span>`;
      btn.onclick = () => {
        if (isActive) minimizeWindow(win.id);
        else focusWindow(win.id);
      };
      container.appendChild(btn);
    });
  }

  function renderDesktopIcons() {
    const grid = document.getElementById('desktop-icons');
    if (!grid) return;
    grid.innerHTML = '';
    for (const def of apps.values()) {
      if (def.hideFromDesktop) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-icon';
      btn.setAttribute('role', 'listitem');
      const label = ShriI18n.t(def.titleKey);
      btn.title = label;
      btn.innerHTML = `
        <span class="desktop-icon-glyph" aria-hidden="true">${escapeHtml(def.icon)}</span>
        <span class="desktop-icon-label">${escapeHtml(label)}</span>
      `;
      btn.addEventListener('click', (e) => {
        grid.querySelectorAll('.desktop-icon').forEach((el) => el.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        if (isMobile() || e.pointerType === 'touch') {
          openApp(def.id);
        }
      });
      btn.addEventListener('dblclick', (e) => {
        if (isMobile() || e.pointerType === 'touch') return;
        openApp(def.id);
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openApp(def.id);
        }
      });
      grid.appendChild(btn);
    }
  }

  // Start Menu
  function renderStartMenu(filterQuery = '') {
    const grid = document.getElementById('start-app-grid');
    if (!grid) return;
    const q = filterQuery.trim().toLowerCase();
    grid.innerHTML = '';
    for (const def of apps.values()) {
      const name = ShriI18n.t(def.titleKey);
      if (q && !name.toLowerCase().includes(q) && !def.id.toLowerCase().includes(q)) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'start-app-tile';
      btn.innerHTML = `<span class="start-app-icon" aria-hidden="true">${escapeHtml(def.icon)}</span><span class="start-app-name">${escapeHtml(name)}</span>`;
      btn.onclick = () => openApp(def.id);
      grid.appendChild(btn);
    }

    const filesSection = document.getElementById('start-search-files');
    const filesList = document.getElementById('start-files-list');
    if (q) {
      ShriVFS.search(q).then((hits) => {
        const onlyFiles = hits.filter((n) => n.type === 'file').slice(0, 8);
        if (!onlyFiles.length) {
          filesSection.hidden = true;
          return;
        }
        filesSection.hidden = false;
        filesList.innerHTML = '';
        onlyFiles.forEach((f) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'start-file-item';
          b.innerHTML = `<span>📄</span><span>${escapeHtml(f.name)}</span><span style="margin-left:auto;opacity:0.6;font-size:0.74rem">${escapeHtml(f.parent)}</span>`;
          b.onclick = () => {
            if (f.name.endsWith('.wasm')) openApp('terminal', { tab: 'wasm', wasmPath: f.path });
            else openApp('editor', { path: f.path });
          };
          filesList.appendChild(b);
        });
      });
    } else {
      filesSection.hidden = true;
    }
  }

  function toggleStartMenu() {
    const menu = document.getElementById('start-menu');
    const btn = document.getElementById('start-btn');
    const opening = menu.hidden;
    menu.hidden = !opening;
    btn.setAttribute('aria-expanded', String(opening));
    if (opening) {
      const search = document.getElementById('start-search');
      search.value = '';
      renderStartMenu('');
      setTimeout(() => search.focus(), 20);
    }
  }

  function closeStartMenu() {
    const menu = document.getElementById('start-menu');
    const btn = document.getElementById('start-btn');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  // Theme, Wallpaper, Font Size
  function applyTheme(theme) {
    const t = THEMES.includes(theme) ? theme : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem(THEME_KEY, t);
    const icon = document.getElementById('theme-toggle-icon');
    if (icon) icon.textContent = t === 'light' ? '☀' : t === 'grayscale' ? '▦' : '☾';
  }

  function cycleTheme() {
    const cur = document.documentElement.dataset.theme || 'dark';
    const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    applyTheme(next);
    const labelKey = next === 'light' ? 'themeLight' : next === 'grayscale' ? 'themeGrayscale' : 'themeDark';
    toast(`${ShriI18n.t('setTheme')}: ${ShriI18n.t(labelKey)}`);
  }

  function applyWallpaper(wp) {
    const w = WALLPAPERS.includes(wp) ? wp : 'saffron-dawn';
    document.documentElement.dataset.wallpaper = w;
    localStorage.setItem(WALLPAPER_KEY, w);
  }

  function applyFontSize(sz) {
    const s = FONTSIZES.includes(sz) ? sz : 'md';
    document.documentElement.dataset.fontsize = s;
    localStorage.setItem(FONTSIZE_KEY, s);
  }

  function updateNetworkStatus() {
    const badge = document.getElementById('net-status-badge');
    const text = document.getElementById('net-status-text');
    if (!badge || !text) return;
    const online = navigator.onLine;
    badge.classList.toggle('is-offline', !online);
    text.textContent = ShriI18n.t(online ? 'online' : 'offline');
    badge.title = ShriI18n.t(online ? 'online' : 'offline');
  }

  function updateClock() {
    const timeEl = document.getElementById('clock-time');
    const dateEl = document.getElementById('clock-date');
    if (!timeEl || !dateEl) return;
    const formatted = ShriI18n.formatDateTime(new Date());
    timeEl.textContent = formatted.time;
    dateEl.textContent = formatted.date;
  }

  function syncTranslations() {
    const t = ShriI18n.t;
    document.getElementById('desktop-hero-title').textContent = t('osName');
    document.getElementById('desktop-hero-subtitle').textContent = t('osTagline');
    document.getElementById('attr-initiative').textContent = t('initiative');
    document.getElementById('attr-source-link').textContent = t('sourceLink');
    document.getElementById('start-os-name').textContent = t('osName');
    document.getElementById('start-os-tagline').textContent = t('osSubTagline');
    document.getElementById('start-search').placeholder = t('searchPlaceholder');
    document.getElementById('start-pinned-label').textContent = t('pinnedApps');
    document.getElementById('start-files-label').textContent = t('matchingFiles');
    document.getElementById('start-attr-text').textContent = t('initiative');
    document.getElementById('start-source-link').textContent = t('sourceLink');
    document.getElementById('start-btn-label').textContent = t('start');
    document.getElementById('start-btn').title = t('start');
    document.getElementById('start-btn-settings').title = t('appSettings');
    document.getElementById('start-btn-taskmgr').title = t('appTaskMgr');
    document.getElementById('theme-toggle-btn').title = t('themeToggle');
    document.getElementById('taskbar-clock').title = t('appTaskMgr');

    const lang = ShriI18n.getLang();
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.lang === lang);
    });

    renderDesktopIcons();
    renderStartMenu(document.getElementById('start-search').value || '');
    renderTaskbar();
    windows.forEach((w) => {
      updateWindowTitle(w);
      if (w.api && w.api.onLangChange) w.api.onLangChange(lang);
    });
    updateNetworkStatus();
    updateClock();
  }

  function triggerGlobalSnapshotExport() {
    ShriVFS.exportSnapshot().then((snap) => {
      const stamp = new Date().toISOString().slice(0, 10);
      ShriVFS.downloadHostFile(`shri-sanganaka-${stamp}.sanganaka.json`, JSON.stringify(snap, null, 2), 'application/json');
      toast(ShriI18n.t('toastSnapshotSaved'));
    });
  }

  function triggerGlobalSnapshotImport() {
    const input = document.getElementById('global-snapshot-input');
    input.value = '';
    input.click();
  }

  window.ShriWM = {
    registerApp,
    getRegisteredApps,
    openApp,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximize,
    toggleSnap,
    getWindows: () => Array.from(windows.values()),
    onWindowsChange: (fn) => { wmListeners.add(fn); return () => wmListeners.delete(fn); },
    renderDesktopIcons,
    renderStartMenu,
    toggleStartMenu,
    closeStartMenu,
    showContextMenu,
    hideContextMenu,
    openModal,
    promptModal,
    confirmModal,
    toast,
    escapeHtml,
    applyTheme,
    cycleTheme,
    getTheme: () => document.documentElement.dataset.theme || 'dark',
    applyWallpaper,
    getWallpaper: () => document.documentElement.dataset.wallpaper || 'saffron-dawn',
    applyFontSize,
    getFontSize: () => document.documentElement.dataset.fontsize || 'md',
    syncTranslations,
    updateNetworkStatus,
    updateClock,
    triggerGlobalSnapshotExport,
    triggerGlobalSnapshotImport,
    initPreferences() {
      applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
      applyWallpaper(localStorage.getItem(WALLPAPER_KEY) || 'saffron-dawn');
      applyFontSize(localStorage.getItem(FONTSIZE_KEY) || 'md');
    }
  };
})();
