/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  function iconForNode(node) {
    if (node.type === 'dir') {
      if (node.path === '/home/user/Trash') return '🗑️';
      if (node.path === '/home/user/Desktop') return '🖥️';
      if (node.path === '/home/user/Documents') return '📄';
      if (node.path === '/home/user/Downloads') return '⬇️';
      if (node.path === '/home/user/Projects') return '🚀';
      return '📁';
    }
    const ext = (node.name.split('.').pop() || '').toLowerCase();
    if (ext === 'wasm') return '⚡';
    if (ext === 'html' || ext === 'htm') return '🌐';
    if (ext === 'css') return '🎨';
    if (ext === 'js' || ext === 'ts') return '📜';
    if (ext === 'json') return '🧩';
    if (ext === 'md' || ext === 'txt') return '📝';
    if (ext === 'py') return '🐍';
    if (ext === 'yml' || ext === 'yaml') return '⚙️';
    if (['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'].includes(ext)) return '🖼️';
    return '📄';
  }

  function mountExplorer(root, ctx) {
    const t = ShriI18n.t;
    const esc = ShriWM.escapeHtml;
    let cwd = (ctx.args && ctx.args.path) || '/home/user';
    let viewMode = 'grid';
    let searchQuery = '';
    let selectedPath = null;
    let clipboard = null; // { mode: 'copy'|'cut', path }

    const render = async () => {
      const inTrash = cwd === ShriVFS.TRASH || cwd.startsWith(ShriVFS.TRASH + '/');
      ctx.setTitleSuffix(cwd);

      const places = [
        { path: '/home/user', icon: '🏠', label: t('navHome') },
        { path: '/home/user/Desktop', icon: '🖥️', label: t('navDesktop') },
        { path: '/home/user/Documents', icon: '📄', label: t('navDocuments') },
        { path: '/home/user/Downloads', icon: '⬇️', label: t('navDownloads') },
        { path: '/home/user/Projects', icon: '🚀', label: t('navProjects') },
        { path: '/home/user/Trash', icon: '🗑️', label: t('navTrash') }
      ];

      let items = [];
      if (searchQuery.trim()) {
        items = await ShriVFS.search(searchQuery.trim());
      } else {
        items = await ShriVFS.list(cwd, '/');
      }

      const crumbs = cwd === '/' ? [''] : cwd.split('/');
      let crumbAcc = '';
      const crumbsHtml = crumbs.map((seg, idx) => {
        if (idx === 0) {
          return `<button type="button" class="crumb-btn" data-path="/">/</button>`;
        }
        crumbAcc += '/' + seg;
        return `<span class="crumb-sep">›</span><button type="button" class="crumb-btn" data-path="${esc(crumbAcc)}">${esc(seg)}</button>`;
      }).join('');

      const selNode = selectedPath ? await ShriVFS.stat(selectedPath, '/') : null;

      root.innerHTML = `
        <div class="app-toolbar">
          <button type="button" class="btn btn-sm" id="exp-up" title="Up">↑</button>
          <div class="explorer-breadcrumbs" aria-label="Path">${crumbsHtml}</div>
          <input type="search" class="input" id="exp-search" style="width:155px;height:30px" placeholder="${esc(t('search'))}..." value="${esc(searchQuery)}" />
          <button type="button" class="btn btn-sm" id="exp-view" title="${esc(viewMode === 'grid' ? t('viewList') : t('viewGrid'))}">${viewMode === 'grid' ? '☰' : '⊞'}</button>
          <button type="button" class="btn btn-sm" id="exp-refresh" title="${esc(t('refresh'))}">↻</button>
        </div>

        <div class="app-toolbar" style="padding:5px 10px;gap:5px">
          ${!inTrash ? `
            <button type="button" class="btn btn-sm btn-primary" id="exp-new-folder">📁 ${esc(t('newFolder'))}</button>
            <button type="button" class="btn btn-sm" id="exp-new-file">📄 ${esc(t('newFile'))}</button>
            <button type="button" class="btn btn-sm" id="exp-import">⬆️ ${esc(t('upload'))}</button>
          ` : `
            <button type="button" class="btn btn-sm btn-danger" id="exp-empty-trash">🗑️ ${esc(t('emptyTrash'))}</button>
          `}
          ${selNode && !inTrash ? `
            <button type="button" class="btn btn-sm" id="exp-rename">✏️ ${esc(t('rename'))}</button>
            <button type="button" class="btn btn-sm" id="exp-copy">📋 ${esc(t('copy'))}</button>
            <button type="button" class="btn btn-sm" id="exp-cut">✂️ ${esc(t('cut'))}</button>
            ${selNode.type === 'file' ? `<button type="button" class="btn btn-sm" id="exp-download">⬇️ ${esc(t('download'))}</button>` : ''}
            <button type="button" class="btn btn-sm btn-danger" id="exp-delete">🗑️ ${esc(t('delete'))}</button>
          ` : ''}
          ${selNode && inTrash ? `
            <button type="button" class="btn btn-sm btn-primary" id="exp-restore">↩️ ${esc(t('restoreItem'))}</button>
            <button type="button" class="btn btn-sm btn-danger" id="exp-delete">🗑️ ${esc(t('delete'))}</button>
          ` : ''}
          ${clipboard && !inTrash ? `
            <button type="button" class="btn btn-sm btn-primary" id="exp-paste">📌 ${esc(t('paste'))}</button>
          ` : ''}
          <span style="flex:1"></span>
          <button type="button" class="btn btn-sm" id="exp-export-snap">💾 ${esc(t('exportSnapshot'))}</button>
          <button type="button" class="btn btn-sm" id="exp-import-snap">📂 ${esc(t('importSnapshot'))}</button>
          <input type="file" id="exp-upload-input" multiple hidden />
        </div>

        <div class="explorer-layout">
          <aside class="explorer-sidebar">
            ${places.map((pl) => `
              <button type="button" class="explorer-nav-btn ${cwd === pl.path && !searchQuery ? 'is-active' : ''}" data-nav="${esc(pl.path)}">
                <span>${pl.icon}</span><span>${esc(pl.label)}</span>
              </button>
            `).join('')}
          </aside>

          <div class="explorer-main">
            <div class="explorer-content" id="exp-dropzone">
              ${items.length === 0 ? `<div class="empty-state">${esc(searchQuery ? t('noResults') : t('emptyFolder'))}</div>` : (
                viewMode === 'grid'
                  ? `<div class="file-grid">
                      ${items.map((n) => `
                        <button type="button" class="file-card ${selectedPath === n.path ? 'is-selected' : ''}" data-path="${esc(n.path)}" data-type="${n.type}">
                          <span class="file-card-icon">${iconForNode(n)}</span>
                          <span class="file-card-name">${esc(n.name)}</span>
                        </button>
                      `).join('')}
                    </div>`
                  : `<table class="file-list">
                      <thead><tr>
                        <th>${esc(t('colName'))}</th>
                        <th>${esc(t('colType'))}</th>
                        <th>${esc(t('colSize'))}</th>
                        <th>${esc(t('colModified'))}</th>
                      </tr></thead>
                      <tbody>
                        ${items.map((n) => `
                          <tr class="${selectedPath === n.path ? 'is-selected' : ''}" data-path="${esc(n.path)}" data-type="${n.type}">
                            <td>${iconForNode(n)} ${esc(n.name)}</td>
                            <td>${esc(n.type === 'dir' ? t('typeFolder') : t('typeFile'))}</td>
                            <td>${n.type === 'dir' ? '—' : esc(ShriI18n.formatBytes(n.size))}</td>
                            <td>${esc(new Date(n.updatedAt).toLocaleString())}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>`
              )}
            </div>
          </div>
        </div>

        <div class="app-statusbar">
          <span>${esc(t('itemsCount', { n: items.length }))}</span>
          <span>IndexedDB: ${esc(ShriVFS.DB_NAME)}</span>
        </div>
      `;

      // Bind navigation
      root.querySelectorAll('[data-nav], .crumb-btn').forEach((btn) => {
        btn.onclick = () => {
          cwd = btn.dataset.nav || btn.dataset.path;
          searchQuery = '';
          selectedPath = null;
          render();
        };
      });

      const upBtn = root.querySelector('#exp-up');
      upBtn.onclick = () => {
        cwd = ShriVFS.dirname(cwd);
        searchQuery = '';
        selectedPath = null;
        render();
      };

      const searchEl = root.querySelector('#exp-search');
      searchEl.addEventListener('input', () => {
        searchQuery = searchEl.value;
        render();
        setTimeout(() => {
          const next = root.querySelector('#exp-search');
          if (next) {
            next.focus();
            next.setSelectionRange(searchQuery.length, searchQuery.length);
          }
        }, 0);
      });

      root.querySelector('#exp-view').onclick = () => {
        viewMode = viewMode === 'grid' ? 'list' : 'grid';
        render();
      };
      root.querySelector('#exp-refresh').onclick = () => render();

      const openNode = async (path, type) => {
        if (type === 'dir') {
          cwd = path;
          searchQuery = '';
          selectedPath = null;
          render();
        } else if (path.toLowerCase().endsWith('.wasm')) {
          ShriWM.openApp('terminal', { tab: 'wasm', wasmPath: path });
        } else {
          ShriWM.openApp('editor', { path });
        }
      };

      root.querySelectorAll('.file-card, .file-list tbody tr').forEach((el) => {
        let lastTap = 0;
        el.addEventListener('click', (e) => {
          const p = el.dataset.path;
          const type = el.dataset.type;
          const now = Date.now();
          if (selectedPath === p && now - lastTap < 380) {
            openNode(p, type);
            return;
          }
          selectedPath = p;
          lastTap = now;
          render();
        });
        el.addEventListener('dblclick', () => openNode(el.dataset.path, el.dataset.type));
      });

      // Actions
      const bind = (sel, fn) => {
        const el = root.querySelector(sel);
        if (el) el.onclick = fn;
      };

      bind('#exp-new-folder', async () => {
        const name = await ShriWM.promptModal(t('newFolder'), t('promptFolderName'), 'NewFolder');
        if (!name) return;
        await ShriVFS.ensureDir(ShriVFS.joinPath(cwd, name), '/');
        ShriWM.toast(t('toastFolderCreated'));
        render();
      });

      bind('#exp-new-file', async () => {
        const name = await ShriWM.promptModal(t('newFile'), t('promptFileName'), 'notes.txt');
        if (!name) return;
        const path = ShriVFS.joinPath(cwd, name);
        await ShriVFS.writeFile(path, '', { mimeType: ShriVFS.guessMime(name) });
        ShriWM.toast(t('toastFileCreated'));
        selectedPath = path;
        render();
      });

      bind('#exp-rename', async () => {
        if (!selNode) return;
        const name = await ShriWM.promptModal(t('rename'), t('promptRename'), selNode.name);
        if (!name || name === selNode.name) return;
        const target = ShriVFS.joinPath(selNode.parent, name);
        await ShriVFS.move(selNode.path, target);
        selectedPath = target;
        render();
      });

      bind('#exp-copy', () => {
        if (!selNode) return;
        clipboard = { mode: 'copy', path: selNode.path };
        ShriWM.toast(`${t('copy')}: ${selNode.name}`);
        render();
      });

      bind('#exp-cut', () => {
        if (!selNode) return;
        clipboard = { mode: 'cut', path: selNode.path };
        ShriWM.toast(`${t('cut')}: ${selNode.name}`);
        render();
      });

      bind('#exp-paste', async () => {
        if (!clipboard) return;
        try {
          if (clipboard.mode === 'copy') {
            let dest = ShriVFS.joinPath(cwd, ShriVFS.basename(clipboard.path));
            if (await ShriVFS.stat(dest, '/')) {
              dest = ShriVFS.joinPath(cwd, `copy_${ShriVFS.basename(clipboard.path)}`);
            }
            await ShriVFS.copy(clipboard.path, dest, '/');
          } else {
            await ShriVFS.move(clipboard.path, cwd, { cwd: '/' });
            clipboard = null;
          }
          render();
        } catch (err) {
          ShriWM.toast(err.message);
        }
      });

      bind('#exp-delete', async () => {
        if (!selNode) return;
        if (inTrash) {
          await ShriVFS.removePermanent(selNode.path, '/');
        } else {
          await ShriVFS.moveToTrash(selNode.path, '/');
          ShriWM.toast(t('toastDeletedToTrash'));
        }
        selectedPath = null;
        render();
      });

      bind('#exp-restore', async () => {
        if (!selNode) return;
        await ShriVFS.restoreFromTrash(selNode.path);
        ShriWM.toast(t('toastRestored'));
        selectedPath = null;
        render();
      });

      bind('#exp-empty-trash', async () => {
        const ok = await ShriWM.confirmModal(t('emptyTrash'), t('confirmEmptyTrash'), true);
        if (!ok) return;
        await ShriVFS.emptyTrash();
        selectedPath = null;
        render();
      });

      bind('#exp-download', async () => {
        if (!selNode || selNode.type !== 'file') return;
        const bytes = await ShriVFS.readFileBytes(selNode.path, '/');
        if (bytes) ShriVFS.downloadHostFile(selNode.name, bytes, selNode.mimeType);
      });

      // Import host files
      const uploadInput = root.querySelector('#exp-upload-input');
      const importFiles = async (fileList) => {
        for (const f of Array.from(fileList)) {
          const buf = await f.arrayBuffer();
          const bytes = new Uint8Array(buf);
          const isText = /\.(txt|md|html|htm|css|js|json|py|svg|yml|yaml|csv|xml)$/i.test(f.name);
          if (isText) {
            await ShriVFS.writeFile(ShriVFS.joinPath(cwd, f.name), new TextDecoder().decode(bytes), {
              mimeType: f.type || ShriVFS.guessMime(f.name)
            });
          } else {
            await ShriVFS.writeFile(ShriVFS.joinPath(cwd, f.name), bytes, {
              mimeType: f.type || ShriVFS.guessMime(f.name)
            });
          }
        }
        if (fileList.length) ShriWM.toast(`${t('toastImported')} (${fileList.length})`);
        render();
      };

      bind('#exp-import', () => {
        uploadInput.value = '';
        uploadInput.click();
      });
      if (uploadInput) {
        uploadInput.onchange = () => importFiles(uploadInput.files);
      }

      bind('#exp-export-snap', () => ShriWM.triggerGlobalSnapshotExport());
      bind('#exp-import-snap', () => ShriWM.triggerGlobalSnapshotImport());

      // Drag & Drop import
      const dz = root.querySelector('#exp-dropzone');
      dz.addEventListener('dragover', (e) => {
        e.preventDefault();
        dz.classList.add('is-dragover');
      });
      dz.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
      dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('is-dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          importFiles(e.dataTransfer.files);
        }
      });
    };

    const unsub = ShriVFS.onChange(() => render());
    render();

    return {
      onLangChange: () => render(),
      onArgs: (a) => {
        if (a && a.path) { cwd = a.path; searchQuery = ''; selectedPath = null; render(); }
      },
      onClose: () => unsub()
    };
  }

  ShriWM.registerApp({
    id: 'explorer',
    titleKey: 'appExplorer',
    icon: '📁',
    width: 820,
    height: 540,
    mount: mountExplorer
  });
})();
