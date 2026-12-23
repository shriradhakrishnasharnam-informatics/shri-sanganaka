#!/usr/bin/env bash
# Shriradhakrishnasharnam Informatics — Shri Sanganaka
# Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Safe helper script to inspect free disk space inside GitHub Codespaces (or Linux)
# and optionally configure Docker's data-root to /tmp/docker-data when the default
# partition lacks sufficient space for a Windows VM image.
#
# Usage:
#   bash scripts/setup-docker-storage.sh --check      # Read-only disk report (default)
#   bash scripts/setup-docker-storage.sh --configure  # Point Docker data-root to /tmp/docker-data

set -euo pipefail

MODE="${1:---check}"
DOCKER_DATA_DIR="/tmp/docker-data"
DAEMON_JSON="/etc/docker/daemon.json"

print_disk_report() {
  echo "=== Shri Sanganaka — Disk Space Inspection ==="
  df -h / /tmp /workspaces 2>/dev/null || df -h
  echo ""
  if command -v docker >/dev/null 2>&1; then
    echo "=== Docker Root Directory ==="
    docker info --format 'Docker Root Dir: {{.DockerRootDir}}' 2>/dev/null || echo "Docker daemon is not currently reachable."
    echo ""
  fi
  echo "Recommended minimum free space:"
  echo "  - Ubuntu XFCE Linux Desktop: ~5 GB free"
  echo "  - Windows 10/11 VM:          ~25–35 GB free (plus /dev/kvm support)"
  if [ -e /dev/kvm ]; then
    echo "  - Hardware virtualization:   /dev/kvm AVAILABLE"
  else
    echo "  - Hardware virtualization:   /dev/kvm NOT detected (Windows may run slowly or fail to boot)"
  fi
}

configure_tmp_docker_root() {
  echo "=== Configuring Docker data-root -> ${DOCKER_DATA_DIR} ==="
  if [ "$(id -u)" -ne 0 ] && ! command -v sudo >/dev/null 2>&1; then
    echo "Error: root privileges (or sudo) are required to update ${DAEMON_JSON}." >&2
    exit 1
  fi

  SUDO=""
  if [ "$(id -u)" -ne 0 ]; then
    SUDO="sudo"
  fi

  ${SUDO} mkdir -p "${DOCKER_DATA_DIR}" /etc/docker

  if [ -f "${DAEMON_JSON}" ]; then
    BACKUP="${DAEMON_JSON}.bak.$(date +%Y%m%d%H%M%S)"
    echo "Backing up existing ${DAEMON_JSON} -> ${BACKUP}"
    ${SUDO} cp "${DAEMON_JSON}" "${BACKUP}"
    if command -v python3 >/dev/null 2>&1; then
      python3 - "${DAEMON_JSON}" "${DOCKER_DATA_DIR}" <<'PY' | ${SUDO} tee "${DAEMON_JSON}.tmp" >/dev/null
import json, sys
path, root = sys.argv[1], sys.argv[2]
with open(path, "r", encoding="utf-8") as f:
    raw = f.read().strip()
cfg = json.loads(raw) if raw else {}
cfg["data-root"] = root
print(json.dumps(cfg, indent=2))
PY
      ${SUDO} mv "${DAEMON_JSON}.tmp" "${DAEMON_JSON}"
    else
      echo "Error: python3 is required to safely merge existing ${DAEMON_JSON}." >&2
      exit 1
    fi
  else
    printf '{\n  "data-root": "%s"\n}\n' "${DOCKER_DATA_DIR}" | ${SUDO} tee "${DAEMON_JSON}" >/dev/null
  fi

  echo "Updated ${DAEMON_JSON}:"
  cat "${DAEMON_JSON}"
  echo ""
  echo "Note: Restart Docker (or rebuild the Codespace) for the new data-root to take effect."
  echo "Example: sudo pkill dockerd; sudo dockerd >/tmp/dockerd.log 2>&1 &"
}

case "${MODE}" in
  --check|-c)
    print_disk_report
    ;;
  --configure)
    print_disk_report
    echo ""
    configure_tmp_docker_root
    ;;
  --help|-h)
    echo "Usage: bash scripts/setup-docker-storage.sh [--check | --configure]"
    ;;
  *)
    echo "Unknown option: ${MODE}" >&2
    echo "Usage: bash scripts/setup-docker-storage.sh [--check | --configure]" >&2
    exit 1
    ;;
esac
