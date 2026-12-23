/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  const CODESPACE_URL = 'https://codespaces.new/Shriradhakrishnasharnam-Informatics/shri-sanganaka';
  const FORK_URL = 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-sanganaka/fork';

  function buildComposeYaml(cfg) {
    if (cfg.os === 'linux') {
      return [
        '# Shri Sanganaka — Generated Ubuntu XFCE Linux Desktop',
        'services:',
        '  ubuntu-xfce:',
        '    image: lscr.io/linuxserver/webtop:ubuntu-xfce',
        '    container_name: shri-sanganaka-linux',
        '    security_opt:',
        '      - seccomp:unconfined',
        '    environment:',
        '      PUID: "1000"',
        '      PGID: "1000"',
        '      TZ: "Asia/Kolkata"',
        '      CUSTOM_USER: "${LINUX_USER:-shriuser}"',
        '      PASSWORD: "${LINUX_PASSWORD:-ChangeMeNow123!}"',
        '      TITLE: "Shri Sanganaka — Ubuntu XFCE"',
        '    ports:',
        '      - "3000:3000"',
        '      - "3001:3001"',
        '    volumes:',
        '      - linux-data:/config',
        '    shm_size: "1gb"',
        '    restart: unless-stopped',
        '',
        'volumes:',
        '  linux-data:'
      ].join('\n');
    }

    const winVer = cfg.os === 'win11' ? '11' : '10';
    return [
      `# Shri Sanganaka — Generated Windows ${winVer} Desktop`,
      'services:',
      '  windows:',
      '    image: dockurr/windows:latest',
      '    container_name: shri-sanganaka-windows',
      '    environment:',
      `      VERSION: "\${WINDOWS_VERSION:-${winVer}}"`,
      `      RAM_SIZE: "\${RAM_SIZE:-${cfg.ram}}"`,
      `      CPU_CORES: "\${CPU_CORES:-${cfg.cpu}}"`,
      `      DISK_SIZE: "\${DISK_SIZE:-${cfg.disk}}"`,
      `      USERNAME: "\${USERNAME:-${cfg.username}}"`,
      `      PASSWORD: "\${PASSWORD:-ChangeMeNow123!}"`,
      '    devices:',
      '      - /dev/kvm',
      '      - /dev/net/tun',
      '    cap_add:',
      '      - NET_ADMIN',
      '    ports:',
      '      - "8006:8006"',
      '      - "3389:3389/tcp"',
      '      - "3389:3389/udp"',
      '    volumes:',
      '      - windows-data:/storage',
      '    stop_grace_period: 2m',
      '    restart: unless-stopped',
      '',
      'volumes:',
      '  windows-data:'
    ].join('\n');
  }

  function buildEnvFile(cfg) {
    if (cfg.os === 'linux') {
      return [
        '# Keep this file private — NEVER commit .env to GitHub!',
        'PUID=1000',
        'PGID=1000',
        'TZ=Asia/Kolkata',
        `LINUX_USER=${cfg.username}`,
        `LINUX_PASSWORD=${cfg.password}`
      ].join('\n');
    }
    const winVer = cfg.os === 'win11' ? '11' : '10';
    return [
      '# Keep this file private — NEVER commit .env to GitHub!',
      `WINDOWS_VERSION=${winVer}`,
      `RAM_SIZE=${cfg.ram}`,
      `CPU_CORES=${cfg.cpu}`,
      `DISK_SIZE=${cfg.disk}`,
      `USERNAME=${cfg.username}`,
      `PASSWORD=${cfg.password}`
    ].join('\n');
  }

  function mountCloudPC(root, ctx) {
    const t = ShriI18n.t;
    const esc = ShriWM.escapeHtml;
    const cfg = {
      os: 'win10',
      ram: '4G',
      cpu: '2',
      disk: '32G',
      username: 'ShriUser',
      password: 'ChangeMeNow123!'
    };
    let novncUrl = localStorage.getItem('shri_sanganaka_novnc_url') || '';
    let embedUrl = '';

    function render() {
      ctx.setTitleSuffix('');
      const composeYaml = buildComposeYaml(cfg);
      const envText = buildEnvFile(cfg);
      const steps = t('cloudGuideSteps');

      root.innerHTML = `
        <div class="scroll-pane">
          <div class="privacy-banner">
            <strong>🛡️ ${esc(t('cloudPrivacyBadge'))}</strong>
          </div>

          <div class="cta-row">
            <a href="${CODESPACE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">
              ☁️ ${esc(t('cloudLaunchBtn'))}
            </a>
            <a href="${FORK_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-lg">
              🍴 ${esc(t('cloudForkBtn'))}
            </a>
          </div>

          <section class="section-card">
            <h3>⚙️ ${esc(t('cloudGenTitle'))}</h3>
            <div class="form-grid">
              <label class="form-field">
                <span>${esc(t('cloudOsLabel'))}</span>
                <select class="select" id="cp-os">
                  <option value="win10" ${cfg.os === 'win10' ? 'selected' : ''}>Windows 10</option>
                  <option value="win11" ${cfg.os === 'win11' ? 'selected' : ''}>Windows 11</option>
                  <option value="linux" ${cfg.os === 'linux' ? 'selected' : ''}>Ubuntu XFCE Linux</option>
                </select>
              </label>

              <label class="form-field">
                <span>${esc(t('cloudRamLabel'))}</span>
                <select class="select" id="cp-ram" ${cfg.os === 'linux' ? 'disabled' : ''}>
                  ${['4G', '6G', '8G', '10G'].map((r) => `<option value="${r}" ${cfg.ram === r ? 'selected' : ''}>${r}</option>`).join('')}
                </select>
              </label>

              <label class="form-field">
                <span>${esc(t('cloudCpuLabel'))}</span>
                <select class="select" id="cp-cpu" ${cfg.os === 'linux' ? 'disabled' : ''}>
                  ${['2', '4'].map((c) => `<option value="${c}" ${cfg.cpu === c ? 'selected' : ''}>${c} Cores</option>`).join('')}
                </select>
              </label>

              <label class="form-field">
                <span>${esc(t('cloudDiskLabel'))}</span>
                <select class="select" id="cp-disk" ${cfg.os === 'linux' ? 'disabled' : ''}>
                  ${['32G', '64G'].map((d) => `<option value="${d}" ${cfg.disk === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </label>

              <label class="form-field">
                <span>${esc(t('cloudUserLabel'))}</span>
                <input type="text" class="input" id="cp-user" value="${esc(cfg.username)}" />
              </label>

              <label class="form-field">
                <span>${esc(t('cloudPassLabel'))}</span>
                <input type="text" class="input" id="cp-pass" value="${esc(cfg.password)}" />
              </label>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" id="cp-dl-compose">⬇️ ${esc(t('cloudDlCompose'))}</button>
              <button type="button" class="btn btn-sm" id="cp-copy-compose">📋 ${esc(t('cloudCopyCompose'))}</button>
              <button type="button" class="btn btn-primary btn-sm" id="cp-dl-env">⬇️ ${esc(t('cloudDlEnv'))}</button>
              <button type="button" class="btn btn-sm" id="cp-copy-env">📋 ${esc(t('cloudCopyEnv'))}</button>
            </div>

            <pre class="code-preview-box">${esc(composeYaml)}</pre>
            <pre class="code-preview-box">${esc(envText)}</pre>
          </section>

          <section class="section-card">
            <h3>🖥️ ${esc(t('cloudNovncTitle'))}</h3>
            <p style="margin:0;font-size:0.84rem;color:var(--text-secondary)">${esc(t('cloudNovncDesc'))}</p>
            <div class="novnc-row">
              <input type="url" class="input" id="cp-novnc-url" placeholder="https://your-codespace-8006.app.github.dev  or  http://localhost:8006" value="${esc(novncUrl)}" />
              <button type="button" class="btn btn-primary" id="cp-novnc-open">↗ ${esc(t('cloudNovncOpen'))}</button>
              <button type="button" class="btn" id="cp-novnc-embed">⊞ ${esc(t('cloudNovncEmbed'))}</button>
            </div>
            ${embedUrl ? `<iframe class="novnc-frame" src="${esc(embedUrl)}" title="noVNC Remote Desktop" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"></iframe>` : ''}
          </section>

          <section class="section-card">
            <h3>🚀 ${esc(t('cloudGuideTitle'))}</h3>
            <ol class="step-list">
              ${steps.map((s) => `<li>${esc(s)}</li>`).join('')}
            </ol>
          </section>

          <section class="section-card">
            <h3>⚖️ ${esc(t('cloudNoteTitle'))}</h3>
            <p style="margin:0;font-size:0.84rem;line-height:1.5;color:var(--text-secondary)">${esc(t('cloudNoteBody'))}</p>
          </section>
        </div>
      `;

      const updateField = (id, key) => {
        const el = root.querySelector(id);
        if (!el) return;
        el.onchange = () => { cfg[key] = el.value; render(); };
      };
      updateField('#cp-os', 'os');
      updateField('#cp-ram', 'ram');
      updateField('#cp-cpu', 'cpu');
      updateField('#cp-disk', 'disk');
      root.querySelector('#cp-user').oninput = (e) => {
        cfg.username = e.target.value || 'ShriUser';
        const boxes = root.querySelectorAll('.code-preview-box');
        if (boxes[0]) boxes[0].textContent = buildComposeYaml(cfg);
        if (boxes[1]) boxes[1].textContent = buildEnvFile(cfg);
      };
      root.querySelector('#cp-pass').oninput = (e) => {
        cfg.password = e.target.value || 'ChangeMeNow123!';
        const boxes = root.querySelectorAll('.code-preview-box');
        if (boxes[1]) boxes[1].textContent = buildEnvFile(cfg);
      };

      root.querySelector('#cp-dl-compose').onclick = () => ShriVFS.downloadHostFile('docker-compose.yml', buildComposeYaml(cfg), 'text/yaml');
      root.querySelector('#cp-dl-env').onclick = () => ShriVFS.downloadHostFile('.env', buildEnvFile(cfg), 'text/plain');
      root.querySelector('#cp-copy-compose').onclick = () => {
        navigator.clipboard?.writeText(buildComposeYaml(cfg));
        ShriWM.toast(t('copied'));
      };
      root.querySelector('#cp-copy-env').onclick = () => {
        navigator.clipboard?.writeText(buildEnvFile(cfg));
        ShriWM.toast(t('copied'));
      };

      const urlInput = root.querySelector('#cp-novnc-url');
      const validateUrl = (raw) => {
        try {
          const u = new URL(raw.trim());
          if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
        } catch (_) {}
        return null;
      };

      root.querySelector('#cp-novnc-open').onclick = () => {
        const valid = validateUrl(urlInput.value);
        if (!valid) { ShriWM.toast(t('cloudNovncInvalid')); return; }
        novncUrl = valid;
        localStorage.setItem('shri_sanganaka_novnc_url', valid);
        window.open(valid, '_blank', 'noopener,noreferrer');
      };

      root.querySelector('#cp-novnc-embed').onclick = () => {
        const valid = validateUrl(urlInput.value);
        if (!valid) { ShriWM.toast(t('cloudNovncInvalid')); return; }
        novncUrl = valid;
        embedUrl = valid;
        localStorage.setItem('shri_sanganaka_novnc_url', valid);
        render();
      };
    }

    render();
    return { onLangChange: () => render() };
  }

  ShriWM.registerApp({
    id: 'cloudpc',
    titleKey: 'appCloudPC',
    icon: '☁️',
    width: 840,
    height: 600,
    mount: mountCloudPC
  });
})();
