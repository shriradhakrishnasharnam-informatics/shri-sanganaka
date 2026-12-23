/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  // Safe recursive-descent arithmetic evaluator for `calc` (no eval)
  function safeCalc(expr) {
    const clean = expr.replace(/\s+/g, '');
    if (!/^[0-9+\-*/().%^]+$/.test(clean)) {
      throw new Error('Only numbers and + - * / % ^ ( ) are allowed');
    }
    let pos = 0;
    const peek = () => clean[pos];
    const consume = () => clean[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = consume();
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePow();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const op = consume();
        const right = parsePow();
        if (op === '*') left *= right;
        else if (op === '/') left /= right;
        else left %= right;
      }
      return left;
    }

    function parsePow() {
      let base = parsePrimary();
      if (peek() === '^') {
        consume();
        base = Math.pow(base, parsePow());
      }
      return base;
    }

    function parsePrimary() {
      if (peek() === '-') { consume(); return -parsePrimary(); }
      if (peek() === '+') { consume(); return parsePrimary(); }
      if (peek() === '(') {
        consume();
        const val = parseExpr();
        if (consume() !== ')') throw new Error('Unmatched parenthesis');
        return val;
      }
      const start = pos;
      while (pos < clean.length && /[0-9.]/.test(clean[pos])) pos++;
      if (pos === start) throw new Error('Expected number');
      return Number(clean.slice(start, pos));
    }

    const res = parseExpr();
    if (pos !== clean.length || !Number.isFinite(res)) throw new Error('Invalid expression');
    return res;
  }

  function tokenize(line) {
    const tokens = [];
    let cur = '';
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === quote) quote = null;
        else cur += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (/\s/.test(ch)) {
        if (cur) { tokens.push(cur); cur = ''; }
      } else {
        cur += ch;
      }
    }
    if (cur) tokens.push(cur);
    return tokens;
  }

  function formatHexDump(bytes, maxBytes = 128) {
    const slice = bytes.slice(0, maxBytes);
    const lines = [];
    for (let i = 0; i < slice.length; i += 16) {
      const addr = i.toString(16).padStart(4, '0');
      const chunk = slice.slice(i, i + 16);
      const hex = Array.from(chunk).map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = Array.from(chunk).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      lines.push(`${addr}  ${hex}  |${ascii}|`);
    }
    if (bytes.byteLength >= 64) {
      const i32 = new Int32Array(bytes.buffer, bytes.byteOffset, 16);
      lines.push('');
      lines.push('Int32[0..15]: ' + Array.from(i32).join(', '));
    }
    return lines.join('\n');
  }

  function mountTerminal(root, ctx) {
    const t = ShriI18n.t;
    const esc = ShriWM.escapeHtml;
    let activeTab = (ctx.args && ctx.args.tab) || 'terminal';
    let cwd = (ctx.args && ctx.args.cwd) || ShriVFS.HOME;
    const history = [];
    let histIdx = -1;
    let termLines = [{ text: t('termWelcome'), cls: 'term-info' }];

    // WASM state
    let wasmSource = 'add_mul.wasm';
    let customWasmBytes = null;
    let customWasmName = '';
    let activeWasmInstance = null;
    let activeWasmExports = [];
    let wasmStdout = t('wasmReady');
    let wasmMemDump = '—';
    let selectedFn = 'factorial';
    let argA = '10';
    let argB = '7';

    const COMMANDS = [
      'help', 'ls', 'cd', 'pwd', 'mkdir', 'touch', 'cat', 'echo', 'rm', 'cp', 'mv',
      'find', 'grep', 'clear', 'date', 'whoami', 'uname', 'sysinfo', 'calc', 'js', 'wasm-info'
    ];

    function appendLine(text, cls = '') {
      termLines.push({ text: String(text), cls });
      if (termLines.length > 500) termLines = termLines.slice(-400);
      const out = root.querySelector('#term-output');
      if (out) {
        const div = document.createElement('div');
        div.className = `term-line ${cls}`;
        div.textContent = String(text);
        out.appendChild(div);
        out.scrollTop = out.scrollHeight;
      }
    }

    async function runCommand(raw) {
      const line = raw.trim();
      appendLine(`user@shri:${cwd}$ ${raw}`, 'term-prompt-text');
      if (!line) return;
      history.push(raw);
      histIdx = history.length;

      // Support echo ... > file and echo ... >> file
      const redirMatch = line.match(/^echo\s+(.+?)\s*(>>|>)\s*(\S+)\s*$/);
      if (redirMatch) {
        let text = redirMatch[1].trim();
        if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
          text = text.slice(1, -1);
        }
        const op = redirMatch[2];
        const filePath = ShriVFS.normalizePath(redirMatch[3], cwd);
        if (op === '>>') {
          const prev = (await ShriVFS.readFileText(filePath, '/')) || '';
          await ShriVFS.writeFile(filePath, prev ? `${prev}\n${text}` : text);
        } else {
          await ShriVFS.writeFile(filePath, text);
        }
        appendLine(`Wrote to ${filePath}`, 'term-ok');
        return;
      }

      const args = tokenize(line);
      const cmd = args[0];

      try {
        switch (cmd) {
          case 'help':
            appendLine(t('termHelp'), 'term-info');
            break;

          case 'clear':
            termLines = [];
            const out = root.querySelector('#term-output');
            if (out) out.innerHTML = '';
            break;

          case 'pwd':
            appendLine(cwd);
            break;

          case 'whoami':
            appendLine('user (shri-sanganaka-local)');
            break;

          case 'uname':
            appendLine('ShriSanganakaOS 1.0.0 WebAssembly/PWA (IndexedDB SRK_Sanganaka_FS)');
            break;

          case 'date': {
            const d = ShriI18n.formatDateTime(new Date());
            appendLine(`${d.date} ${d.time} (${new Date().toISOString()})`);
            break;
          }

          case 'sysinfo': {
            const info = await ShriVFS.getStorageInfo();
            appendLine([
              `OS: ${t('osName')} (${ShriI18n.getLang().toUpperCase()})`,
              `VFS Database: ${info.dbName} (${info.usingFallback ? 'memory fallback' : 'IndexedDB'})`,
              `Nodes: ${info.nodesCount} (${info.fileCount} files, ${info.dirCount} dirs)`,
              `Logical Size: ${ShriI18n.formatBytes(info.totalBytes)}`,
              `Browser Quota: ${info.quota ? ShriI18n.formatBytes(info.usage) + ' / ' + ShriI18n.formatBytes(info.quota) : 'N/A'}`,
              `Online: ${navigator.onLine ? 'Yes' : 'No'}`,
              `WebAssembly: ${typeof WebAssembly === 'object' ? 'Supported' : 'Unavailable'}`
            ].join('\n'), 'term-info');
            break;
          }

          case 'wasm-info':
            appendLine([
              `WebAssembly API: ${typeof WebAssembly === 'object' ? 'Available' : 'Missing'}`,
              `Streaming compile: ${typeof WebAssembly.instantiateStreaming === 'function' ? 'Yes' : 'No'}`,
              `Built-in offline modules: add_mul.wasm, fibonacci.wasm, string_cipher.wasm`,
              `VFS WASM folder: /home/user/Projects/wasm/`
            ].join('\n'), 'term-ok');
            break;

          case 'ls': {
            const flags = args.slice(1).filter((a) => a.startsWith('-')).join('');
            const targetArg = args.slice(1).find((a) => !a.startsWith('-')) || cwd;
            const target = ShriVFS.normalizePath(targetArg, cwd);
            const node = await ShriVFS.stat(target, '/');
            if (!node) { appendLine(`ls: cannot access '${targetArg}': No such file or directory`, 'term-err'); break; }
            if (node.type === 'file') { appendLine(node.name); break; }
            const items = await ShriVFS.list(target, '/');
            if (flags.includes('l')) {
              appendLine(items.map((n) => `${n.type === 'dir' ? 'd' : '-'}rwxr-xr-x  ${String(n.size).padStart(8)}  ${n.name}${n.type === 'dir' ? '/' : ''}`).join('\n') || '(empty)');
            } else {
              appendLine(items.map((n) => n.name + (n.type === 'dir' ? '/' : '')).join('  ') || '(empty)');
            }
            break;
          }

          case 'cd': {
            const targetArg = args[1] || ShriVFS.HOME;
            const target = ShriVFS.normalizePath(targetArg, cwd);
            const node = await ShriVFS.stat(target, '/');
            if (!node || node.type !== 'dir') {
              appendLine(`cd: ${targetArg}: No such directory`, 'term-err');
            } else {
              cwd = target;
              ctx.setTitleSuffix(cwd);
              const prompt = root.querySelector('#term-prompt-label');
              if (prompt) prompt.textContent = `user@shri:${cwd}$`;
            }
            break;
          }

          case 'mkdir':
            if (!args[1]) { appendLine('usage: mkdir <dir>', 'term-err'); break; }
            await ShriVFS.ensureDir(ShriVFS.normalizePath(args[1], cwd), '/');
            appendLine(`Created directory ${ShriVFS.normalizePath(args[1], cwd)}`, 'term-ok');
            break;

          case 'touch':
            if (!args[1]) { appendLine('usage: touch <file>', 'term-err'); break; }
            const tp = ShriVFS.normalizePath(args[1], cwd);
            if (!(await ShriVFS.stat(tp, '/'))) await ShriVFS.writeFile(tp, '');
            appendLine(`Touched ${tp}`, 'term-ok');
            break;

          case 'cat': {
            if (!args[1]) { appendLine('usage: cat <file>', 'term-err'); break; }
            const txt = await ShriVFS.readFileText(args[1], cwd);
            if (txt === null) appendLine(`cat: ${args[1]}: File not found`, 'term-err');
            else appendLine(txt);
            break;
          }

          case 'echo':
            appendLine(args.slice(1).join(' '));
            break;

          case 'rm': {
            const targetArg = args.slice(1).find((a) => !a.startsWith('-'));
            if (!targetArg) { appendLine('usage: rm [-r] <path>', 'term-err'); break; }
            const ok = await ShriVFS.moveToTrash(targetArg, cwd);
            appendLine(ok ? `Removed ${targetArg}` : `rm: cannot remove '${targetArg}'`, ok ? 'term-ok' : 'term-err');
            break;
          }

          case 'cp':
            if (args.length < 3) { appendLine('usage: cp <src> <dst>', 'term-err'); break; }
            await ShriVFS.copy(args[1], args[2], cwd);
            appendLine(`Copied ${args[1]} -> ${args[2]}`, 'term-ok');
            break;

          case 'mv':
            if (args.length < 3) { appendLine('usage: mv <src> <dst>', 'term-err'); break; }
            await ShriVFS.move(args[1], args[2], { cwd });
            appendLine(`Moved ${args[1]} -> ${args[2]}`, 'term-ok');
            break;

          case 'find': {
            const hits = await ShriVFS.search(args[1] || '');
            appendLine(hits.map((n) => n.path).join('\n') || t('noResults'));
            break;
          }

          case 'grep': {
            if (args.length < 3) { appendLine('usage: grep <pattern> <file>', 'term-err'); break; }
            const content = await ShriVFS.readFileText(args[2], cwd);
            if (content === null) { appendLine(`grep: ${args[2]}: Not found`, 'term-err'); break; }
            const pat = args[1].toLowerCase();
            const matches = content.split('\n')
              .map((l, idx) => ({ line: l, no: idx + 1 }))
              .filter((r) => r.line.toLowerCase().includes(pat));
            appendLine(matches.map((m) => `${m.no}: ${m.line}`).join('\n') || t('noResults'));
            break;
          }

          case 'calc': {
            const expr = args.slice(1).join(' ');
            if (!expr) { appendLine('usage: calc <expression>', 'term-err'); break; }
            appendLine(`= ${safeCalc(expr)}`, 'term-ok');
            break;
          }

          case 'js': {
            const code = raw.trim().slice(2).trim();
            if (!code) { appendLine('usage: js <code>', 'term-err'); break; }
            // eslint-disable-next-line no-new-func
            const fn = new Function(`return (${code})`);
            const res = fn();
            appendLine(typeof res === 'object' ? JSON.stringify(res, null, 2) : String(res), 'term-ok');
            break;
          }

          default:
            appendLine(`shri-sh: ${cmd}: command not found. Type "help".`, 'term-err');
        }
      } catch (err) {
        appendLine(`Error: ${err.message}`, 'term-err');
      }
    }

    async function loadWasmModuleBytes(bytes, label) {
      const start = performance.now();
      const { instance } = await WebAssembly.instantiate(bytes, {});
      const elapsed = (performance.now() - start).toFixed(2);
      activeWasmInstance = instance;
      activeWasmExports = Object.entries(instance.exports)
        .filter(([, v]) => typeof v === 'function')
        .map(([k]) => k);
      if (!activeWasmExports.includes(selectedFn) && activeWasmExports.length) {
        selectedFn = activeWasmExports[0];
      }
      wasmStdout = `Loaded ${label} (${bytes.byteLength} bytes) in ${elapsed} ms\nExports: ${Object.keys(instance.exports).join(', ')}`;
      if (instance.exports.memory) {
        wasmMemDump = formatHexDump(new Uint8Array(instance.exports.memory.buffer), 128);
      } else {
        wasmMemDump = 'No exported memory buffer.';
      }
      return instance;
    }

    async function executeWasm() {
      try {
        let bytes = null;
        let label = wasmSource;
        if (wasmSource === '__custom__' && customWasmBytes) {
          bytes = customWasmBytes;
          label = customWasmName;
        } else {
          bytes = window.ShriWasmDemos.getDemoBytes(wasmSource);
        }
        if (!bytes) throw new Error('No WASM bytes loaded');
        const inst = await loadWasmModuleBytes(bytes, label);
        const fn = inst.exports[selectedFn];
        if (typeof fn !== 'function') throw new Error(`Export "${selectedFn}" is not a function`);

        const t0 = performance.now();
        let result;
        const mem = inst.exports.memory ? new Uint8Array(inst.exports.memory.buffer) : null;

        if ((selectedFn === 'xor_bytes' || selectedFn === 'checksum') && mem) {
          const enc = new TextEncoder().encode(argA || 'Shri');
          mem.fill(0, 0, Math.max(64, enc.length + 1));
          mem.set(enc, 0);
          const key = parseInt(argB, 10) || 42;
          result = selectedFn === 'xor_bytes' ? fn(0, enc.length, key) : fn(0, enc.length);
          const after = new Uint8Array(inst.exports.memory.buffer, 0, enc.length);
          wasmStdout += `\n\nCall: ${selectedFn}(0, ${enc.length}${selectedFn === 'xor_bytes' ? `, ${key}` : ''})\nResult (checksum): ${result}\nBytes after call: ${Array.from(after).map((b) => '0x' + b.toString(16).padStart(2, '0')).join(' ')}`;
        } else if (fn.length === 0) {
          result = fn();
          wasmStdout += `\n\nCall: ${selectedFn}() => ${result}`;
        } else if (fn.length === 1) {
          const a = parseInt(argA, 10) || 0;
          result = fn(a);
          wasmStdout += `\n\nCall: ${selectedFn}(${a}) => ${result}`;
        } else if (fn.length === 2) {
          const a = parseInt(argA, 10) || 0;
          const b = parseInt(argB, 10) || 0;
          result = fn(a, b);
          wasmStdout += `\n\nCall: ${selectedFn}(${a}, ${b}) => ${result}`;
        } else {
          const a = parseInt(argA, 10) || 0;
          const b = parseInt(argB, 10) || 0;
          result = fn(a, b, 0);
          wasmStdout += `\n\nCall: ${selectedFn}(${a}, ${b}, 0) => ${result}`;
        }

        const runMs = (performance.now() - t0).toFixed(3);
        wasmStdout += `\nExecution time: ${runMs} ms`;
        if (inst.exports.memory) {
          wasmMemDump = formatHexDump(new Uint8Array(inst.exports.memory.buffer), 128);
        }
      } catch (err) {
        wasmStdout = `WASM Error: ${err.message}`;
      }
      render();
    }

    async function loadWasmFromVfs(path) {
      const bytes = await ShriVFS.readFileBytes(path, '/');
      if (!bytes) { ShriWM.toast(`Not found: ${path}`); return; }
      customWasmBytes = bytes;
      customWasmName = ShriVFS.basename(path);
      wasmSource = '__custom__';
      try {
        await loadWasmModuleBytes(bytes, customWasmName);
      } catch (err) {
        wasmStdout = `Invalid WASM binary (${customWasmName}): ${err.message}`;
      }
      render();
    }

    function render() {
      ctx.setTitleSuffix(activeTab === 'terminal' ? cwd : 'WebAssembly');
      root.innerHTML = `
        <div class="tab-bar">
          <button type="button" class="tab-btn ${activeTab === 'terminal' ? 'is-active' : ''}" data-tab="terminal">⌨️ ${esc(t('tabTerminal'))}</button>
          <button type="button" class="tab-btn ${activeTab === 'wasm' ? 'is-active' : ''}" data-tab="wasm">⚡ ${esc(t('tabWasm'))}</button>
        </div>

        ${activeTab === 'terminal' ? `
          <div class="terminal-pane">
            <div class="terminal-output" id="term-output">
              ${termLines.map((l) => `<div class="term-line ${l.cls}">${esc(l.text)}</div>`).join('')}
            </div>
            <div class="terminal-input-row">
              <span class="term-prompt-text" id="term-prompt-label">user@shri:${esc(cwd)}$</span>
              <input type="text" id="term-input" class="terminal-input" autocomplete="off" spellcheck="false" placeholder="help" />
            </div>
          </div>
        ` : `
          <div class="wasm-pane">
            <div class="wasm-controls-grid">
              <label class="wasm-field">
                <span>${esc(t('wasmDemoLabel'))}</span>
                <select class="select" id="wasm-select">
                  <option value="add_mul.wasm" ${wasmSource === 'add_mul.wasm' ? 'selected' : ''}>${esc(t('wasmDemoAdd'))}</option>
                  <option value="fibonacci.wasm" ${wasmSource === 'fibonacci.wasm' ? 'selected' : ''}>${esc(t('wasmDemoFib'))}</option>
                  <option value="string_cipher.wasm" ${wasmSource === 'string_cipher.wasm' ? 'selected' : ''}>${esc(t('wasmDemoCipher'))}</option>
                  ${customWasmBytes ? `<option value="__custom__" ${wasmSource === '__custom__' ? 'selected' : ''}>${esc(customWasmName)}</option>` : ''}
                </select>
              </label>

              <label class="wasm-field">
                <span>${esc(t('wasmFuncLabel'))}</span>
                <select class="select" id="wasm-fn">
                  ${(activeWasmExports.length ? activeWasmExports : ['add', 'sub', 'mul', 'factorial']).map((fn) => `
                    <option value="${esc(fn)}" ${selectedFn === fn ? 'selected' : ''}>${esc(fn)}()</option>
                  `).join('')}
                </select>
              </label>

              <label class="wasm-field">
                <span>${esc(t('wasmArgALabel'))}</span>
                <input type="text" class="input" id="wasm-arg-a" value="${esc(argA)}" />
              </label>

              <label class="wasm-field">
                <span>${esc(t('wasmArgBLabel'))}</span>
                <input type="text" class="input" id="wasm-arg-b" value="${esc(argB)}" />
              </label>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
              <button type="button" class="btn btn-primary" id="wasm-run">▶ ${esc(t('wasmRunBtn'))}</button>
              <button type="button" class="btn" id="wasm-load-vfs">📁 ${esc(t('wasmLoadVfs'))}</button>
              <button type="button" class="btn" id="wasm-load-host">⬆️ ${esc(t('wasmLoadHost'))}</button>
              <input type="file" id="wasm-file-input" accept=".wasm,application/wasm" hidden />
            </div>

            <div class="wasm-output-grid">
              <div class="panel-box">
                <div class="panel-box-header"><span>${esc(t('wasmStdoutTitle'))}</span></div>
                <pre class="panel-box-pre">${esc(wasmStdout)}</pre>
              </div>
              <div class="panel-box">
                <div class="panel-box-header"><span>${esc(t('wasmMemTitle'))}</span></div>
                <pre class="panel-box-pre">${esc(wasmMemDump)}</pre>
              </div>
            </div>
          </div>
        `}
      `;

      root.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.dataset.tab;
          render();
          if (activeTab === 'wasm' && !activeWasmInstance) {
            const bytes = window.ShriWasmDemos.getDemoBytes(wasmSource);
            if (bytes) loadWasmModuleBytes(bytes, wasmSource).then(() => render());
          }
        };
      });

      if (activeTab === 'terminal') {
        const out = root.querySelector('#term-output');
        const input = root.querySelector('#term-input');
        out.scrollTop = out.scrollHeight;
        setTimeout(() => input.focus(), 10);
        input.addEventListener('keydown', async (e) => {
          if (e.key === 'Enter') {
            const val = input.value;
            input.value = '';
            await runCommand(val);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (history.length && histIdx > 0) {
              histIdx--;
              input.value = history[histIdx];
            }
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (histIdx < history.length - 1) {
              histIdx++;
              input.value = history[histIdx];
            } else {
              histIdx = history.length;
              input.value = '';
            }
          } else if (e.key === 'Tab') {
            e.preventDefault();
            const val = input.value.trim();
            const match = COMMANDS.find((c) => c.startsWith(val));
            if (match && !val.includes(' ')) input.value = match + ' ';
          }
        });
      } else {
        const sel = root.querySelector('#wasm-select');
        sel.onchange = async () => {
          wasmSource = sel.value;
          const demos = window.ShriWasmDemos.getDemos();
          if (demos[wasmSource]) {
            selectedFn = demos[wasmSource].defaultFn;
            argA = demos[wasmSource].defaultA;
            argB = demos[wasmSource].defaultB;
            await loadWasmModuleBytes(demos[wasmSource].bytes, wasmSource);
          } else if (customWasmBytes) {
            await loadWasmModuleBytes(customWasmBytes, customWasmName);
          }
          render();
        };
        const fnSel = root.querySelector('#wasm-fn');
        fnSel.onchange = () => { selectedFn = fnSel.value; };
        root.querySelector('#wasm-arg-a').oninput = (e) => { argA = e.target.value; };
        root.querySelector('#wasm-arg-b').oninput = (e) => { argB = e.target.value; };
        root.querySelector('#wasm-run').onclick = executeWasm;

        root.querySelector('#wasm-load-vfs').onclick = async () => {
          const nodes = await ShriVFS.search('.wasm');
          const files = nodes.filter((n) => n.type === 'file');
          if (!files.length) { ShriWM.toast(t('noResults')); return; }
          const wrap = document.createElement('div');
          wrap.style.display = 'flex';
          wrap.style.flexDirection = 'column';
          wrap.style.gap = '6px';
          files.forEach((f) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn';
            b.style.justifyContent = 'flex-start';
            b.textContent = `⚡ ${f.path} (${ShriI18n.formatBytes(f.size)})`;
            b.onclick = () => {
              close();
              loadWasmFromVfs(f.path);
            };
            wrap.appendChild(b);
          });
          const close = ShriWM.openModal({ title: t('wasmLoadVfs'), bodyEl: wrap, buttons: [{ label: t('cancel') }] });
        };

        const fileInput = root.querySelector('#wasm-file-input');
        root.querySelector('#wasm-load-host').onclick = () => { fileInput.value = ''; fileInput.click(); };
        fileInput.onchange = async () => {
          const f = fileInput.files[0];
          if (!f) return;
          customWasmBytes = new Uint8Array(await f.arrayBuffer());
          customWasmName = f.name;
          wasmSource = '__custom__';
          try {
            await loadWasmModuleBytes(customWasmBytes, customWasmName);
          } catch (err) {
            wasmStdout = `Invalid WASM binary: ${err.message}`;
          }
          render();
        };
      }
    }

    render();
    if (ctx.args && ctx.args.wasmPath) {
      loadWasmFromVfs(ctx.args.wasmPath);
    } else if (activeTab === 'wasm') {
      const b = window.ShriWasmDemos.getDemoBytes(wasmSource);
      if (b) loadWasmModuleBytes(b, wasmSource).then(() => render());
    }

    return {
      onLangChange: () => render(),
      onArgs: (a) => {
        if (a && a.tab) activeTab = a.tab;
        if (a && a.cwd) cwd = a.cwd;
        if (a && a.wasmPath) loadWasmFromVfs(a.wasmPath);
        else render();
      }
    };
  }

  ShriWM.registerApp({
    id: 'terminal',
    titleKey: 'appTerminal',
    icon: '⌨️',
    width: 820,
    height: 520,
    mount: mountTerminal
  });
})();
