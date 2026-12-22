import {
  type ConfigState,
  FIRE_PACKAGES,
  HOMEBREW_ROMS,
  PROTECTED_PACKAGES,
  isValidIpv4,
  isValidPackageName,
  isValidPort,
} from "./config";

function sanitizeForBashSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export function generateCommandScript(config: ConfigState): string {
  const ip = isValidIpv4(config.ip) ? config.ip.trim() : "192.168.1.150";
  const port = isValidPort(config.port) ? config.port.trim() : "5555";
  const allowedIds = new Set(FIRE_PACKAGES.map((p) => p.id));
  const protectedSet = new Set<string>(PROTECTED_PACKAGES);

  const packagesToDisable = config.disabledPackages.filter(
    (pkg) =>
      allowedIds.has(pkg) &&
      !protectedSet.has(pkg) &&
      isValidPackageName(pkg),
  );

  const selectedRoms = config.installHomebrewRoms
    ? HOMEBREW_ROMS.filter((r) => config.selectedRoms.includes(r.id))
    : [];

  const apps = config.installApps ? new Set(config.selectedApps) : new Set<string>();
  const shouldDownloadRetroArch = apps.has("retroarch");
  const shouldPushRoms = selectedRoms.length > 0;

  const lines: string[] = [
    "#!/bin/bash",
    "# =============================================================================",
    "# FireStick Minimal & Gamer Configurator (v2) — Script macOS (.command)",
    "# Target: Fire TV Stick 3.ª Gen (AFTSSS/sheldonp) y Lite (S3L46N/sheldon)",
    "# SO: Fire OS 7 (Android 9 / API 28) | ABI: armeabi-v7a (32-bit)",
    "# =============================================================================",
    "",
    `IP=${sanitizeForBashSingleQuote(ip)}`,
    `PORT=${sanitizeForBashSingleQuote(port)}`,
    'TARGET="${IP}:${PORT}"',
    'TIMESTAMP="$(date +%Y%m%d-%H%M%S)"',
    'BACKUP_DIR="${HOME}/FireStickBackup-${TIMESTAMP}"',
    'APK_DIR="${HOME}/Downloads/FireStickAPKs"',
    'ROM_DIR="${HOME}/Downloads/FireStickROMs"',
    'REVERT_SCRIPT="${BACKUP_DIR}/revertir-${TIMESTAMP}.command"',
    "",
    'echo "========================================================="',
    'echo "  FireStick Minimal & Gamer Configurator (v2)"',
    'echo "  Objetivo: ${TARGET}"',
    'echo "========================================================="',
    'echo ""',
    "",
    "# 1. Detectar binario ADB",
    'ADB=""',
    'if command -v adb >/dev/null 2>&1; then',
    '  ADB="$(command -v adb)"',
    'elif [ -x "/opt/homebrew/bin/adb" ]; then',
    '  ADB="/opt/homebrew/bin/adb"',
    'elif [ -x "/usr/local/bin/adb" ]; then',
    '  ADB="/usr/local/bin/adb"',
    'elif [ -x "${HOME}/Library/Android/sdk/platform-tools/adb" ]; then',
    '  ADB="${HOME}/Library/Android/sdk/platform-tools/adb"',
    "fi",
    "",
    'if [ -z "$ADB" ]; then',
    '  echo "[ERROR] No se encontró adb. Instálalo con: brew install android-platform-tools"',
    '  read -r -p "Pulsa Enter para salir..." _',
    "  exit 1",
    "fi",
    'echo "[OK] ADB encontrado: $ADB"',
    "",
    "# 2. Conectar y verificar autorización RSA",
    '"$ADB" connect "$TARGET"',
    'DEVICE_STATE="$("$ADB" devices | awk -v t="$TARGET" \'$1==t {print $2}\')"',
    'if [ "$DEVICE_STATE" = "unauthorized" ]; then',
    '  echo ""',
    '  echo "[AVISO] El Fire Stick pide autorización ADB en la pantalla del TV."',
    '  echo "        Marca \"Permitir siempre\" y pulsa OK en el mando."',
    '  read -r -p "Cuando lo aceptes, pulsa Enter para continuar..." _',
    '  DEVICE_STATE="$("$ADB" devices | awk -v t="$TARGET" \'$1==t {print $2}\')"',
    "fi",
    "",
    'if [ "$DEVICE_STATE" != "device" ]; then',
    '  echo "[ERROR] Dispositivo no disponible (estado: ${DEVICE_STATE:-desconectado})."',
    '  echo "        Comprueba que la IP sea correcta y Depuración ADB esté activa."',
    '  read -r -p "Pulsa Enter para salir..." _',
    "  exit 1",
    "fi",
    "",
    'echo "[OK] Conectado a $TARGET"',
    'MODEL="$("$ADB" -s "$TARGET" shell getprop ro.product.model | tr -d "\\r")"',
    'FIREOS="$("$ADB" -s "$TARGET" shell getprop ro.build.version.name | tr -d "\\r")"',
    'ABILIST="$("$ADB" -s "$TARGET" shell getprop ro.product.cpu.abilist | tr -d "\\r")"',
    'echo "     Modelo: ${MODEL:-desconocido} | SO: ${FIREOS:-desconocido}"',
    'echo "     ABI:    ${ABILIST:-desconocido}"',
    'case "$ABILIST" in',
    '  *armeabi-v7a*) echo "[OK] Arquitectura 32-bit armeabi-v7a confirmada." ;;',
    '  *) echo "[AVISO] ABI inesperado (${ABILIST}). Verifica compatibilidad antes de instalar APKs." ;;',
    "esac",
    "",
    "# 3. Crear respaldo y script de reversión",
    'mkdir -p "$BACKUP_DIR"',
    '"$ADB" -s "$TARGET" shell pm list packages -f > "${BACKUP_DIR}/packages_before.txt"',
    '"$ADB" -s "$TARGET" shell pm list packages -d > "${BACKUP_DIR}/disabled_before.txt"',
    '"$ADB" -s "$TARGET" shell settings list global > "${BACKUP_DIR}/settings_global_before.txt"',
    '"$ADB" -s "$TARGET" shell settings list secure > "${BACKUP_DIR}/settings_secure_before.txt"',
    "",
    'cat <<EOF > "$REVERT_SCRIPT"',
    "#!/bin/bash",
    'ADB="$ADB"',
    'TARGET="$TARGET"',
    '"$ADB" connect "$TARGET" >/dev/null 2>&1 || true',
    'echo "Revirtiendo cambios en $TARGET..."',
    "EOF",
    'chmod +x "$REVERT_SCRIPT"',
    'echo "[OK] Backup guardado en: $BACKUP_DIR"',
    "",
    "# Helper: verificar si un paquete existe",
    "pkg_exists() {",
    '  "$ADB" -s "$TARGET" shell pm path "$1" >/dev/null 2>&1',
    "}",
    "",
    "# Helper: deshabilitar paquete sin abortar si Fire OS lo protege",
    "safe_disable() {",
    '  local pkg="$1"',
    '  if ! pkg_exists "$pkg"; then',
    '    echo "  [NO INSTALADO] $pkg"',
    "    return 0",
    "  fi",
    '  local out',
    '  out="$("$ADB" -s "$TARGET" shell pm disable-user --user 0 "$pkg" 2>&1)"',
    '  if echo "$out" | grep -qi "new state: disabled"; then',
    '    echo "  [OK] $pkg deshabilitado"',
    '    echo "\\"$ADB\\" -s \\"$TARGET\\" shell pm enable $pkg" >> "$REVERT_SCRIPT"',
    "  else",
    '    echo "  [PROTEGIDO / ERROR] $pkg -> $(echo "$out" | tr -d "\\r" | head -n 1)"',
    "  fi",
    "}",
    "",
    "# Helper: verificar que un archivo descargado sea un APK (ZIP) válido",
    "is_valid_apk() {",
    '  [ -s "$1" ] && head -c 2 "$1" | grep -q "PK"',
    "}",
    "",
    "# Helper: descargar asset desde GitHub API (releases/latest)",
    "fetch_github_apk() {",
    '  local repo="$1"',
    '  local pattern="$2"',
    '  local out="$3"',
    '  local url',
    '  url="$(curl -fsSL "https://api.github.com/repos/${repo}/releases/latest" | python3 -c "import json,re,sys; d=json.load(sys.stdin); pat=re.compile(sys.argv[1], re.I); urls=[a[\x27browser_download_url\x27] for a in d.get(\x27assets\x27,[]) if a[\x27name\x27].endswith(\x27.apk\x27) and pat.search(a[\x27name\x27])]; print(urls[0] if urls else \x27\x27)" "$pattern" 2>/dev/null)"',
    '  if [ -z "$url" ]; then',
    '    echo "  [AVISO] No se encontró asset APK para ${repo} (filtro: ${pattern})."',
    "    return 1",
    "  fi",
    '  echo "  -> Descargando: $url"',
    '  curl -fL --retry 2 -o "$out" "$url" || return 1',
    '  if is_valid_apk "$out"; then',
    "    return 0",
    "  else",
    '    rm -f "$out"',
    "    return 1",
    "  fi",
    "}",
    "",
    "# Helper: instalar APK",
    "install_apk() {",
    '  local apk="$1"',
    '  local label="$2"',
    '  if [ ! -f "$apk" ]; then return 1; fi',
    '  echo "  -> Instalando ${label}..."',
    '  if "$ADB" -s "$TARGET" install -r "$apk"; then',
    '    echo "  [OK] ${label} instalado"',
    "  else",
    '    echo "  [ERROR] No se pudo instalar ${label}"',
    "  fi",
    "}",
    "",
    "# 4. Debloat selectivo reversible (pm disable-user --user 0)",
    'echo ""',
    'echo "--- Paso 1: Debloat selectivo (reversible) ---"',
  ];

  if (packagesToDisable.length === 0) {
    lines.push('echo "  (Sin paquetes seleccionados)"');
  } else {
    for (const pkg of packagesToDisable) {
      lines.push(`safe_disable ${sanitizeForBashSingleQuote(pkg)}`);
    }
  }

  lines.push(
    "",
    "# 5. Privacidad y reducción de seguimiento (soportado en Fire OS 7)",
  );
  if (config.privacyHardening) {
    lines.push(
      'echo ""',
      'echo "--- Paso 2: Privacidad y reducción de telemetría ---"',
      '"$ADB" -s "$TARGET" shell settings put secure limit_ad_tracking 1',
      '"$ADB" -s "$TARGET" shell settings put secure non_amz_limit_ad_tracking 1',
      '"$ADB" -s "$TARGET" shell settings put secure usage_metrics_marketing_enabled 0',
      '"$ADB" -s "$TARGET" shell settings put secure pact_usage_collection_enabled 0',
      'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put secure limit_ad_tracking 0" >> "$REVERT_SCRIPT"',
      'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put secure non_amz_limit_ad_tracking 0" >> "$REVERT_SCRIPT"',
      'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put secure usage_metrics_marketing_enabled 1" >> "$REVERT_SCRIPT"',
      'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put secure pact_usage_collection_enabled 1" >> "$REVERT_SCRIPT"',
      'echo "[OK] Ajustes de privacidad aplicados"',
    );
  } else {
    lines.push('echo "  (Privacidad omitida)"');
  }

  lines.push(
    "",
    "# 6. Escalas de animación (fluidez)",
    'echo ""',
    `echo "--- Paso 3: Escalas de animación a ${config.animationScale} ---"`,
    `"$ADB" -s "$TARGET" shell settings put global window_animation_scale ${sanitizeForBashSingleQuote(config.animationScale)}`,
    `"$ADB" -s "$TARGET" shell settings put global transition_animation_scale ${sanitizeForBashSingleQuote(config.animationScale)}`,
    `"$ADB" -s "$TARGET" shell settings put global animator_duration_scale ${sanitizeForBashSingleQuote(config.animationScale)}`,
    'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put global window_animation_scale 1.0" >> "$REVERT_SCRIPT"',
    'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put global transition_animation_scale 1.0" >> "$REVERT_SCRIPT"',
    'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put global animator_duration_scale 1.0" >> "$REVERT_SCRIPT"',
    'echo "[OK] Animaciones configuradas"',
  );

  if (config.highTextContrast) {
    lines.push(
      "",
      "# 7. Accesibilidad: alto contraste de texto (no afecta al HDR HDMI)",
      'echo ""',
      'echo "--- Paso 4: Alto contraste de texto ---"',
      '"$ADB" -s "$TARGET" shell settings put secure high_text_contrast_enabled 1',
      'echo "\\"$ADB\\" -s \\"$TARGET\\" shell settings put secure high_text_contrast_enabled 0" >> "$REVERT_SCRIPT"',
      'echo "[OK] Alto contraste de texto activado"',
    );
  }

  if (apps.size > 0) {
    lines.push(
      "",
      "# 8. Descarga e instalación de apps (APKs armeabi-v7a / universales)",
      'echo ""',
      'echo "--- Paso 5: Apps seleccionadas ---"',
      'mkdir -p "$APK_DIR"',
    );

    if (shouldDownloadRetroArch) {
      lines.push(
        'echo "[RetroArch 32-bit]"',
        'RA_VER="$(curl -fsSL "https://buildbot.libretro.com/stable/" | python3 -c "import re,sys; vs=sorted(set(re.findall(r\x27/stable/(\\d+\\.\\d+\\.\\d+)/\x27, sys.stdin.read())), key=lambda v: tuple(map(int, v.split(\x27.\x27)))); print(vs[-1] if vs else \x27\x27)" 2>/dev/null)"',
        'if [ -n "$RA_VER" ]; then',
        '  RA_URL="https://buildbot.libretro.com/stable/${RA_VER}/android/RetroArch_ra32.apk"',
        '  echo "  -> Descargando RetroArch ${RA_VER} (32-bit): $RA_URL"',
        '  if curl -fL --retry 2 -o "${APK_DIR}/RetroArch_ra32.apk" "$RA_URL" && is_valid_apk "${APK_DIR}/RetroArch_ra32.apk"; then',
        '    install_apk "${APK_DIR}/RetroArch_ra32.apk" "RetroArch 32-bit (${RA_VER})"',
        "  else",
        '    echo "  [AVISO] Falló la descarga de RetroArch. Descarga manual: https://buildbot.libretro.com/stable/"',
        "  fi",
        "else",
        '  echo "  [AVISO] No se pudo detectar la última versión estable en buildbot.libretro.com"',
        "fi",
      );
    }

    if (apps.has("smarttube")) {
      lines.push(
        'echo "[SmartTube]"',
        'if fetch_github_apk "yuliskov/SmartTube" "armeabi-v7a" "${APK_DIR}/SmartTube_arm32.apk" || fetch_github_apk "yuliskov/SmartTube" "stable" "${APK_DIR}/SmartTube_arm32.apk"; then',
        '  install_apk "${APK_DIR}/SmartTube_arm32.apk" "SmartTube"',
        "else",
        '  echo "  [AVISO] Descarga manual: https://github.com/yuliskov/SmartTube/releases"',
        "fi",
      );
    }

    if (apps.has("projectivy")) {
      lines.push(
        'echo "[Projectivy Launcher]"',
        'if fetch_github_apk "spocky/miproja1" "Projectivy.*\\.apk$|\\.apk$" "${APK_DIR}/ProjectivyLauncher.apk"; then',
        '  install_apk "${APK_DIR}/ProjectivyLauncher.apk" "Projectivy Launcher"',
        "else",
        '  echo "  [AVISO] Descarga manual: https://github.com/spocky/miproja1/releases"',
        "fi",
      );
    }

    if (apps.has("aurora")) {
      lines.push(
        'echo "[Aurora Store]"',
        'AURORA_URL="$(curl -fsSL "https://gitlab.com/api/v4/projects/AuroraOSS%2FAuroraStore/releases" | python3 -c "import json,sys; rels=json.load(sys.stdin); links=[l[\x27direct_asset_url\x27] or l[\x27url\x27] for r in rels for l in r.get(\x27assets\x27,{}).get(\x27links\x27,[]) if \x27.apk\x27 in l.get(\x27name\x27,\x27\x27).lower() or \x27.apk\x27 in l.get(\x27url\x27,\x27\x27).lower()]; print(links[0] if links else \x27\x27)" 2>/dev/null)"',
        'if [ -n "$AURORA_URL" ] && curl -fL --retry 2 -o "${APK_DIR}/AuroraStore.apk" "$AURORA_URL" && is_valid_apk "${APK_DIR}/AuroraStore.apk"; then',
        '  install_apk "${APK_DIR}/AuroraStore.apk" "Aurora Store"',
        "else",
        '  echo "  [AVISO] Descarga manual: https://gitlab.com/AuroraOSS/AuroraStore/-/releases"',
        "fi",
      );
    }

    if (apps.has("fdroid")) {
      lines.push(
        'echo "[F-Droid]"',
        'if curl -fL --retry 2 -o "${APK_DIR}/F-Droid.apk" "https://f-droid.org/F-Droid.apk" && is_valid_apk "${APK_DIR}/F-Droid.apk"; then',
        '  install_apk "${APK_DIR}/F-Droid.apk" "F-Droid"',
        "else",
        '  echo "  [AVISO] Descarga manual: https://f-droid.org/"',
        "fi",
      );
    }

    if (apps.has("brave")) {
      lines.push(
        'echo "[Brave Browser (Monoarm / 32-bit)]"',
        'if fetch_github_apk "brave/brave-browser" "Monoarm\\.apk$" "${APK_DIR}/BraveMonoarm.apk"; then',
        '  install_apk "${APK_DIR}/BraveMonoarm.apk" "Brave Browser"',
        "else",
        '  echo "  [AVISO] Descarga manual: https://github.com/brave/brave-browser/releases"',
        "fi",
      );
    }
  }

  if (shouldPushRoms) {
    lines.push(
      "",
      "# 9. Descargar y copiar ROMs de prueba legales (homebrew)",
      'echo ""',
      'echo "--- Paso 6: ROMs homebrew de prueba (NES / GBA) ---"',
      'mkdir -p "${ROM_DIR}/NES" "${ROM_DIR}/GBA"',
      '"$ADB" -s "$TARGET" shell mkdir -p /sdcard/ROMs/NES /sdcard/ROMs/GBA',
    );
    for (const rom of selectedRoms) {
      const localPath = `"${"${ROM_DIR}"}/${rom.system}/${rom.filename}"`;
      const remotePath = `"/sdcard/ROMs/${rom.system}/${rom.filename}"`;
      lines.push(
        `echo "  -> ${rom.name} (${rom.system})"`,
        `if curl -fL --retry 2 -o ${localPath} ${sanitizeForBashSingleQuote(rom.url)} && [ -s ${localPath} ]; then`,
        `  "$ADB" -s "$TARGET" push ${localPath} ${remotePath} >/dev/null && echo "  [OK] Copiado a ${remotePath}"`,
        "else",
        `  echo "  [AVISO] No se pudo descargar ${rom.name}"`,
        "fi",
      );
    }
    lines.push(
      'echo "  [TIP] En RetroArch: Cargar núcleo -> NES (FCEUmm/Nestopia) o GBA (mGBA/gpSP) -> Cargar contenido -> /sdcard/ROMs"',
    );
  }

  if (config.openBluetooth) {
    lines.push(
      "",
      "# 10. Abrir ajustes Bluetooth (con aviso Fire OS 7)",
      'echo ""',
      'echo "--- Paso final: Ajustes Bluetooth ---"',
      '"$ADB" -s "$TARGET" shell am start -a android.settings.BLUETOOTH_SETTINGS >/dev/null 2>&1 || true',
      'echo "  Si no aparece el asistente de mando de Fire TV, ve a:"',
      'echo "  Configuración -> Mandos y dispositivos Bluetooth -> Otros dispositivos Bluetooth"',
    );
  }

  lines.push(
    "",
    'echo ""',
    'echo "========================================================="',
    'echo "  Configuración finalizada."',
    'echo "  Backup:   $BACKUP_DIR"',
    'echo "  Revertir: $REVERT_SCRIPT"',
    'echo "========================================================="',
    'echo "Almacenamiento libre en /data:"',
    '"$ADB" -s "$TARGET" shell df -h /data',
    'echo ""',
    'read -r -p "Pulsa Enter para cerrar..." _',
    "",
  );

  return lines.join("\n");
}
