<div align="center">

<img src="./favicon.svg" width="84" height="84" alt="Shri Sanganaka Emblem" />

# Shri Sanganaka · श्री सङ्गणक · श्री सङ्गणकः

**Dual-Mode Persistent Personal Computer: 100% Offline Browser Desktop OS (PWA + WebAssembly) &amp; User-Owned Cloud Windows 10/11 &amp; Linux Desktop**

[![Live PWA](https://img.shields.io/badge/Live%20PWA-Launch%20Now-D84315?style=for-the-badge)](https://shriradhakrishnasharnam-informatics.github.io/shri-sanganaka/)
[![Open in GitHub Codespaces](https://img.shields.io/badge/Open%20in-GitHub%20Codespaces-1F2328?style=for-the-badge&logo=github)](https://codespaces.new/Shriradhakrishnasharnam-Informatics/shri-sanganaka)
[![License: GNU AGPLv3](https://img.shields.io/badge/License-GNU%20AGPLv3-blue?style=for-the-badge)](./LICENSE)
[![Offline-First PWA](https://img.shields.io/badge/Offline--First-PWA%20%2B%20WASM-2E7D32?style=for-the-badge)](#mode-1--100-offline-browser-pc-pwa--wasm)
[![Trilingual UI](https://img.shields.io/badge/UI-%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80%20%7C%20English%20%7C%20%E0%A4%B8%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%95%E0%A5%83%E0%A4%A4%E0%A4%AE%E0%A5%8D-FF8F00?style=for-the-badge)](#features)

</div>

---

## Overview

**Shri Sanganaka** is an open-source, privacy-first, zero-ad, zero-telemetry **dual-mode Persistent Personal Computer** created by **Shriradhakrishnasharnam Informatics**:

- **Mode 1 — 100% Offline Browser Desktop OS (PWA + WebAssembly):** Hosted statically on GitHub Pages with IndexedDB persistent storage (`SRK_Sanganaka_FS`), multi-window desktop shell, File Explorer, Terminal + offline WebAssembly runner, multi-tab Code & Text Studio, Shri Ecosystem Launcher, Task Manager, and System Settings. Works offline on Smartphone, Tablet, Chromebook, Googlebook, Laptop, Desktop & Cloud.
- **Mode 2 — User-Owned Cloud PC (Docker &amp; GitHub Codespaces):** Clean, transparent `docker/windows.yml`, `docker/linux-desktop.yml`, and `.devcontainer/devcontainer.json` configurations so you can boot full **Windows 10**, **Windows 11**, or **Ubuntu XFCE Linux** in your browser — strictly on your **own** GitHub account quota or local Docker host.

---

## Mode Comparison

| Feature | Offline Browser PC (PWA + WASM) | Cloud Linux Desktop (Ubuntu XFCE) | Cloud Windows 10 / 11 Desktop |
| :--- | :--- | :--- | :--- |
| **Hosting & Cost** | Free static GitHub Pages / Offline | Your own GitHub Codespace or Docker | Your own GitHub Codespace or Docker |
| **Works Offline?** | Yes (100% after first load) | Local Docker only | Local Docker only |
| **RAM / Storage Needed** | Minimal (browser memory + IndexedDB) | Low (~1–2 GB RAM, ~5 GB disk) | High (4–10 GB RAM, 32–64 GB disk) |
| **OS License Needed?** | None (GNU AGPLv3) | None (100% Open Source) | Subject to Microsoft Windows terms |
| **Browser Port** | Static HTTPS / `8080` | `3000` (HTTP) / `3001` (HTTPS) | `8006` (noVNC) / `3389` (RDP) |
| **Persistence** | IndexedDB + `.sanganaka.json` snapshot | Named volume (`linux-data`) | Named volume (`windows-data`) |
| **Trilingual UI (`hi`/`en`/`sa`)** | Full native desktop UI | OS-level language settings | OS-level language settings |

---

## Zero-Host / User-Owned Privacy &amp; Billing

- **Zero organization hosting load:** Clicking **Open in GitHub Codespaces** launches a container strictly inside **your personal GitHub account**.
- **Zero follow-gates or hidden scripts:** There are no follow-check scripts, no telemetry beacons, no ads, no trackers, and no owner-side prebuild hooks.
- **Your credentials stay yours:** `.env` is strictly listed in [`.gitignore`](./.gitignore). Shriradhakrishnasharnam Informatics never hosts your VM, never sees your passwords, and never accesses your files.
- **Windows licensing &amp; quota honesty:** Ubuntu XFCE Linux requires no OS license. `dockurr/windows` downloads official Microsoft installation/evaluation images, which remain governed by Microsoft's license terms. GitHub Personal Free accounts receive a limited monthly Codespaces core-hours allowance — stop your Codespace when idle and track usage under *GitHub Settings → Billing*.

---

## Features

### Mode 1 — 100% Offline Browser PC (PWA + WASM)

1. **Desktop Shell, Taskbar &amp; Touch-Friendly Window Manager**
   - 4 wallpapers: *Saffron Dawn*, *Deep Slate*, *Minimal Grid*, and *High-Contrast Grayscale*.
   - Drag, 8-direction resize, minimize, maximize, snap-left/snap-right on tablet/desktop, and single-window responsive layout on narrow phones.
   - Searchable Start Menu, live trilingual clock/date, Online/Offline indicator, 1-tap `हि | EN | सं` switcher persisted in `localStorage`, and Light / Dark / Grayscale theme toggle.
2. **Persistent Virtual File System (`SRK_Sanganaka_FS` in IndexedDB)**
   - Pre-seeded `/home/user/{Desktop,Documents,Downloads,Projects,Trash}` with trilingual `Welcome.txt`, sample HTML project, and 3 real `.wasm` binaries.
   - Full File Explorer: breadcrumbs, create/rename/copy/cut/paste, Trash &amp; Restore, instant search, drag-and-drop host file import, download to host, and **1-tap Export/Import `.sanganaka.json` snapshot**.
3. **Shri Terminal &amp; Offline WebAssembly (WASM) Sandbox**
   - 21+ commands wired to `SRK_Sanganaka_FS`: `help`, `ls`, `cd`, `pwd`, `mkdir`, `touch`, `cat`, `echo ... > / >> file`, `rm`, `cp`, `mv`, `find`, `grep`, `clear`, `date`, `whoami`, `uname`, `sysinfo`, `calc`, `js`, `wasm-info`.
   - Built-in WASM runner with `add_mul.wasm`, `fibonacci.wasm`, and `string_cipher.wasm` (plus load any `.wasm` from VFS or host device) featuring live stdout and Hex + Int32 linear memory inspection.
4. **Shri Code &amp; Text Studio**
   - Multi-tab editor with line numbers, syntax highlighting (HTML, CSS, JS, JSON, Markdown, Python), sandboxed live preview iframe, word wrap, font sizing, and Open/Save integrated with `SRK_Sanganaka_FS`.
5. **User-Owned Cloud PC Bridge**
   - Direct Codespaces &amp; Fork buttons, trilingual privacy guarantee, interactive `docker-compose.yml` + `.env` generator, noVNC URL connector, 5-step quick-start guide, and honest licensing/quota note.
6. **Shri Ecosystem App Launcher**
   - One-tap launch cards for *Shri Panchangam*, *Shri Pratispardha*, *Shri Vittam*, *Shri Aarogyam*, *Shri Karyalaya*, *Shri Anveshaka*, and *Shri Sarvam*.
7. **Task Manager &amp; System Settings**
   - Live IndexedDB quota meter, running window process list with Force Close, wallpaper/theme/font/language settings, Reset Virtual Disk, and Snapshot backup/restore.

---

## Quick Start

### Option 1: Instant Offline Browser PC
Open **[https://shriradhakrishnasharnam-informatics.github.io/shri-sanganaka/](https://shriradhakrishnasharnam-informatics.github.io/shri-sanganaka/)** in any modern browser and optionally install it as a PWA for full offline access.

To run locally from source:
```bash
git clone https://github.com/Shriradhakrishnasharnam-Informatics/shri-sanganaka.git
cd shri-sanganaka
python3 -m http.server 8080
# Open http://localhost:8080
```

### Option 2: Cloud Ubuntu XFCE Linux Desktop (Lightweight, Open-Source)
```bash
cp .env.example .env
# Edit LINUX_USER and LINUX_PASSWORD in .env (never commit .env!)
docker compose -f docker/linux-desktop.yml --env-file .env up -d
# Open http://localhost:3000 (or forwarded port 3000 in Codespaces)
```

### Option 3: Cloud Windows 10 / 11 Desktop (User-Owned)
1. **Fork** this repository to your personal GitHub account for persistence (recommended).
2. Open your fork in **GitHub Codespaces** (or clone locally on a Linux host with `/dev/kvm`).
3. Inspect disk space and hardware virtualization:
   ```bash
   bash scripts/setup-docker-storage.sh --check
   ```
4. Copy `.env.example` to `.env`, choose `WINDOWS_VERSION=10` or `WINDOWS_VERSION=11`, and set a strong `PASSWORD`:
   ```bash
   cp .env.example .env
   docker compose -f docker/windows.yml --env-file .env up -d
   ```
5. Open forwarded port **`8006`** (noVNC in browser) or connect via RDP on port **`3389`**.

---

## Troubleshooting

- **Low disk space in Codespaces:** Run `bash scripts/setup-docker-storage.sh --check` to inspect `df -h`. If root storage is tight and `/tmp` has more space, run `bash scripts/setup-docker-storage.sh --configure` and restart `dockerd`.
- **`/dev/kvm` not detected:** Windows containers require KVM hardware virtualization for acceptable speed. If your host/Codespace lacks `/dev/kvm`, use the lightweight **Ubuntu XFCE Linux** desktop (`docker/linux-desktop.yml`) or the **Offline Browser PC**.
- **Embedded noVNC frame is blank:** Many browser security headers (`X-Frame-Options` / CSP) or GitHub Codespace auth cookies prevent cross-origin embedding inside an `<iframe>`. Use the **Open in New Tab** button inside the Cloud PC Bridge app.
- **Offline cache looks stale after an update:** Hard-refresh the page or clear site storage; `sw.js` automatically cleans up older versioned caches on activation.

---

## Licensing &amp; Legal

- **Source License:** [GNU Affero General Public License v3.0 (GNU AGPLv3)](./LICENSE) (or later)
- **Trademark &amp; Commercial Dual-Licensing Notice:** [`NOTICE.md`](./NOTICE.md) (and [`NOTICE`](./NOTICE)) — includes AGPLv3 Section 7(e) brand &amp; trademark reservations.
- **Contributor License Agreement:** [`CLA.md`](https://github.com/Shriradhakrishnasharnam-Informatics/.github) (`Shriradhakrishnasharnam-Informatics/.github`)

---

<div align="center">

**A Shriradhakrishnasharnam Informatics Initiative**  
**श्रीराधाकृष्णशरणम् इन्फॉर्मेटिक्स का एक उपक्रम**  
**श्रीराधाकृष्णशरणम् इन्फॉर्मेटिक्स इत्यस्य उपक्रमः**

[Official Portal](https://shriradhakrishnasharnam-informatics.github.io/) • [Source Code (GNU AGPLv3)](https://github.com/Shriradhakrishnasharnam-Informatics/shri-sanganaka)

</div>
