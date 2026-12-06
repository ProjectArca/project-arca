#!/bin/sh
# One-line installer for the Arca programming language (`~/.arca/bin/arca`).
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/ProjectArca/project-arca/main/scripts/install.sh | sh
#   sh scripts/install.sh [--version v0.2027.01] [--prefix ~/.arca] [--local-tarball path] [--checksum sha256] [--dry-run]
set -eu

REPO="${ARCA_RELEASE_REPO:-ProjectArca/arca}"
PREFIX="${ARCA_INSTALL_PREFIX:-$HOME/.arca}"
VERSION=""
LOCAL_TARBALL=""
EXPECTED_SHA=""
DRY_RUN=0

while [ $# -gt 0 ]; do
  case "$1" in
    --version) VERSION="${2:-}"; shift 2 ;;
    --prefix) PREFIX="${2:-}"; shift 2 ;;
    --local-tarball) LOCAL_TARBALL="${2:-}"; shift 2 ;;
    --checksum) EXPECTED_SHA="${2:-}"; shift 2 ;;
    --dry-run) DRY_RUN=1; shift 1 ;;
    -h|--help)
      echo "Usage: install.sh [--version TAG] [--prefix DIR] [--local-tarball FILE] [--checksum HEX] [--dry-run]"
      exit 0
      ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

detect_platform() {
  os=$(uname -s)
  arch=$(uname -m)
  case "$os" in
    Darwin) os_id="darwin" ;;
    Linux) os_id="linux" ;;
    *) echo "Unsupported OS: $os" >&2; exit 1 ;;
  esac
  case "$arch" in
    arm64|aarch64) arch_id="aarch64" ;;
    x86_64|amd64) arch_id="x86_64" ;;
    *) echo "Unsupported architecture: $arch" >&2; exit 1 ;;
  esac
  printf '%s-%s' "$os_id" "$arch_id"
}

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  else
    echo "Error: sha256sum or shasum is required for integrity verification." >&2
    exit 1
  fi
}

PLATFORM=$(detect_platform)

if [ -z "$LOCAL_TARBALL" ] && [ -z "$VERSION" ]; then
  if [ "$DRY_RUN" = "1" ]; then
    VERSION="v0.2027.01"
  else
    VERSION=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/${REPO}/releases/latest" | sed -E 's|.*/tag/([^/]+).*|\1|')
    if [ -z "$VERSION" ] || [ "$VERSION" = "latest" ]; then
      echo "Error: failed to resolve latest release tag from GitHub." >&2
      exit 1
    fi
  fi
fi

ARCHIVE_NAME="arca-${VERSION}-${PLATFORM}.tar.gz"
URL="https://github.com/${REPO}/releases/download/${VERSION}/${ARCHIVE_NAME}"
SUMS_URL="https://github.com/${REPO}/releases/download/${VERSION}/SHA256SUMS.txt"

if [ "$DRY_RUN" = "1" ]; then
  echo "DRY_RUN: platform=${PLATFORM} version=${VERSION:-local} prefix=${PREFIX}"
  echo "DRY_RUN: archive=${LOCAL_TARBALL:-$URL}"
  exit 0
fi

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

TAR_PATH="$LOCAL_TARBALL"
if [ -z "$TAR_PATH" ]; then
  TAR_PATH="${TMP_DIR}/${ARCHIVE_NAME}"
  echo "Downloading ${URL}..."
  curl -fsSL "$URL" -o "$TAR_PATH"
  if [ -z "$EXPECTED_SHA" ]; then
    curl -fsSL "$SUMS_URL" -o "${TMP_DIR}/SHA256SUMS.txt"
    EXPECTED_SHA=$(awk -v name="$ARCHIVE_NAME" '$2 == name {print $1}' "${TMP_DIR}/SHA256SUMS.txt")
  fi
elif [ -z "$EXPECTED_SHA" ] && [ -f "${LOCAL_TARBALL}.sha256" ]; then
  EXPECTED_SHA=$(awk '{print $1}' "${LOCAL_TARBALL}.sha256")
fi

if [ -z "$EXPECTED_SHA" ]; then
  echo "Error: missing SHA-256 checksum for integrity verification." >&2
  exit 1
fi

ACTUAL_SHA=$(sha256_file "$TAR_PATH")
if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "FAIL: SHA-256 mismatch (expected=${EXPECTED_SHA}, actual=${ACTUAL_SHA})" >&2
  exit 1
fi

mkdir -p "${PREFIX}/bin" "${PREFIX}/library"
tar -C "$TMP_DIR" -xzf "$TAR_PATH"

STAGE_DIR=$(find "$TMP_DIR" -mindepth 1 -maxdepth 1 -type d | head -n 1)
if [ -n "$STAGE_DIR" ] && [ -x "${STAGE_DIR}/bin/arca" ]; then
  cp "${STAGE_DIR}/bin/arca" "${PREFIX}/bin/arca"
  if [ -d "${STAGE_DIR}/library" ]; then
    rm -rf "${PREFIX}/library"
    cp -R "${STAGE_DIR}/library" "${PREFIX}/library"
  fi
elif [ -x "${TMP_DIR}/bin/arca" ]; then
  cp "${TMP_DIR}/bin/arca" "${PREFIX}/bin/arca"
  if [ -d "${TMP_DIR}/library" ]; then
    rm -rf "${PREFIX}/library"
    cp -R "${TMP_DIR}/library" "${PREFIX}/library"
  fi
else
  echo "Error: invalid archive layout (expected bin/arca)." >&2
  exit 1
fi

chmod +x "${PREFIX}/bin/arca"
echo "Installed Arca to ${PREFIX}/bin/arca (SHA-256 verified: ${ACTUAL_SHA})"
echo "Add to PATH: export PATH=\"${PREFIX}/bin:\$PATH\""
