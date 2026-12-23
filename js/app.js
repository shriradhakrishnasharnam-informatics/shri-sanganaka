/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  async function bootstrap() {
    ShriWM.initPreferences();
    await ShriVFS.init();

    // Wire i18n listener & apply initial language
    ShriI18n.onChange(() => ShriWM.syncTranslations());
    ShriI18n.setLang(ShriI18n.getLang());

    // Taskbar & Start Menu controls
    document.getElementById('start-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      ShriWM.toggleStartMenu();
    });

    document.getElementById('start-search').addEventListener('input', (e) => {
      ShriWM.renderStartMenu(e.target.value);
    });

    document.getElementById('start-btn-settings').addEventListener('click', () => {
      ShriWM.openApp('settings', { tab: 'appearance' });
    });

    document.getElementById('start-btn-taskmgr').addEventListener('click', () => {
      ShriWM.openApp('taskmgr', { tab: 'processes' });
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => ShriI18n.setLang(btn.dataset.lang));
    });

    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      ShriWM.cycleTheme();
    });

    document.getElementById('taskbar-clock').addEventListener('click', () => {
      ShriWM.openApp('taskmgr', { tab: 'processes' });
    });

    // Global snapshot import input handler
    document.getElementById('global-snapshot-input').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await ShriVFS.importSnapshot(data);
        ShriWM.toast(ShriI18n.t('toastSnapshotLoaded'));
      } catch (err) {
        ShriWM.toast(`${ShriI18n.t('toastSnapshotError')}: ${err.message}`);
      }
    });

    // Dismiss Start Menu & Context Menu on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#start-menu') && !e.target.closest('#start-btn')) {
        ShriWM.closeStartMenu();
      }
      if (!e.target.closest('#context-menu')) {
        ShriWM.hideContextMenu();
      }
    });

    // Desktop context menu
    const desktop = document.getElementById('desktop');
    desktop.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.window') || e.target.closest('.desktop-icon')) return;
      e.preventDefault();
      const t = ShriI18n.t;
      ShriWM.showContextMenu(e.clientX, e.clientY, [
        {
          icon: '📁',
          label: t('ctxNewFolder'),
          action: async () => {
            const name = await ShriWM.promptModal(t('newFolder'), t('promptFolderName'), 'NewFolder');
            if (!name) return;
            await ShriVFS.ensureDir(ShriVFS.joinPath('/home/user/Desktop', name), '/');
            ShriWM.toast(t('toastFolderCreated'));
          }
        },
        {
          icon: '📝',
          label: t('ctxNewFile'),
          action: async () => {
            const name = await ShriWM.promptModal(t('newFile'), t('promptFileName'), 'note.txt');
            if (!name) return;
            const p = ShriVFS.joinPath('/home/user/Desktop', name);
            await ShriVFS.writeFile(p, '');
            ShriWM.openApp('editor', { path: p });
          }
        },
        {
          icon: '⌨️',
          label: t('ctxOpenTerminal'),
          action: () => ShriWM.openApp('terminal', { tab: 'terminal', cwd: '/home/user/Desktop' })
        },
        { sep: true },
        { icon: '💾', label: t('ctxExportSnapshot'), action: () => ShriWM.triggerGlobalSnapshotExport() },
        { icon: '📂', label: t('ctxImportSnapshot'), action: () => ShriWM.triggerGlobalSnapshotImport() },
        { sep: true },
        { icon: '⚙️', label: t('ctxSettings'), action: () => ShriWM.openApp('settings', { tab: 'appearance' }) }
      ]);
    });

    // Online / Offline & Clock updates
    window.addEventListener('online', () => ShriWM.updateNetworkStatus());
    window.addEventListener('offline', () => ShriWM.updateNetworkStatus());
    ShriWM.updateClock();
    setInterval(() => ShriWM.updateClock(), 15000);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ShriWM.closeStartMenu();
        ShriWM.hideContextMenu();
      }
    });

    // Register offline-first Service Worker (relative path for GitHub Pages subpaths)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
        console.warn('Service Worker registration failed:', err);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
