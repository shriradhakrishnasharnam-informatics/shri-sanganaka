/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  const DB_NAME = 'SRK_Sanganaka_FS';
  const DB_VERSION = 1;
  const STORE = 'nodes';
  const HOME = '/home/user';
  const TRASH = '/home/user/Trash';

  const changeListeners = new Set();
  let dbPromise = null;
  let memoryFallback = null; // Used only if IndexedDB is blocked in strict private mode

  function emitChange(detail) {
    changeListeners.forEach((fn) => {
      try { fn(detail); } catch (err) { console.error('VFS listener error:', err); }
    });
  }

  function normalizePath(p, cwd = HOME) {
    if (!p || typeof p !== 'string') return '/';
    let raw = p.trim();
    if (raw === '~') return HOME;
    if (raw.startsWith('~/')) raw = HOME + raw.slice(1);
    if (!raw.startsWith('/')) raw = `${cwd.replace(/\/+$/, '')}/${raw}`;
    const parts = [];
    for (const seg of raw.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return '/' + parts.join('/');
  }

  function dirname(p) {
    const n = normalizePath(p, '/');
    if (n === '/') return '/';
    const idx = n.lastIndexOf('/');
    return idx <= 0 ? '/' : n.slice(0, idx);
  }

  function basename(p) {
    const n = normalizePath(p, '/');
    if (n === '/') return '/';
    return n.slice(n.lastIndexOf('/') + 1);
  }

  function joinPath(dir, name) {
    return normalizePath(`${dir}/${name}`, '/');
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, arr.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64 || '');
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function guessMime(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    const map = {
      txt: 'text/plain',
      md: 'text/markdown',
      html: 'text/html',
      htm: 'text/html',
      css: 'text/css',
      js: 'application/javascript',
      json: 'application/json',
      py: 'text/x-python',
      svg: 'image/svg+xml',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      wasm: 'application/wasm',
      yml: 'text/yaml',
      yaml: 'text/yaml'
    };
    return map[ext] || 'application/octet-stream';
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!('indexedDB' in window)) {
        memoryFallback = new Map();
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, { keyPath: 'path' });
            store.createIndex('parent', 'parent', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('IndexedDB unavailable, using in-memory VFS fallback');
          memoryFallback = new Map();
          resolve(null);
        };
      } catch (err) {
        memoryFallback = new Map();
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function idbGet(path) {
    const db = await openDB();
    if (!db) return memoryFallback.get(path) || null;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(path);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(node) {
    const db = await openDB();
    if (!db) { memoryFallback.set(node.path, node); return node; }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(node);
      tx.oncomplete = () => resolve(node);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(path) {
    const db = await openDB();
    if (!db) { memoryFallback.delete(path); return; }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(path);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbAll() {
    const db = await openDB();
    if (!db) return Array.from(memoryFallback.values());
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbClear() {
    const db = await openDB();
    if (!db) { memoryFallback.clear(); return; }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function seedDefaults() {
    const now = Date.now();
    const dirs = [
      '/',
      '/home',
      '/home/user',
      '/home/user/Desktop',
      '/home/user/Documents',
      '/home/user/Downloads',
      '/home/user/Projects',
      '/home/user/Projects/hello-shri',
      '/home/user/Projects/wasm',
      '/home/user/Trash'
    ];
    for (const d of dirs) {
      await idbPut({
        path: d,
        name: d === '/' ? '/' : basename(d),
        parent: d === '/' ? null : dirname(d),
        type: 'dir',
        content: '',
        isBinary: false,
        mimeType: 'inode/directory',
        size: 0,
        createdAt: now,
        updatedAt: now
      });
    }

    const welcomeText = [
      '================================================================',
      '  Welcome to Shri Sanganaka (श्री सङ्गणक | श्री सङ्गणकः)',
      '================================================================',
      '',
      '[English]',
      'Your 100% offline, persistent personal computer running inside',
      'the browser with IndexedDB (SRK_Sanganaka_FS) and WebAssembly.',
      'Zero ads, zero trackers, zero login walls.',
      'Export/Import your entire PC snapshot anytime as .sanganaka.json.',
      '',
      '[हिन्दी]',
      'यह आपका 100% ऑफ़लाइन, स्थायी व्यक्तिगत संगणक है जो ब्राउज़र में',
      'IndexedDB (SRK_Sanganaka_FS) और WebAssembly के साथ चलता है।',
      'शून्य विज्ञापन, शून्य ट्रैकर, शून्य लॉगिन दीवार।',
      'कभी भी अपना संपूर्ण पीसी स्नैपशॉट .sanganaka.json के रूप में सहेजें।',
      '',
      '[संस्कृतम्]',
      'एषः भवतः १००% ऑफ़लाइन-स्थिरः वैयक्तिकः संगणकः यः ब्राउज़र-मध्ये',
      'IndexedDB (SRK_Sanganaka_FS) तथा WebAssembly द्वारा प्रचलति।',
      'शून्यं विज्ञापनम्, शून्यः अनुचरः, शून्यं प्रवेशद्वारम्।',
      '',
      '— A Shriradhakrishnasharnam Informatics Initiative',
      '— श्रीराधाकृष्णशरणम् इन्फॉर्मेटिक्स का एक उपक्रम',
      '— श्रीराधाकृष्णशरणम् इन्फॉर्मेटिक्स इत्यस्य उपक्रमः',
      'Source (GNU AGPLv3): https://github.com/Shriradhakrishnasharnam-Informatics/shri-sanganaka'
    ].join('\n');

    await writeFile('/home/user/Documents/Welcome.txt', welcomeText, { mimeType: 'text/plain', silent: true });
    await writeFile('/home/user/Desktop/Welcome.txt', welcomeText, { mimeType: 'text/plain', silent: true });

    const sampleHtml = [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="UTF-8" />',
      '  <title>Hello Shri Sanganaka</title>',
      '  <style>',
      '    body { font-family: system-ui, sans-serif; padding: 28px; background: #fff8ee; color: #2b1d14; }',
      '    h1 { color: #d84315; margin-bottom: 6px; }',
      '    button { background: #d84315; color: #fff8e1; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; }',
      '  </style>',
      '</head>',
      '<body>',
      '  <h1>श्री सङ्गणक • Hello World!</h1>',
      '  <p>Edit this file in <strong>Code &amp; Text Studio</strong> and click <em>Live Preview</em>.</p>',
      '  <button onclick="document.getElementById(\'out\').textContent = \'Time: \' + new Date().toLocaleTimeString()">Check Clock</button>',
      '  <p id="out"></p>',
      '</body>',
      '</html>'
    ].join('\n');
    await writeFile('/home/user/Projects/hello-shri/index.html', sampleHtml, { mimeType: 'text/html', silent: true });

    const sampleReadme = '# Hello Shri Project\n\nEdit `index.html` or run `.wasm` binaries from `/home/user/Projects/wasm/` in **Shri Terminal & WASM**.\n';
    await writeFile('/home/user/Projects/hello-shri/README.md', sampleReadme, { mimeType: 'text/markdown', silent: true });

    // Seed real offline WebAssembly binaries into /home/user/Projects/wasm/
    if (window.ShriWasmDemos) {
      const demos = window.ShriWasmDemos.getDemos();
      for (const [filename, info] of Object.entries(demos)) {
        await writeFile(`/home/user/Projects/wasm/${filename}`, info.bytes, {
          mimeType: 'application/wasm',
          silent: true
        });
      }
    }
  }

  async function init() {
    await openDB();
    const root = await idbGet('/');
    if (!root) {
      await seedDefaults();
    }
    emitChange({ type: 'init' });
  }

  async function stat(p, cwd = HOME) {
    return idbGet(normalizePath(p, cwd));
  }

  async function list(dirPath = HOME, cwd = HOME) {
    const dir = normalizePath(dirPath, cwd);
    const all = await idbAll();
    const items = all.filter((n) => n.parent === dir);
    items.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return items;
  }

  async function ensureDir(p, cwd = HOME) {
    const target = normalizePath(p, cwd);
    if (target === '/') return idbGet('/');
    const existing = await idbGet(target);
    if (existing) return existing;
    const parent = dirname(target);
    await ensureDir(parent, '/');
    const now = Date.now();
    const node = {
      path: target,
      name: basename(target),
      parent,
      type: 'dir',
      content: '',
      isBinary: false,
      mimeType: 'inode/directory',
      size: 0,
      createdAt: now,
      updatedAt: now
    };
    await idbPut(node);
    emitChange({ type: 'mkdir', path: target });
    return node;
  }

  async function writeFile(p, content, opts = {}) {
    const target = normalizePath(p, opts.cwd || HOME);
    const parent = dirname(target);
    await ensureDir(parent, '/');
    const existing = await idbGet(target);
    const now = Date.now();
    let isBinary = false;
    let storedContent = '';
    let size = 0;

    if (content instanceof Uint8Array || content instanceof ArrayBuffer) {
      const bytes = content instanceof Uint8Array ? content : new Uint8Array(content);
      isBinary = true;
      storedContent = bytesToBase64(bytes);
      size = bytes.byteLength;
    } else if (opts.isBinary) {
      isBinary = true;
      storedContent = String(content || '');
      size = Math.floor((storedContent.length * 3) / 4);
    } else {
      storedContent = String(content ?? '');
      size = new TextEncoder().encode(storedContent).length;
    }

    const node = {
      path: target,
      name: basename(target),
      parent,
      type: 'file',
      content: storedContent,
      isBinary,
      mimeType: opts.mimeType || guessMime(basename(target)),
      size,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };
    await idbPut(node);
    if (!opts.silent) emitChange({ type: 'write', path: target });
    return node;
  }

  async function readFile(p, cwd = HOME) {
    const node = await stat(p, cwd);
    if (!node || node.type !== 'file') return null;
    return node;
  }

  async function readFileText(p, cwd = HOME) {
    const node = await readFile(p, cwd);
    if (!node) return null;
    if (node.isBinary) {
      return new TextDecoder().decode(base64ToBytes(node.content));
    }
    return node.content;
  }

  async function readFileBytes(p, cwd = HOME) {
    const node = await readFile(p, cwd);
    if (!node) return null;
    if (node.isBinary) return base64ToBytes(node.content);
    return new TextEncoder().encode(node.content || '');
  }

  async function getSubtree(rootPath) {
    const n = normalizePath(rootPath, '/');
    const all = await idbAll();
    const prefix = n === '/' ? '/' : n + '/';
    return all.filter((item) => item.path === n || item.path.startsWith(prefix));
  }

  async function removePermanent(p, cwd = HOME) {
    const target = normalizePath(p, cwd);
    if (target === '/' || target === HOME || target === TRASH) return false;
    const sub = await getSubtree(target);
    for (const item of sub) {
      await idbDelete(item.path);
    }
    emitChange({ type: 'delete', path: target });
    return sub.length > 0;
  }

  async function moveToTrash(p, cwd = HOME) {
    const target = normalizePath(p, cwd);
    if (target === '/' || target === HOME || target === TRASH) return false;
    if (target.startsWith(TRASH + '/')) {
      return removePermanent(target, '/');
    }
    const node = await stat(target, '/');
    if (!node) return false;
    await ensureDir(TRASH, '/');
    let destName = node.name;
    let destPath = joinPath(TRASH, destName);
    let i = 1;
    while (await stat(destPath, '/')) {
      const dot = node.name.lastIndexOf('.');
      destName = dot > 0 && node.type === 'file'
        ? `${node.name.slice(0, dot)}_${i}${node.name.slice(dot)}`
        : `${node.name}_${i}`;
      destPath = joinPath(TRASH, destName);
      i++;
    }
    await move(target, destPath, { trashedFrom: target });
    return true;
  }

  async function restoreFromTrash(p) {
    const target = normalizePath(p, '/');
    if (!target.startsWith(TRASH + '/')) return false;
    const node = await stat(target, '/');
    if (!node) return false;
    let restorePath = node.trashedFrom || joinPath('/home/user/Documents', node.name);
    if (restorePath.startsWith(TRASH)) restorePath = joinPath('/home/user/Documents', node.name);
    await ensureDir(dirname(restorePath), '/');
    let finalPath = restorePath;
    if (await stat(finalPath, '/')) {
      finalPath = joinPath(dirname(restorePath), `restored_${Date.now().toString().slice(-4)}_${basename(restorePath)}`);
    }
    await move(target, finalPath, { clearTrashMeta: true });
    return finalPath;
  }

  async function emptyTrash() {
    const items = await list(TRASH, '/');
    for (const item of items) {
      await removePermanent(item.path, '/');
    }
    emitChange({ type: 'empty-trash' });
  }

  async function copy(src, dst, cwd = HOME) {
    const s = normalizePath(src, cwd);
    let d = normalizePath(dst, cwd);
    const srcNode = await stat(s, '/');
    if (!srcNode) throw new Error(`Not found: ${s}`);
    const dstNode = await stat(d, '/');
    if (dstNode && dstNode.type === 'dir') {
      d = joinPath(d, srcNode.name);
    }
    if (d === s || d.startsWith(s + '/')) {
      throw new Error('Cannot copy a folder into itself');
    }
    const sub = await getSubtree(s);
    const now = Date.now();
    await ensureDir(dirname(d), '/');
    for (const item of sub) {
      const rel = item.path.slice(s.length);
      const newPath = normalizePath(d + rel, '/');
      await idbPut({
        ...item,
        path: newPath,
        name: basename(newPath),
        parent: dirname(newPath),
        createdAt: now,
        updatedAt: now
      });
    }
    emitChange({ type: 'copy', from: s, to: d });
    return d;
  }

  async function move(src, dst, opts = {}) {
    const s = normalizePath(src, opts.cwd || HOME);
    let d = normalizePath(dst, opts.cwd || HOME);
    const srcNode = await stat(s, '/');
    if (!srcNode) throw new Error(`Not found: ${s}`);
    const dstNode = await stat(d, '/');
    if (dstNode && dstNode.type === 'dir') {
      d = joinPath(d, srcNode.name);
    }
    if (d === s) return d;
    if (d.startsWith(s + '/')) {
      throw new Error('Cannot move a folder into itself');
    }
    const sub = await getSubtree(s);
    await ensureDir(dirname(d), '/');
    const now = Date.now();
    for (const item of sub) {
      const rel = item.path.slice(s.length);
      const newPath = normalizePath(d + rel, '/');
      const next = {
        ...item,
        path: newPath,
        name: basename(newPath),
        parent: dirname(newPath),
        updatedAt: now
      };
      if (item.path === s && opts.trashedFrom) next.trashedFrom = opts.trashedFrom;
      if (opts.clearTrashMeta) delete next.trashedFrom;
      await idbPut(next);
      await idbDelete(item.path);
    }
    emitChange({ type: 'move', from: s, to: d });
    return d;
  }

  async function search(query) {
    const q = (query || '').trim().toLowerCase();
    const all = await idbAll();
    if (!q) return all.filter((n) => n.path.startsWith(HOME + '/') && n.path !== TRASH);
    return all.filter((n) => {
      if (n.path === '/') return false;
      if (n.name.toLowerCase().includes(q)) return true;
      if (n.path.toLowerCase().includes(q)) return true;
      return false;
    }).sort((a, b) => a.path.localeCompare(b.path));
  }

  async function getAllNodes() {
    return idbAll();
  }

  async function exportSnapshot() {
    const nodes = await idbAll();
    return {
      format: 'shri-sanganaka-snapshot',
      version: 1,
      dbName: DB_NAME,
      exportedAt: new Date().toISOString(),
      nodes
    };
  }

  async function importSnapshot(snapshot) {
    if (!snapshot || snapshot.format !== 'shri-sanganaka-snapshot' || !Array.isArray(snapshot.nodes)) {
      throw new Error('Invalid snapshot format');
    }
    await idbClear();
    for (const node of snapshot.nodes) {
      if (node && typeof node.path === 'string') {
        await idbPut(node);
      }
    }
    if (!(await idbGet('/'))) {
      await seedDefaults();
    }
    emitChange({ type: 'import-snapshot' });
  }

  async function resetDisk() {
    await idbClear();
    await seedDefaults();
    emitChange({ type: 'reset' });
  }

  async function getStorageInfo() {
    const all = await idbAll();
    const fileCount = all.filter((n) => n.type === 'file').length;
    const dirCount = all.filter((n) => n.type === 'dir').length;
    const totalBytes = all.reduce((sum, n) => sum + (Number(n.size) || 0), 0);
    let quota = 0;
    let usage = 0;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quota = est.quota || 0;
        usage = est.usage || 0;
      } catch (_) {}
    }
    return {
      dbName: DB_NAME,
      usingFallback: Boolean(memoryFallback),
      nodesCount: all.length,
      fileCount,
      dirCount,
      totalBytes,
      quota,
      usage
    };
  }

  function downloadHostFile(filename, data, mimeType) {
    const blob = data instanceof Blob
      ? data
      : new Blob([data], { type: mimeType || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  window.ShriVFS = {
    DB_NAME,
    HOME,
    TRASH,
    init,
    normalizePath,
    dirname,
    basename,
    joinPath,
    guessMime,
    bytesToBase64,
    base64ToBytes,
    stat,
    list,
    ensureDir,
    writeFile,
    readFile,
    readFileText,
    readFileBytes,
    removePermanent,
    moveToTrash,
    restoreFromTrash,
    emptyTrash,
    copy,
    move,
    search,
    getAllNodes,
    exportSnapshot,
    importSnapshot,
    resetDisk,
    getStorageInfo,
    downloadHostFile,
    onChange: (fn) => { changeListeners.add(fn); return () => changeListeners.delete(fn); }
  };
})();
