#!/usr/bin/env bash
set -euo pipefail

# Android development environment bootstrap script (idempotent, non-interactive).
# Installs / verifies:
#   - JDK 17
#   - Android SDK command-line tools (platform-tools, platforms;android-34, build-tools;34.0.0)
#   - apktool
#   - apksigner
# Falls back cleanly to $HOME when passwordless sudo / root is unavailable.

ANDROID_PLATFORM="platforms;android-34"
ANDROID_BUILD_TOOLS_VER="34.0.0"
ANDROID_BUILD_TOOLS="build-tools;${ANDROID_BUILD_TOOLS_VER}"
CMDLINE_TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
APKTOOL_FALLBACK_VER="3.0.3"
APKTOOL_WRAPPER_URL="https://raw.githubusercontent.com/iBotPeaches/Apktool/master/scripts/linux/apktool"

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
  x86_64|amd64)   ADOPTIUM_ARCH="x64" ;;
  aarch64|arm64)  ADOPTIUM_ARCH="aarch64" ;;
  *)              die "Unsupported CPU architecture: $ARCH" ;;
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
  for cmd in curl unzip tar; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      missing+=("$cmd")
    fi
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    if [ "$HAS_SUDO" -eq 1 ] && command -v apt-get >/dev/null 2>&1; then
      log "Installing base tools via apt: ${missing[*]}"
      apt_install "${missing[@]}" ca-certificates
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
  # Glob fallback for other distro JVM directories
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

persist_shell_env() {
  local marker_start="# >>> setup-android.sh >>>"
  local marker_end="# <<< setup-android.sh <<<"
  local env_block
  env_block=$(cat <<EOF
${marker_start}
export JAVA_HOME="${JDK17_HOME}"
export ANDROID_HOME="${SDK_DIR}"
export ANDROID_SDK_ROOT="${SDK_DIR}"
export PATH="\$JAVA_HOME/bin:\$ANDROID_HOME/cmdline-tools/latest/bin:\$ANDROID_HOME/platform-tools:\$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS_VER}:\$HOME/.local/bin:\$PATH"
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
  export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/build-tools/${ANDROID_BUILD_TOOLS_VER}:$HOME/.local/bin:$PATH"
}

verify_tools() {
  log "Verifying installed toolchain..."
  java -version
  javac -version
  sdkmanager --version
  adb --version | head -n 2
  apktool --version
  apksigner --version
}

main() {
  log "Starting Android environment setup (HAS_SUDO=$HAS_SUDO, ARCH=$ARCH, SDK_DIR=$SDK_DIR, BIN_DIR=$BIN_DIR)"
  ensure_base_tools
  install_jdk17
  export JAVA_HOME="$JDK17_HOME"
  export PATH="$JAVA_HOME/bin:$PATH"
  install_android_sdk
  install_apktool
  install_apksigner
  persist_shell_env
  verify_tools
  log "Android development environment is ready."
}

main "$@"
