/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  function detectLang(filename) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (ext === 'html' || ext === 'htm' || ext === 'xml' || ext === 'svg') return 'html';
    if (ext === 'css') return 'css';
    if (ext === 'js' || ext === 'mjs' || ext === 'ts') return 'js';
    if (ext === 'json') return 'json';
    if (ext === 'md') return 'md';
    if (ext === 'py') return 'py';
    return 'txt';
  }

  function highlight(code, lang) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = esc(code);

    if (lang === 'html') {
      html = html
        .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
        .replace(/(&lt;\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?&gt;)/g, (_, open, tag, attrs, close) => {
          const coloredAttrs = attrs.replace(/([a-zA-Z-:]+)(=)("[^"]*"|'[^']*')/g,
            '<span class="tok-attr">$1</span>$2<span class="tok-str">$3</span>');
          return `${open}<span class="tok-tag">${tag}</span>${coloredAttrs}${close}`;
        });
    } else if (lang === 'css') {
      html = html
        .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>')
        .replace(/([a-zA-Z-]+)(?=\s*:)/g, '<span class="tok-key">$1</span>')
        .replace(/("[^"]*"|'[^']*')/g, '<span class="tok-str">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms)?)\b/g, '<span class="tok-num">$1</span>');
    } else if (lang === 'js') {
      html = html
        .replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="tok-com">$1</span>')
        .replace(/("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|`[^`]*`)/g, '<span class="tok-str">$1</span>')
        .replace(/\b(const|let|var|function|return|if|else|for|while|switch|case|break|async|await|try|catch|new|class|import|export|from|true|false|null|undefined)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    } else if (lang === 'json') {
      html = html
        .replace(/("[^"]*")(\s*:)/g, '<span class="tok-key">$1</span>$2')
        .replace(/(:\s*)("[^"]*")/g, '$1<span class="tok-str">$2</span>')
        .replace(/\b(true|false|null|-?\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    } else if (lang === 'py') {
      html = html
        .replace(/(#[^\n]*)/g, '<span class="tok-com">$1</span>')
        .replace(/("[^"]*"|'[^']*')/g, '<span class="tok-str">$1</span>')
        .replace(/\b(def|class|import|from|return|if|elif|else|for|while|in|and|or|not|True|False|None|try|except|with|as|pass|break|continue|lambda)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    } else if (lang === 'md') {
      html = html
        .replace(/^(#{1,6}\s+.*)$/gm, '<span class="tok-tag">$1</span>')
        .replace(/(`[^`]+`)/g, '<span class="tok-key">$1</span>')
        .replace(/(\*\*[^*]+\*\*)/g, '<span class="tok-kw">$1</span>');
    }
    return html + '\n';
  }

  function mountEditor(root, ctx) {
    const t = ShriI18n.t;
    const esc = ShriWM.escapeHtml;
    let tabCounter = 1;
    let tabs = [];
    let activeId = null;
    let showPreview = false;
    let wordWrap = false;
    let fontSize = 14;

    function createTab({ name, path = null, content = '' }) {
      const id = `ed_tab_${tabCounter++}`;
      tabs.push({ id, name: name || t('edNewTab'), path, content, dirty: false, lang: detectLang(name || '') });
      activeId = id;
    }

    function getActive() {
      return tabs.find((tb) => tb.id === activeId) || tabs[0];
    }

    async function openVfsPath(path) {
      const existing = tabs.find((tb) => tb.path === path);
      if (existing) {
        activeId = existing.id;
        render();
        return;
      }
      const txt = await ShriVFS.readFileText(path, '/');
      if (txt === null) { ShriWM.toast(`Not found: ${path}`); return; }
      const name = ShriVFS.basename(path);
      createTab({ name, path, content: txt });
      render();
    }

    async function saveActive(saveAs = false) {
      const tab = getActive();
      if (!tab) return;
      let target = tab.path;
      if (!target || saveAs) {
        const defaultName = target || `/home/user/Documents/${tab.name}`;
        const p = await ShriWM.promptModal(t('edSaveAs'), t('promptFileName'), defaultName);
        if (!p) return;
        target = ShriVFS.normalizePath(p, '/home/user/Documents');
      }
      await ShriVFS.writeFile(target, tab.content, { mimeType: ShriVFS.guessMime(target) });
      tab.path = target;
      tab.name = ShriVFS.basename(target);
      tab.lang = detectLang(tab.name);
      tab.dirty = false;
      ShriWM.toast(t('edSavedToast', { p: target }));
      render();
    }

    function openPicker() {
      ShriVFS.search('').then((nodes) => {
        const files = nodes.filter((n) => n.type === 'file' && !n.name.endsWith('.wasm'));
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;max-height:300px;overflow:auto;';
        files.forEach((f) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.style.justifyContent = 'flex-start';
          btn.textContent = `📄 ${f.path}`;
          btn.onclick = () => {
            close();
            openVfsPath(f.path);
          };
          wrap.appendChild(btn);
        });
        const close = ShriWM.openModal({ title: t('edSelectFile'), bodyEl: wrap, buttons: [{ label: t('cancel') }] });
      });
    }

    function updateGutterAndHighlight() {
      const tab = getActive();
      const ta = root.querySelector('#ed-textarea');
      const hi = root.querySelector('#ed-highlight');
      const gut = root.querySelector('#ed-gutter');
      if (!tab || !ta || !hi || !gut) return;
      const lines = tab.content.split('\n').length;
      gut.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
      hi.innerHTML = highlight(tab.content, tab.lang);
      const pos = ta.selectionStart || 0;
      const before = tab.content.slice(0, pos).split('\n');
      const lc = root.querySelector('#ed-linecol');
      if (lc) lc.textContent = t('edLineCol', { l: before.length, c: before[before.length - 1].length + 1 });
      if (showPreview) updatePreview();
    }

    function updatePreview() {
      const tab = getActive();
      const frame = root.querySelector('#ed-preview-frame');
      if (!tab || !frame) return;
      if (tab.lang === 'html') {
        frame.srcdoc = tab.content;
      } else if (tab.lang === 'css') {
        frame.srcdoc = `<style>${tab.content}</style><div style="padding:20px;font-family:sans-serif"><h3>CSS Live Preview</h3><p>Edit styles to preview live.</p><button>Sample Button</button></div>`;
      } else if (tab.lang === 'js') {
        frame.srcdoc = `<body style="font-family:monospace;padding:16px"><h4>JS Output:</h4><pre id="o"></pre><script>const log=(...a)=>document.getElementById('o').textContent+=a.join(' ')+'\\n';try{${tab.content}}catch(e){log('Error:',e.message)}<\/script></body>`;
      } else {
        frame.srcdoc = `<pre style="padding:16px;font-family:system-ui,sans-serif;white-space:pre-wrap">${esc(tab.content)}</pre>`;
      }
    }

    function render() {
      const tab = getActive();
      ctx.setTitleSuffix(tab ? `${tab.name}${tab.dirty ? ' *' : ''}` : '');

      root.innerHTML = `
        <div class="tab-bar">
          ${tabs.map((tb) => `
            <div class="tab-btn ${tb.id === activeId ? 'is-active' : ''}" data-tab-id="${tb.id}" role="tab">
              <span>${esc(tb.name)}${tb.dirty ? ' *' : ''}</span>
              ${tabs.length > 1 ? `<button type="button" class="tab-close" data-close-tab="${tb.id}" aria-label="Close tab">×</button>` : ''}
            </div>
          `).join('')}
          <button type="button" class="tab-btn" id="ed-add-tab" title="New Tab">+</button>
        </div>

        <div class="app-toolbar">
          <button type="button" class="btn btn-sm" id="ed-open">📂 ${esc(t('edOpen'))}</button>
          <button type="button" class="btn btn-sm btn-primary" id="ed-save">💾 ${esc(t('edSave'))}</button>
          <button type="button" class="btn btn-sm" id="ed-saveas">📝 ${esc(t('edSaveAs'))}</button>
          <button type="button" class="btn btn-sm ${showPreview ? 'btn-primary' : ''}" id="ed-preview">👁 ${esc(t('edPreview'))}</button>
          <button type="button" class="btn btn-sm ${wordWrap ? 'btn-primary' : ''}" id="ed-wrap">↩ ${esc(t('edWrap'))}</button>
          <select class="select" id="ed-lang" style="height:28px;font-size:0.78rem">
            ${['txt', 'html', 'css', 'js', 'json', 'md', 'py'].map((l) => `
              <option value="${l}" ${tab && tab.lang === l ? 'selected' : ''}>${l.toUpperCase()}</option>
            `).join('')}
          </select>
          <span style="flex:1"></span>
          <button type="button" class="btn btn-sm" id="ed-font-dec">A−</button>
          <button type="button" class="btn btn-sm" id="ed-font-inc">A+</button>
        </div>

        <div class="editor-workspace ${showPreview ? 'show-preview' : ''} ${wordWrap ? 'is-wrap' : ''}">
          <div class="editor-code-wrap" style="font-size:${fontSize}px">
            <div class="editor-gutter" id="ed-gutter">1</div>
            <div class="editor-stack" id="ed-stack">
              <pre class="editor-highlight" id="ed-highlight" aria-hidden="true"></pre>
              <textarea class="editor-textarea" id="ed-textarea" spellcheck="false" autocomplete="off"></textarea>
            </div>
          </div>
          ${showPreview ? `
            <div class="editor-preview-wrap">
              <div class="editor-preview-header">
                <span>${esc(t('edPreview'))} (Sandboxed)</span>
                <button type="button" class="btn btn-sm" id="ed-refresh-preview">↻</button>
              </div>
              <iframe id="ed-preview-frame" class="editor-preview-frame" sandbox="allow-scripts" title="Live preview"></iframe>
            </div>
          ` : ''}
        </div>

        <div class="app-statusbar">
          <span id="ed-path-label">${esc(tab && tab.path ? tab.path : t('edNewTab'))}</span>
          <span id="ed-linecol"></span>
        </div>
      `;

      const ta = root.querySelector('#ed-textarea');
      if (tab && ta) {
        ta.value = tab.content;
        updateGutterAndHighlight();
        ta.addEventListener('input', () => {
          tab.content = ta.value;
          tab.dirty = true;
          ctx.setTitleSuffix(`${tab.name} *`);
          updateGutterAndHighlight();
        });
        ta.addEventListener('click', updateGutterAndHighlight);
        ta.addEventListener('keyup', updateGutterAndHighlight);
        ta.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            saveActive(false);
          } else if (e.key === 'Tab') {
            e.preventDefault();
            const s = ta.selectionStart;
            const end = ta.selectionEnd;
            ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(end);
            ta.selectionStart = ta.selectionEnd = s + 2;
            tab.content = ta.value;
            tab.dirty = true;
            updateGutterAndHighlight();
          }
        });
        const stack = root.querySelector('#ed-stack');
        const gut = root.querySelector('#ed-gutter');
        stack.addEventListener('scroll', () => { gut.scrollTop = stack.scrollTop; });
      }

      root.querySelectorAll('[data-tab-id]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.dataset.closeTab) return;
          activeId = el.dataset.tabId;
          render();
        });
      });

      root.querySelectorAll('[data-close-tab]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const cid = btn.dataset.closeTab;
          tabs = tabs.filter((tb) => tb.id !== cid);
          if (activeId === cid) activeId = tabs[0] ? tabs[0].id : null;
          render();
        });
      });

      root.querySelector('#ed-add-tab').onclick = () => {
        createTab({ name: `${t('edNewTab')}.txt`, content: '' });
        render();
      };
      root.querySelector('#ed-open').onclick = openPicker;
      root.querySelector('#ed-save').onclick = () => saveActive(false);
      root.querySelector('#ed-saveas').onclick = () => saveActive(true);
      root.querySelector('#ed-preview').onclick = () => { showPreview = !showPreview; render(); };
      root.querySelector('#ed-wrap').onclick = () => { wordWrap = !wordWrap; render(); };
      root.querySelector('#ed-lang').onchange = (e) => {
        if (tab) { tab.lang = e.target.value; updateGutterAndHighlight(); }
      };
      root.querySelector('#ed-font-dec').onclick = () => { fontSize = Math.max(11, fontSize - 1); render(); };
      root.querySelector('#ed-font-inc').onclick = () => { fontSize = Math.min(24, fontSize + 1); render(); };
      const rp = root.querySelector('#ed-refresh-preview');
      if (rp) rp.onclick = updatePreview;
    }

    if (ctx.args && ctx.args.path) {
      createTab({ name: ShriVFS.basename(ctx.args.path), path: ctx.args.path, content: '' });
      render();
      ShriVFS.readFileText(ctx.args.path, '/').then((txt) => {
        const tb = getActive();
        if (tb && txt !== null) {
          tb.content = txt;
          render();
        }
      });
    } else {
      createTab({ name: 'Welcome.txt', path: '/home/user/Documents/Welcome.txt', content: '' });
      render();
      ShriVFS.readFileText('/home/user/Projects/hello-shri/index.html', '/').then((txt) => {
        if (txt !== null) {
          tabs[0] = {
            id: tabs[0].id,
            name: 'index.html',
            path: '/home/user/Projects/hello-shri/index.html',
            content: txt,
            dirty: false,
            lang: 'html'
          };
          render();
        }
      });
    }

    return {
      onLangChange: () => render(),
      onArgs: (a) => { if (a && a.path) openVfsPath(a.path); }
    };
  }

  ShriWM.registerApp({
    id: 'editor',
    titleKey: 'appEditor',
    icon: '📝',
    width: 860,
    height: 560,
    mount: mountEditor
  });
})();
