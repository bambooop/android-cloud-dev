#!/usr/bin/env bash
set -euo pipefail

# Cloud Android & Web 3D development environment bootstrap script
# (idempotent, non-interactive).
# Installs / verifies:
#   - JDK 17
#   - Android SDK command-line tools (platform-tools, platforms;android-34, build-tools;34.0.0)
#   - apktool & apksigner
#   - Node.js (LTS) & npm
#   - Playwright + Chromium (verified with headless WebGL2 non-black screenshot test)
#   - glslangValidator (offline GLSL shader syntax checker)
#   - blender (headless 3D model conversion/inspection) & @gltf-transform/cli
#   - @openai/codex CLI (optionally generates ~/.codex/config.toml when CODEX_ZQUANT_KEY is set)
# Falls back cleanly to $HOME when passwordless sudo / root is unavailable.

ANDROID_PLATFORM="platforms;android-34"
ANDROID_BUILD_TOOLS_VER="34.0.0"
ANDROID_BUILD_TOOLS="build-tools;${ANDROID_BUILD_TOOLS_VER}"
CMDLINE_TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
APKTOOL_FALLBACK_VER="3.0.3"
APKTOOL_WRAPPER_URL="https://raw.githubusercontent.com/iBotPeaches/Apktool/master/scripts/linux/apktool"
NODE_FALLBACK_VER="22.14.0"
GLSLANG_FALLBACK_TAG="15.1.0"
BLENDER_FALLBACK_URL="https://download.blender.org/release/Blender4.2/blender-4.2.8-linux-x64.tar.xz"

log() {
  printf '[setup-android] %s\n' "$*"
}

die() {
  printf '[setup-android] ERROR: %s\n' "$*" >&2
  exit 1
}

# Detect root / passwordless sudo capability
HAS_SUDO=0
if [ "$(id -u)" -eq 0 ]; then
  HAS_SUDO=1
elif command -v sudo >/dev/null 2>&1 && sudo -n true >/dev/null 2>&1; then
  HAS_SUDO=1
fi

run_root() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  else
    sudo "$@"
  fi
}

# Detect architecture for tarball downloads
ARCH="$(uname -m)"
case "$ARCH" in
  x86_64|amd64)
    ADOPTIUM_ARCH="x64"
    NODE_ARCH="x64"
    ;;
  aarch64|arm64)
    ADOPTIUM_ARCH="aarch64"
    NODE_ARCH="arm64"
    ;;
  *)
    die "Unsupported CPU architecture: $ARCH"
    ;;
esac

# Determine installation prefixes (system when sudo is available, $HOME otherwise)
LOCAL_BIN="$HOME/.local/bin"
mkdir -p "$LOCAL_BIN"

if [ "$HAS_SUDO" -eq 1 ]; then
  BIN_DIR="/usr/local/bin"
else
  BIN_DIR="$LOCAL_BIN"
fi

if [ -n "${ANDROID_HOME:-}" ] && { [ -w "$ANDROID_HOME" ] || [ "$HAS_SUDO" -eq 1 ]; }; then
  SDK_DIR="$ANDROID_HOME"
elif [ -d "/opt/android-sdk" ] && { [ -w "/opt/android-sdk" ] || [ "$HAS_SUDO" -eq 1 ]; }; then
  SDK_DIR="/opt/android-sdk"
elif [ "$HAS_SUDO" -eq 1 ]; then
  SDK_DIR="/opt/android-sdk"
else
  SDK_DIR="$HOME/android-sdk"
fi

if [ -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ] && { [ -w "$PLAYWRIGHT_BROWSERS_PATH" ] || [ "$HAS_SUDO" -eq 1 ]; }; then
  PW_BROWSERS_DIR="$PLAYWRIGHT_BROWSERS_PATH"
elif [ -d "/opt/ms-playwright" ] && { [ -w "/opt/ms-playwright" ] || [ "$HAS_SUDO" -eq 1 ]; }; then
  PW_BROWSERS_DIR="/opt/ms-playwright"
else
  PW_BROWSERS_DIR="$HOME/.cache/ms-playwright"
fi

EXTRA_PATH_DIRS=()
CUSTOM_NPM_PREFIX=""
NODE_GLOBAL_ROOT=""

APT_UPDATED=0
apt_install() {
  if [ "$APT_UPDATED" -eq 0 ]; then
    run_root env DEBIAN_FRONTEND=noninteractive apt-get update -qq
    APT_UPDATED=1
  fi
  run_root env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends "$@"
}

ensure_base_tools() {
  local missing=()
  for cmd in curl unzip tar xz; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      missing+=("$cmd")
    fi
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    if [ "$HAS_SUDO" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
      local pkgs=()
      local c
      for c in "${missing[@]}"; do
        if [ "$c" = "xz" ]; then
          pkgs+=("xz-utils")
        else
          pkgs+=("$c")
        fi
      done
      log "Installing base tools via apt: ${pkgs[*]}"
      apt_install "${pkgs[@]}" ca-certificates
    else
      die "Missing required tools (${missing[*]}) and no sudo available to install them."
    fi
  fi
}

find_jdk17() {
  local candidates=(
    "$HOME/.local/jdk-17"
    /usr/lib/jvm/java-17-openjdk-amd64
    /usr/lib/jvm/java-17-openjdk-arm64
    /usr/lib/jvm/java-1.17.0-openjdk-amd64
    /usr/lib/jvm/java-1.17.0-openjdk-arm64
    /usr/lib/jvm/temurin-17-jdk-amd64
    /usr/lib/jvm/temurin-17-jdk-arm64
  )
  local dir
  for dir in "${candidates[@]}"; do
    if [ -x "$dir/bin/java" ] && [ -x "$dir/bin/javac" ]; then
      printf '%s\n' "$dir"
      return 0
    fi
  done
  for dir in /usr/lib/jvm/*17*; do
    if [ -x "$dir/bin/java" ] && [ -x "$dir/bin/javac" ]; then
      printf '%s\n' "$dir"
      return 0
    fi
  done
  return 1
}

install_jdk17() {
  if JDK17_HOME="$(find_jdk17)"; then
    log "JDK 17 already installed at $JDK17_HOME"
    return 0
  fi

  if [ "$HAS_SUDO" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
    log "Installing OpenJDK 17 via apt..."
    apt_install openjdk-17-jdk ca-certificates
    JDK17_HOME="$(find_jdk17)" || die "OpenJDK 17 installation completed, but JDK 17 directory was not found."
  else
    log "No sudo/apt available; installing Eclipse Temurin JDK 17 into $HOME/.local/jdk-17..."
    local tmp_tar
    tmp_tar="$(mktemp -t jdk17.XXXXXX.tar.gz)"
    trap 'rm -f "$tmp_tar"' RETURN
    curl -fsSL \
      "https://api.adoptium.net/v3/binary/latest/17/ga/linux/${ADOPTIUM_ARCH}/jdk/hotspot/normal/eclipse" \
      -o "$tmp_tar"
    rm -rf "$HOME/.local/jdk-17"
    mkdir -p "$HOME/.local/jdk-17"
    tar -xzf "$tmp_tar" -C "$HOME/.local/jdk-17" --strip-components=1
    rm -f "$tmp_tar"
    trap - RETURN
    JDK17_HOME="$HOME/.local/jdk-17"
  fi
  log "JDK 17 ready at $JDK17_HOME"
}

install_android_sdk() {
  if [ ! -d "$SDK_DIR" ]; then
    if [ "$HAS_SUDO" -eq 1 ] && [[ "$SDK_DIR" == /opt/* ]]; then
      run_root mkdir -p "$SDK_DIR"
      run_root chown -R "$(id -u):$(id -g)" "$SDK_DIR"
    else
      mkdir -p "$SDK_DIR"
    fi
  elif [ ! -w "$SDK_DIR" ] && [ "$HAS_SUDO" -eq 1 ]; then
    run_root chown -R "$(id -u):$(id -g)" "$SDK_DIR"
  fi

  local sdkmanager="$SDK_DIR/cmdline-tools/latest/bin/sdkmanager"
  if [ ! -x "$sdkmanager" ]; then
    log "Installing Android SDK command-line tools into $SDK_DIR..."
    local tmp_dir
    tmp_dir="$(mktemp -d -t cmdline-tools.XXXXXX)"
    trap 'rm -rf "$tmp_dir"' RETURN
    curl -fsSL "$CMDLINE_TOOLS_URL" -o "$tmp_dir/cmdline-tools.zip"
    unzip -q "$tmp_dir/cmdline-tools.zip" -d "$tmp_dir/extracted"
    mkdir -p "$SDK_DIR/cmdline-tools"
    rm -rf "$SDK_DIR/cmdline-tools/latest"
    mv "$tmp_dir/extracted/cmdline-tools" "$SDK_DIR/cmdline-tools/latest"
    rm -rf "$tmp_dir"
    trap - RETURN
  else
    log "Android SDK command-line tools already present at $SDK_DIR/cmdline-tools/latest"
  fi

  local missing_pkgs=()
  [ -d "$SDK_DIR/platform-tools" ] || missing_pkgs+=("platform-tools")
  [ -d "$SDK_DIR/platforms/android-34" ] || missing_pkgs+=("$ANDROID_PLATFORM")
  [ -d "$SDK_DIR/build-tools/${ANDROID_BUILD_TOOLS_VER}" ] || missing_pkgs+=("$ANDROID_BUILD_TOOLS")

  if [ "${#missing_pkgs[@]}" -gt 0 ]; then
    log "Accepting Android SDK licenses and installing: ${missing_pkgs[*]}"
    set +o pipefail
    yes | "$sdkmanager" --sdk_root="$SDK_DIR" --licenses >/dev/null 2>&1 || true
    set -o pipefail
    "$sdkmanager" --sdk_root="$SDK_DIR" "${missing_pkgs[@]}"
  else
    log "Required Android SDK packages already installed (platform-tools, $ANDROID_PLATFORM, $ANDROID_BUILD_TOOLS)"
  fi
}

install_apktool() {
  local target_bin="$BIN_DIR/apktool"
  local target_jar="$BIN_DIR/apktool.jar"

  if [ -x "$target_bin" ] && [ -f "$target_jar" ]; then
    log "apktool already installed at $target_bin"
    return 0
  fi

  # Resolve latest version via GitHub 302 redirect (avoids unauthenticated api.github.com rate limits)
  local latest_url ver
  latest_url="$(curl -fsSLI -o /dev/null -w '%{url_effective}' https://github.com/iBotPeaches/Apktool/releases/latest 2>/dev/null || true)"
  ver="${latest_url##*/v}"
  if ! [[ "$ver" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    ver="$APKTOOL_FALLBACK_VER"
  fi

  log "Installing apktool v${ver} into $BIN_DIR..."
  local tmp_dir
  tmp_dir="$(mktemp -d -t apktool.XXXXXX)"
  trap 'rm -rf "$tmp_dir"' RETURN

  curl -fsSL "$APKTOOL_WRAPPER_URL" -o "$tmp_dir/apktool"
  curl -fsSL "https://github.com/iBotPeaches/Apktool/releases/download/v${ver}/apktool_${ver}.jar" -o "$tmp_dir/apktool.jar"
  chmod +x "$tmp_dir/apktool"

  if [ "$HAS_SUDO" -eq 1 ] && [ "$BIN_DIR" = "/usr/local/bin" ]; then
    run_root install -m 0755 "$tmp_dir/apktool" "$target_bin"
    run_root install -m 0644 "$tmp_dir/apktool.jar" "$target_jar"
  else
    mkdir -p "$BIN_DIR"
    install -m 0755 "$tmp_dir/apktool" "$target_bin"
    install -m 0644 "$tmp_dir/apktool.jar" "$target_jar"
  fi

  rm -rf "$tmp_dir"
  trap - RETURN
  log "apktool v${ver} installed at $target_bin"
}

install_apksigner() {
  local sdk_apksigner="$SDK_DIR/build-tools/${ANDROID_BUILD_TOOLS_VER}/apksigner"
  [ -x "$sdk_apksigner" ] || die "Expected apksigner at $sdk_apksigner, but it was not found."

  local target_link="$BIN_DIR/apksigner"
  if [ "$HAS_SUDO" -eq 1 ] && [ "$BIN_DIR" = "/usr/local/bin" ]; then
    run_root ln -sfn "$sdk_apksigner" "$target_link"
  else
    mkdir -p "$BIN_DIR"
    ln -sfn "$sdk_apksigner" "$target_link"
  fi
  log "apksigner linked at $target_link -> $sdk_apksigner"
}

install_nodejs() {
  if [ -x "$HOME/.local/node/bin/node" ]; then
    export PATH="$HOME/.local/node/bin:$PATH"
    EXTRA_PATH_DIRS+=("$HOME/.local/node/bin")
  fi

  local need_install=1
  if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
    local major
    major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
    if [ "${major:-0}" -ge 18 ]; then
      log "Node.js LTS already installed: $(node -v) (npm $(npm -v))"
      need_install=0
    fi
  fi

  if [ "$need_install" -eq 1 ]; then
    log "Installing Node.js 22 LTS..."
    local tarball_name node_dir tmp_tar
    tarball_name="$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt 2>/dev/null \
      | awk -v arch="linux-${NODE_ARCH}.tar.xz" '$2 ~ arch"$" { print $2; exit }' || true)"
    if [ -z "$tarball_name" ]; then
      tarball_name="node-v${NODE_FALLBACK_VER}-linux-${NODE_ARCH}.tar.xz"
    fi

    if [ "$HAS_SUDO" -eq 1 ]; then
      node_dir="/usr/local/node"
    else
      node_dir="$HOME/.local/node"
    fi

    tmp_tar="$(mktemp -t node-lts.XXXXXX.tar.xz)"
    trap 'rm -f "$tmp_tar"' RETURN
    curl -fsSL "https://nodejs.org/dist/latest-v22.x/${tarball_name}" -o "$tmp_tar"

    if [ "$HAS_SUDO" -eq 1 ] && [ "$node_dir" = "/usr/local/node" ]; then
      run_root rm -rf "$node_dir"
      run_root mkdir -p "$node_dir"
      run_root tar -xJf "$tmp_tar" -C "$node_dir" --strip-components=1
      run_root chown -R "$(id -u):$(id -g)" "$node_dir"
    else
      rm -rf "$node_dir"
      mkdir -p "$node_dir"
      tar -xJf "$tmp_tar" -C "$node_dir" --strip-components=1
    fi

    rm -f "$tmp_tar"
    trap - RETURN
    export PATH="$node_dir/bin:$PATH"
    EXTRA_PATH_DIRS+=("$node_dir/bin")
    log "Node.js installed: $(node -v) (npm $(npm -v))"
  fi

  # Ensure npm global install target is writable (fallback to $HOME/.local/npm-global without sudo)
  local global_prefix
  global_prefix="$(npm prefix -g)"
  if [ ! -w "$global_prefix" ] && [ ! -w "$global_prefix/lib/node_modules" ] && [ "$HAS_SUDO" -eq 0 ]; then
    CUSTOM_NPM_PREFIX="$HOME/.local/npm-global"
    mkdir -p "$CUSTOM_NPM_PREFIX/bin" "$CUSTOM_NPM_PREFIX/lib/node_modules"
    export NPM_CONFIG_PREFIX="$CUSTOM_NPM_PREFIX"
    export PATH="$CUSTOM_NPM_PREFIX/bin:$PATH"
    EXTRA_PATH_DIRS+=("$CUSTOM_NPM_PREFIX/bin")
  fi
  NODE_GLOBAL_ROOT="$(npm root -g)"
  export NODE_PATH="${NODE_GLOBAL_ROOT}${NODE_PATH:+:$NODE_PATH}"
}

npm_install_global() {
  local pkg="$1"
  local global_prefix
  global_prefix="$(npm prefix -g)"
  if [ -w "$global_prefix" ] || [ -w "$global_prefix/lib/node_modules" ]; then
    npm install -g --no-audit --no-fund "$pkg"
  elif [ "$HAS_SUDO" -eq 1 ]; then
    run_root env PATH="$PATH" npm install -g --no-audit --no-fund "$pkg"
  else
    NPM_CONFIG_PREFIX="$HOME/.local/npm-global" npm install -g --no-audit --no-fund "$pkg"
  fi
}

install_playwright_and_chromium() {
  mkdir -p "$PW_BROWSERS_DIR"
  export PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR"

  if ! NODE_PATH="$NODE_GLOBAL_ROOT" node -e "require('playwright')" >/dev/null 2>&1; then
    log "Installing Playwright npm package..."
    npm_install_global playwright
  else
    log "Playwright npm package already available at $NODE_GLOBAL_ROOT/playwright"
  fi

  local pw_cli
  pw_cli="$(npm prefix -g)/bin/playwright"
  if [ ! -x "$pw_cli" ]; then
    pw_cli="$(command -v playwright || true)"
  fi

  # Check whether the Chromium binary expected by this Playwright version is already installed
  if NODE_PATH="$NODE_GLOBAL_ROOT" PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR" \
    node -e "const fs=require('fs'), {chromium}=require('playwright'); process.exit(fs.existsSync(chromium.executablePath()) ? 0 : 1)" \
    >/dev/null 2>&1; then
    log "Playwright Chromium already installed in $PW_BROWSERS_DIR"
  else
    log "Installing Playwright Chromium browser into $PW_BROWSERS_DIR..."
    if [ "$HAS_SUDO" -eq 1 ]; then
      run_root env PATH="$PATH" PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR" \
        "$pw_cli" install-deps chromium >/dev/null 2>&1 || true
    fi
    PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR" "$pw_cli" install chromium
  fi
}

install_glslang_validator() {
  if command -v glslangValidator >/dev/null 2>&1; then
    log "glslangValidator already installed at $(command -v glslangValidator)"
    return 0
  fi

  if [ "$HAS_SUDO" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
    log "Installing glslang-tools (glslangValidator) via apt..."
    apt_install glslang-tools
  else
    log "No sudo/apt available; installing glslangValidator into $LOCAL_BIN..."
    local latest_url tag tmp_dir bin_path
    latest_url="$(curl -fsSLI -o /dev/null -w '%{url_effective}' https://github.com/KhronosGroup/glslang/releases/latest 2>/dev/null || true)"
    tag="${latest_url##*/}"
    if [ -z "$tag" ] || [ "$tag" = "latest" ]; then
      tag="$GLSLANG_FALLBACK_TAG"
    fi
    tmp_dir="$(mktemp -d -t glslang.XXXXXX)"
    trap 'rm -rf "$tmp_dir"' RETURN
    curl -fsSL "https://github.com/KhronosGroup/glslang/releases/download/${tag}/glslang-main-linux-Release.zip" \
      -o "$tmp_dir/glslang.zip"
    unzip -q "$tmp_dir/glslang.zip" -d "$tmp_dir/out"
    bin_path="$(find "$tmp_dir/out" -type f \( -name 'glslangValidator' -o -name 'glslang' \) | head -n 1)"
    [ -n "$bin_path" ] || die "glslangValidator binary not found in release archive."
    install -m 0755 "$bin_path" "$LOCAL_BIN/glslangValidator"
    rm -rf "$tmp_dir"
    trap - RETURN
  fi
  log "glslangValidator ready at $(command -v glslangValidator)"
}

install_blender() {
  if command -v blender >/dev/null 2>&1; then
    log "blender already installed at $(command -v blender)"
    return 0
  fi
  if [ -x "$HOME/.local/blender/blender" ]; then
    ln -sfn "$HOME/.local/blender/blender" "$LOCAL_BIN/blender"
    log "blender already installed at $HOME/.local/blender/blender"
    return 0
  fi

  if [ "$HAS_SUDO" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
    log "Installing blender via apt..."
    apt_install blender
  else
    [ "$ARCH" = "x86_64" ] || [ "$ARCH" = "amd64" ] || die "No sudo available and official Blender tarball fallback only supports x86_64."
    log "No sudo/apt available; installing Blender into $HOME/.local/blender..."
    local tmp_tar
    tmp_tar="$(mktemp -t blender.XXXXXX.tar.xz)"
    trap 'rm -f "$tmp_tar"' RETURN
    curl -fsSL "$BLENDER_FALLBACK_URL" -o "$tmp_tar"
    rm -rf "$HOME/.local/blender"
    mkdir -p "$HOME/.local/blender"
    tar -xJf "$tmp_tar" -C "$HOME/.local/blender" --strip-components=1
    ln -sfn "$HOME/.local/blender/blender" "$LOCAL_BIN/blender"
    rm -f "$tmp_tar"
    trap - RETURN
  fi
  log "blender ready at $(command -v blender)"
}

install_gltf_transform() {
  if command -v gltf-transform >/dev/null 2>&1; then
    log "@gltf-transform/cli already installed at $(command -v gltf-transform)"
    return 0
  fi
  log "Installing @gltf-transform/cli..."
  npm_install_global @gltf-transform/cli
  log "@gltf-transform/cli ready at $(command -v gltf-transform)"
}

install_codex_cli() {
  if command -v codex >/dev/null 2>&1; then
    log "@openai/codex already installed at $(command -v codex)"
  else
    log "Installing @openai/codex..."
    npm_install_global @openai/codex
    log "@openai/codex ready at $(command -v codex)"
  fi

  # Only generate ~/.codex/config.toml when CODEX_ZQUANT_KEY is provided via environment.
  # Never hardcode or log any API key in this script.
  if [ -n "${CODEX_ZQUANT_KEY:-}" ]; then
    local codex_dir="$HOME/.codex"
    local codex_cfg="$codex_dir/config.toml"
    mkdir -p "$codex_dir"
    chmod 700 "$codex_dir"
    (
      umask 077
      cat <<EOF > "$codex_cfg"
model = "gpt-6.3-astra"
model_provider = "zquant"

[model_providers.zquant]
name = "ZQuant API"
base_url = "https://sub2api.zquant.site/v1"
wire_api = "responses"
requires_openai_auth = false
http_headers = { Authorization = "Bearer ${CODEX_ZQUANT_KEY}" }
EOF
    )
    chmod 600 "$codex_cfg"
    log "Generated $codex_cfg (mode 600) from CODEX_ZQUANT_KEY environment variable."
  else
    log "CODEX_ZQUANT_KEY not set; leaving ~/.codex/config.toml unchanged."
  fi
}

persist_shell_env() {
  local marker_start="# >>> setup-android.sh >>>"
  local marker_end="# <<< setup-android.sh <<<"

  local extra_path_prefix=""
  local dir
  for dir in "${EXTRA_PATH_DIRS[@]}"; do
    extra_path_prefix="${dir}:${extra_path_prefix}"
  done

  local npm_prefix_line=""
  if [ -n "$CUSTOM_NPM_PREFIX" ]; then
    npm_prefix_line="export NPM_CONFIG_PREFIX=\"${CUSTOM_NPM_PREFIX}\""
  fi

  local env_block
  env_block=$(cat <<EOF
${marker_start}
export JAVA_HOME="${JDK17_HOME}"
export ANDROID_HOME="${SDK_DIR}"
export ANDROID_SDK_ROOT="${SDK_DIR}"
export PLAYWRIGHT_BROWSERS_PATH="${PW_BROWSERS_DIR}"
export NODE_PATH="${NODE_GLOBAL_ROOT}\${NODE_PATH:+:\$NODE_PATH}"
${npm_prefix_line}
export PATH="${extra_path_prefix}\$JAVA_HOME/bin:\$ANDROID_HOME/cmdline-tools/latest/bin:\$ANDROID_HOME/platform-tools:\$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS_VER}:\$HOME/.local/bin:\$PATH"
${marker_end}
EOF
)

  # Allow non-interactive bash shells sourcing ~/.bashrc (via BASH_ENV) to load these exports
  if [ -f "$HOME/.bashrc" ]; then
    sed -i '/case \$- in/,/esac/d' "$HOME/.bashrc" 2>/dev/null || true
  fi

  local rc_file
  for rc_file in "$HOME/.bashrc" "$HOME/.profile"; do
    touch "$rc_file"
    if grep -qF "$marker_start" "$rc_file"; then
      local tmp_rc
      tmp_rc="$(mktemp)"
      awk -v start="$marker_start" -v end="$marker_end" '
        $0 == start { skip = 1; next }
        $0 == end   { skip = 0; next }
        !skip       { print }
      ' "$rc_file" > "$tmp_rc"
      mv "$tmp_rc" "$rc_file"
    fi
    printf '\n%s\n' "$env_block" >> "$rc_file"
  done

  export JAVA_HOME="$JDK17_HOME"
  export ANDROID_HOME="$SDK_DIR"
  export ANDROID_SDK_ROOT="$SDK_DIR"
  export PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR"
  export NODE_PATH="${NODE_GLOBAL_ROOT}${NODE_PATH:+:$NODE_PATH}"
  export PATH="${extra_path_prefix}$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS_VER}:$HOME/.local/bin:$PATH"
}

verify_glslang() {
  local tmp_vert
  tmp_vert="$(mktemp -t shader_check.XXXXXX.vert)"
  trap 'rm -f "$tmp_vert"' RETURN
  cat <<'EOF' > "$tmp_vert"
#version 300 es
precision highp float;
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
EOF
  glslangValidator --version | head -n 2
  glslangValidator "$tmp_vert"
  rm -f "$tmp_vert"
  trap - RETURN
}

verify_playwright_webgl2() {
  local out_png="${WEBGL2_CHECK_PNG:-/tmp/playwright-webgl2-check.png}"
  log "Running headless Playwright + Chromium WebGL2 non-black screenshot test..."
  NODE_PATH="$NODE_GLOBAL_ROOT" PLAYWRIGHT_BROWSERS_PATH="$PW_BROWSERS_DIR" \
  WEBGL2_OUT_PNG="$out_png" node - <<'EOF'
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const outPng = process.env.WEBGL2_OUT_PNG;
  const consoleErrors = [];
  const pageErrors = [];

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setContent(`<!doctype html>
<html>
<body style="margin:0;overflow:hidden;background:#000;">
<canvas id="c" width="320" height="240"></canvas>
<script>
  const canvas = document.getElementById('c');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true });
  if (!gl) throw new Error('WebGL2 context creation failed');

  const vsSrc = \`#version 300 es
    in vec2 aPos;
    in vec3 aCol;
    out vec3 vCol;
    void main() {
      vCol = aCol;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }\`;
  const fsSrc = \`#version 300 es
    precision highp float;
    in vec3 vCol;
    out vec4 outColor;
    void main() {
      outColor = vec4(vCol, 1.0);
    }\`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  gl.useProgram(prog);

  const verts = new Float32Array([
     0.0,  0.75,  1.0, 0.25, 0.45,
    -0.75, -0.65, 0.20, 0.85, 0.55,
     0.75, -0.65, 0.25, 0.55, 1.00,
  ]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(prog, 'aPos');
  const colLoc = gl.getAttribLocation(prog, 'aCol');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(colLoc);
  gl.vertexAttribPointer(colLoc, 3, gl.FLOAT, false, 20, 8);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0.18, 0.52, 0.88, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.finish();

  const pixels = new Uint8Array(canvas.width * canvas.height * 4);
  gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let nonBlack = 0;
  const distinct = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (r > 10 || g > 10 || b > 10) nonBlack++;
    distinct.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
  }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.__webgl2Result = {
    version: gl.getParameter(gl.VERSION),
    renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    totalPixels: canvas.width * canvas.height,
    nonBlackPixels: nonBlack,
    distinctBuckets: distinct.size,
  };
</script>
</body>
</html>`);

    const info = await page.evaluate(() => window.__webgl2Result);
    await page.screenshot({ path: outPng });

    const stat = fs.statSync(outPng);
    const pngBytes = fs.readFileSync(outPng);
    const isPng = pngBytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

    if (!isPng || stat.size < 500) {
      throw new Error(`Invalid screenshot file: size=${stat.size}, isPng=${isPng}`);
    }
    if (!info || info.nonBlackPixels < info.totalPixels * 0.5 || info.distinctBuckets < 10) {
      throw new Error(`WebGL2 output appears blank/black: ${JSON.stringify(info)}`);
    }
    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(`Browser errors detected: console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(pageErrors)}`);
    }

    console.log(
      `[setup-android] WebGL2 OK: ${info.version} | ${info.renderer} | ` +
      `nonBlack=${info.nonBlackPixels}/${info.totalPixels} | colors=${info.distinctBuckets} | ` +
      `png=${outPng} (${stat.size} bytes)`
    );
  } finally {
    await browser.close();
  }
})();
EOF
}

verify_tools() {
  log "Verifying installed Android & Web 3D toolchain..."
  java -version
  javac -version
  sdkmanager --version
  adb --version | head -n 2
  apktool --version
  apksigner --version
  node -v
  npm -v
  verify_glslang
  blender --background --version | head -n 2
  gltf-transform --version
  codex --version
  verify_playwright_webgl2
}

main() {
  log "Starting cloud Android & Web 3D setup (HAS_SUDO=$HAS_SUDO, ARCH=$ARCH, SDK_DIR=$SDK_DIR, BIN_DIR=$BIN_DIR)"
  ensure_base_tools
  install_jdk17
  export JAVA_HOME="$JDK17_HOME"
  export PATH="$JAVA_HOME/bin:$PATH"
  install_android_sdk
  install_apktool
  install_apksigner
  install_nodejs
  install_playwright_and_chromium
  install_glslang_validator
  install_blender
  install_gltf_transform
  install_codex_cli
  persist_shell_env
  verify_tools
  log "Android & Web 3D development environment is ready."
}

main "$@"
