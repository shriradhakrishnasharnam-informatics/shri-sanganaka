/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  function createSystemConsole(defaultTab) {
    return function mount(root, ctx) {
      const t = ShriI18n.t;
      const esc = ShriWM.escapeHtml;
      let activeTab = (ctx.args && ctx.args.tab) || defaultTab;

      async function render() {
        const storage = await ShriVFS.getStorageInfo();
        const quotaPct = storage.quota > 0 ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;
        const wins = ShriWM.getWindows();
        const curTheme = ShriWM.getTheme();
        const curWp = ShriWM.getWallpaper();
        const curFs = ShriWM.getFontSize();
        const curLang = ShriI18n.getLang();

        const wpOptions = [
          { id: 'saffron-dawn', label: t('wpSaffronDawn') },
          { id: 'deep-slate', label: t('wpDeepSlate') },
          { id: 'minimal-grid', label: t('wpMinimalGrid') },
          { id: 'high-contrast', label: t('wpHighContrast') }
        ];

        root.innerHTML = `
          <div class="tab-bar">
            <button type="button" class="tab-btn ${activeTab === 'appearance' ? 'is-active' : ''}" data-tab="appearance">🎨 ${esc(t('setTabAppearance'))}</button>
            <button type="button" class="tab-btn ${activeTab === 'storage' ? 'is-active' : ''}" data-tab="storage">💾 ${esc(t('setTabStorage'))}</button>
            <button type="button" class="tab-btn ${activeTab === 'processes' ? 'is-active' : ''}" data-tab="processes">📊 ${esc(t('setTabProcesses'))}</button>
          </div>

          <div class="scroll-pane">
            ${activeTab === 'appearance' ? `
              <section class="section-card">
                <h3>${esc(t('setWallpaper'))}</h3>
                <div class="wallpaper-grid">
                  ${wpOptions.map((wp) => `
                    <button type="button" class="wallpaper-option ${curWp === wp.id ? 'is-active' : ''}" data-wp="${wp.id}">
                      <div class="wallpaper-swatch swatch-${wp.id}"></div>
                      <span>${esc(wp.label)}</span>
                    </button>
                  `).join('')}
                </div>
              </section>

              <section class="section-card">
                <h3>${esc(t('setTheme'))}</h3>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button type="button" class="btn ${curTheme === 'dark' ? 'btn-primary' : ''}" data-theme-set="dark">☾ ${esc(t('themeDark'))}</button>
                  <button type="button" class="btn ${curTheme === 'light' ? 'btn-primary' : ''}" data-theme-set="light">☀ ${esc(t('themeLight'))}</button>
                  <button type="button" class="btn ${curTheme === 'grayscale' ? 'btn-primary' : ''}" data-theme-set="grayscale">▦ ${esc(t('themeGrayscale'))}</button>
                </div>
              </section>

              <div class="form-grid">
                <section class="section-card">
                  <h3>${esc(t('setFontSize'))}</h3>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    ${['sm', 'md', 'lg', 'xl'].map((sz) => `
                      <button type="button" class="btn btn-sm ${curFs === sz ? 'btn-primary' : ''}" data-fs="${sz}">${sz.toUpperCase()}</button>
                    `).join('')}
                  </div>
                </section>

                <section class="section-card">
                  <h3>${esc(t('setLanguage'))}</h3>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    <button type="button" class="btn btn-sm ${curLang === 'hi' ? 'btn-primary' : ''}" data-lang-set="hi">हिन्दी</button>
                    <button type="button" class="btn btn-sm ${curLang === 'en' ? 'btn-primary' : ''}" data-lang-set="en">English</button>
                    <button type="button" class="btn btn-sm ${curLang === 'sa' ? 'btn-primary' : ''}" data-lang-set="sa">संस्कृतम्</button>
                  </div>
                </section>
              </div>
            ` : activeTab === 'storage' ? `
              <section class="section-card">
                <h3>${esc(t('setStorageTitle'))}</h3>
                <p style="margin:0;font-size:0.88rem">${esc(t('setStorageFiles', { n: `${storage.fileCount} / ${storage.dirCount}` }))}</p>
                <p style="margin:0;font-size:0.84rem;color:var(--text-secondary)">
                  ${esc(t('setStorageQuota'))}: ${esc(ShriI18n.formatBytes(storage.usage))} / ${storage.quota ? esc(ShriI18n.formatBytes(storage.quota)) : 'Browser Default'}
                  (${quotaPct.toFixed(2)}%)
                </p>
                <div class="meter-bar" role="progressbar" aria-valuenow="${quotaPct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100">
                  <div class="meter-fill" style="width:${Math.max(2, quotaPct)}%"></div>
                </div>
                <p style="margin:0;font-size:0.8rem;color:var(--text-muted)">
                  Logical VFS size: ${esc(ShriI18n.formatBytes(storage.totalBytes))} • Engine: ${storage.usingFallback ? 'In-Memory Fallback' : 'IndexedDB'}
                </p>
              </section>

              <section class="section-card">
                <h3>💾 ${esc(t('exportSnapshot'))} / ${esc(t('importSnapshot'))}</h3>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button type="button" class="btn btn-primary" id="set-export-snap">💾 ${esc(t('exportSnapshot'))}</button>
                  <button type="button" class="btn" id="set-import-snap">📂 ${esc(t('importSnapshot'))}</button>
                  <button type="button" class="btn btn-danger" id="set-reset-disk">⚠️ ${esc(t('setResetDisk'))}</button>
                </div>
              </section>
            ` : `
              <section class="section-card">
                <h3>📊 ${esc(t('appTaskMgr'))} (${wins.length})</h3>
                ${wins.length === 0 ? `<p style="margin:0;color:var(--text-muted)">${esc(t('procEmpty'))}</p>` : `
                  <table class="proc-table">
                    <thead><tr>
                      <th>${esc(t('procApp'))}</th>
                      <th>${esc(t('procStatus'))}</th>
                      <th>${esc(t('procAction'))}</th>
                    </tr></thead>
                    <tbody>
                      ${wins.map((w) => `
                        <tr>
                          <td>${esc(w.def.icon)} ${esc(t(w.def.titleKey))}</td>
                          <td><span class="badge ${w.minimized ? 'badge-warn' : 'badge-ok'}">${esc(w.minimized ? t('procMinimized') : t('procRunning'))}</span></td>
                          <td style="display:flex;gap:6px;flex-wrap:wrap">
                            <button type="button" class="btn btn-sm" data-focus-win="${w.id}">${esc(t('procFocus'))}</button>
                            <button type="button" class="btn btn-sm btn-danger" data-kill-win="${w.id}">${esc(t('procForceClose'))}</button>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                `}
              </section>
            `}
          </div>
        `;

        root.querySelectorAll('.tab-btn').forEach((btn) => {
          btn.onclick = () => { activeTab = btn.dataset.tab; render(); };
        });

        root.querySelectorAll('[data-wp]').forEach((btn) => {
          btn.onclick = () => { ShriWM.applyWallpaper(btn.dataset.wp); render(); };
        });
        root.querySelectorAll('[data-theme-set]').forEach((btn) => {
          btn.onclick = () => { ShriWM.applyTheme(btn.dataset.themeSet); render(); };
        });
        root.querySelectorAll('[data-fs]').forEach((btn) => {
          btn.onclick = () => { ShriWM.applyFontSize(btn.dataset.fs); render(); };
        });
        root.querySelectorAll('[data-lang-set]').forEach((btn) => {
          btn.onclick = () => { ShriI18n.setLang(btn.dataset.langSet); };
        });

        const expBtn = root.querySelector('#set-export-snap');
        if (expBtn) expBtn.onclick = () => ShriWM.triggerGlobalSnapshotExport();
        const impBtn = root.querySelector('#set-import-snap');
        if (impBtn) impBtn.onclick = () => ShriWM.triggerGlobalSnapshotImport();
        const resetBtn = root.querySelector('#set-reset-disk');
        if (resetBtn) {
          resetBtn.onclick = async () => {
            const ok = await ShriWM.confirmModal(t('setResetDisk'), t('setResetConfirm'), true);
            if (!ok) return;
            await ShriVFS.resetDisk();
            ShriWM.toast(t('setResetDone'));
            render();
          };
        }

        root.querySelectorAll('[data-focus-win]').forEach((btn) => {
          btn.onclick = () => ShriWM.focusWindow(btn.dataset.focusWin);
        });
        root.querySelectorAll('[data-kill-win]').forEach((btn) => {
          btn.onclick = () => ShriWM.closeWindow(btn.dataset.killWin);
        });
      }

      const unsubWm = ShriWM.onWindowsChange(() => { if (activeTab === 'processes') render(); });
      const unsubVfs = ShriVFS.onChange(() => { if (activeTab === 'storage') render(); });
      render();

      return {
        onLangChange: () => render(),
        onArgs: (a) => { if (a && a.tab) { activeTab = a.tab; render(); } },
        onClose: () => { unsubWm(); unsubVfs(); }
      };
    };
  }

  ShriWM.registerApp({
    id: 'taskmgr',
    titleKey: 'appTaskMgr',
    icon: '📊',
    width: 680,
    height: 460,
    singleton: true,
    mount: createSystemConsole('processes')
  });

  ShriWM.registerApp({
    id: 'settings',
    titleKey: 'appSettings',
    icon: '⚙️',
    width: 700,
    height: 500,
    singleton: true,
    mount: createSystemConsole('appearance')
  });
})();
