export type AnimationScale = "0.0" | "0.5" | "1.0";

export type PackageGroup = "extras" | "ads" | "telemetry" | "optional";

export interface FirePackage {
  id: string;
  label: string;
  group: PackageGroup;
  description: string;
  warning?: string;
  defaultEnabled: boolean; // true = disable this bloat package by default
}

export interface OptionalApp {
  id: string;
  name: string;
  abiNote: string;
  description: string;
  officialUrl: string;
  warning?: string;
  recommended?: boolean;
  defaultSelected: boolean;
}

export interface HomebrewRom {
  id: string;
  name: string;
  system: "NES" | "GBA";
  filename: string;
  genre: string;
  url: string;
  licenseNote: string;
  defaultSelected: boolean;
}

export interface ConfigState {
  ip: string;
  port: string;
  animationScale: AnimationScale;
  privacyHardening: boolean;
  highTextContrast: boolean;
  openBluetooth: boolean;
  installApps: boolean;
  selectedApps: string[];
  installHomebrewRoms: boolean;
  selectedRoms: string[];
  disabledPackages: string[];
  restorePackage: string;
}

export const PROTECTED_PACKAGES = [
  "com.amazon.tv.launcher",
  "com.android.systemui",
  "com.amazon.tv.settings.v2",
  "com.netflix.ninja",
] as const;

export const FIRE_PACKAGES: FirePackage[] = [
  // Extras de Amazon
  {
    id: "com.amazon.firebat",
    label: "Prime Video (Firebat)",
    group: "extras",
    description: "Cliente real de Prime Video en Fire OS 7 (sheldonp).",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.bueller.music",
    label: "Amazon Music",
    group: "extras",
    description: "App preinstalada de música de Amazon.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.bueller.photos",
    label: "Amazon Photos",
    group: "extras",
    description: "Galería y sincronización de fotos en la nube.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.cloud9",
    label: "Silk Browser",
    group: "extras",
    description: "Navegador web preinstalado de Amazon.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.tv.livetv",
    label: "Live TV",
    group: "extras",
    description: "Guía e integración de televisión en directo.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.gamehub",
    label: "Game Hub / Luna",
    group: "extras",
    description: "Hub de juegos en Fire TV. Desmárcalo para conservar juegos/Luna.",
    warning: "Déjalo sin marcar si usas Amazon Luna / juegos de Amazon.",
    defaultEnabled: false,
  },
  {
    id: "com.amazon.firetv.youtube",
    label: "YouTube oficial",
    group: "extras",
    description: "Opcional: deshabilítalo si solo vas a usar SmartTube.",
    defaultEnabled: false,
  },

  // Publicidad / promos / compras
  {
    id: "com.amazon.kso.blackbird",
    label: "KSO Blackbird (Anuncios)",
    group: "ads",
    description: "Ofertas patrocinadas y promociones de pantalla.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.shoptv.client",
    label: "ShopTV Client",
    group: "ads",
    description: "Módulo de compras dentro del televisor.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.shoptv.firetv.client",
    label: "ShopTV Fire TV",
    group: "ads",
    description: "Integración adicional de tienda Amazon.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.ftvads.deeplinking",
    label: "Ads Deep Linking",
    group: "ads",
    description: "Enlaces profundos para anuncios en la interfaz.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.media.recommendations",
    label: "Recomendaciones",
    group: "ads",
    description: "Notificaciones y tarjetas de contenido recomendado.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.sneakpeek",
    label: "Sneak Peek",
    group: "ads",
    description: "Vistas previas promocionales.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.minitv.android.app",
    label: "MiniTV / Freevee (stub)",
    group: "ads",
    description: "Stub promocional detectado en sheldonp.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.hedwig",
    label: "Noticias / Hedwig (stub)",
    group: "ads",
    description: "Stub de noticias de Amazon en Fire OS 7.",
    defaultEnabled: true,
  },

  // Telemetría / métricas / logs
  {
    id: "com.amazon.device.metrics",
    label: "Device Metrics",
    group: "telemetry",
    description: "Recolección de métricas de uso del dispositivo.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.tv.fw.metrics",
    label: "Fire TV FW Metrics",
    group: "telemetry",
    description: "Métricas de firmware de Fire TV.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.client.metrics.api",
    label: "Client Metrics API",
    group: "telemetry",
    description: "API interna de envío de métricas.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.wirelessmetrics.service",
    label: "Wireless Metrics",
    group: "telemetry",
    description: "Telemetría de red inalámbrica.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.device.logmanager",
    label: "Log Manager",
    group: "telemetry",
    description: "Gestor de registros en segundo plano.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.neo.minerva.logcat",
    label: "Minerva Logcat",
    group: "telemetry",
    description: "Recopilación de logcat para telemetría.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.dp.logger",
    label: "DP Logger",
    group: "telemetry",
    description: "Servicio de logging de plataforma.",
    defaultEnabled: true,
  },
  {
    id: "com.amazon.device.crashmanager",
    label: "Crash Manager",
    group: "telemetry",
    description: "Envío automático de informes de fallos.",
    defaultEnabled: true,
  },
  {
    id: "com.fireos.usagestats.proxy",
    label: "Usage Stats Proxy",
    group: "telemetry",
    description: "Proxy de estadísticas de uso de apps.",
    defaultEnabled: true,
  },

  // Opcionales con aviso
  {
    id: "com.amazon.vizzini",
    label: "Alexa (Vizzini)",
    group: "optional",
    description: "Asistente de voz Alexa. Deshabilítalo solo si no usas el micrófono.",
    warning: "Desactiva búsqueda por voz y botón Alexa del mando.",
    defaultEnabled: false,
  },
  {
    id: "com.amazon.whisperplay.service.install",
    label: "Whisperplay Install",
    group: "optional",
    description: "Servicio auxiliar de instalación remota / casting.",
    warning: "Puede afectar a la app Fire TV del móvil o envío de contenido.",
    defaultEnabled: false,
  },
  {
    id: "com.amazon.device.software.ota",
    label: "OTA Updater",
    group: "optional",
    description: "Actualizador de sistema de Amazon.",
    warning: "En Fire OS 7.7.1.8 suele estar protegido y devolver error.",
    defaultEnabled: false,
  },
  {
    id: "com.amazon.device.software.ota.override",
    label: "OTA Idle Override",
    group: "optional",
    description: "Control de actualización en reposo.",
    warning: "Suele estar protegido en Fire OS 7.7.1.8.",
    defaultEnabled: false,
  },
  {
    id: "com.amazon.tv.forcedotaupdater.v2",
    label: "Forced OTA Updater v2",
    group: "optional",
    description: "Forzado de actualizaciones OTA.",
    warning: "Suele estar protegido en Fire OS 7.7.1.8.",
    defaultEnabled: false,
  },
];

export const OPTIONAL_APPS: OptionalApp[] = [
  {
    id: "retroarch",
    name: "RetroArch (32-bit / ra32)",
    abiNote: "armeabi-v7a (RetroArch_ra32.apk)",
    description: "Emulador retro ligero ideal para NES, SNES, GB/GBC, GBA y PS1 en Fire Stick.",
    officialUrl: "https://buildbot.libretro.com/stable/",
    recommended: true,
    defaultSelected: true,
  },
  {
    id: "smarttube",
    name: "SmartTube",
    abiNote: "armeabi-v7a / Android TV nativo",
    description: "YouTube sin anuncios, SponsorBlock y navegación fluida con mando D-pad (muy ligero en RAM).",
    officialUrl: "https://github.com/yuliskov/SmartTube/releases",
    recommended: true,
    defaultSelected: true,
  },
  {
    id: "projectivy",
    name: "Projectivy Launcher",
    abiNote: "universal / Android TV",
    description: "Interfaz limpia y minimalista sin anuncios.",
    officialUrl: "https://github.com/spocky/miproja1/releases",
    warning: "En Fire OS 7.7.1.8 el botón Home sigue protegido por Amazon; no deshabilites el launcher stock.",
    defaultSelected: true,
  },
  {
    id: "aurora",
    name: "Aurora Store",
    abiNote: "universal",
    description: "Cliente open-source alternativo a Google Play para instalar apps/juegos.",
    officialUrl: "https://gitlab.com/AuroraOSS/AuroraStore/-/releases",
    defaultSelected: false,
  },
  {
    id: "fdroid",
    name: "F-Droid",
    abiNote: "universal",
    description: "Tienda oficial de software libre y de código abierto para Android.",
    officialUrl: "https://f-droid.org/",
    defaultSelected: false,
  },
  {
    id: "brave",
    name: "Brave Browser",
    abiNote: "Monoarm / armeabi-v7a",
    description: "Navegador con bloqueo de anuncios integrado (modo táctil/móvil).",
    officialUrl: "https://github.com/brave/brave-browser/releases",
    warning: "Alto consumo de RAM en 922 MB totales; incómodo con mando D-pad frente a SmartTube.",
    defaultSelected: false,
  },
];

export const HOMEBREW_ROMS: HomebrewRom[] = [
  {
    id: "nes-babelblox",
    name: "Babel Blox",
    system: "NES",
    filename: "babelblox.nes",
    genre: "Puzzle",
    url: "https://raw.githubusercontent.com/retrobrews/nes-games/master/babelblox.nes",
    licenseNote: "Homebrew gratuito (retrobrews/nes-games)",
    defaultSelected: true,
  },
  {
    id: "nes-cheril",
    name: "Cheril the Goddess",
    system: "NES",
    filename: "cheril-the-goddess.nes",
    genre: "Plataformas",
    url: "https://raw.githubusercontent.com/retrobrews/nes-games/master/cheril-the-goddess.nes",
    licenseNote: "Homebrew gratuito (retrobrews/nes-games)",
    defaultSelected: true,
  },
  {
    id: "nes-debris",
    name: "Debris Dodger",
    system: "NES",
    filename: "debrisdodger.nes",
    genre: "Arcade",
    url: "https://raw.githubusercontent.com/retrobrews/nes-games/master/debrisdodger.nes",
    licenseNote: "Homebrew gratuito (retrobrews/nes-games)",
    defaultSelected: true,
  },
  {
    id: "gba-anguna",
    name: "Anguna",
    system: "GBA",
    filename: "anguna.gba",
    genre: "Aventura / RPG",
    url: "https://raw.githubusercontent.com/retrobrews/gba-games/master/anguna.gba",
    licenseNote: "Homebrew gratuito (retrobrews/gba-games)",
    defaultSelected: true,
  },
  {
    id: "gba-blastarena",
    name: "Blast Arena Advance",
    system: "GBA",
    filename: "blastarenaadvance.gba",
    genre: "Acción / Arcade",
    url: "https://raw.githubusercontent.com/retrobrews/gba-games/master/blastarenaadvance.gba",
    licenseNote: "Homebrew gratuito (retrobrews/gba-games)",
    defaultSelected: true,
  },
  {
    id: "gba-picross",
    name: "Battle Picross",
    system: "GBA",
    filename: "battlepicross.gba",
    genre: "Puzzle",
    url: "https://raw.githubusercontent.com/retrobrews/gba-games/master/battlepicross.gba",
    licenseNote: "Homebrew gratuito (retrobrews/gba-games)",
    defaultSelected: false,
  },
];

export const DEFAULT_CONFIG: ConfigState = {
  ip: "192.168.1.150",
  port: "5555",
  animationScale: "0.5",
  privacyHardening: true,
  highTextContrast: false,
  openBluetooth: true,
  installApps: true,
  selectedApps: OPTIONAL_APPS.filter((a) => a.defaultSelected).map((a) => a.id),
  installHomebrewRoms: true,
  selectedRoms: HOMEBREW_ROMS.filter((r) => r.defaultSelected).map((r) => r.id),
  disabledPackages: FIRE_PACKAGES.filter((p) => p.defaultEnabled).map((p) => p.id),
  restorePackage: "com.amazon.bueller.music",
};

export const STORAGE_KEY = "firestick-configurator-v2";

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const PACKAGE_REGEX = /^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/;

export function isValidIpv4(ip: string): boolean {
  const match = IPV4_REGEX.exec(ip.trim());
  if (!match) return false;
  return match.slice(1).every((part) => {
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

export function isValidPort(port: string): boolean {
  const trimmed = port.trim();
  if (!/^\d{1,5}$/.test(trimmed)) return false;
  const num = Number(trimmed);
  return num >= 1 && num <= 65535;
}

export function isValidPackageName(pkg: string): boolean {
  return PACKAGE_REGEX.test(pkg.trim());
}

export function formatTarget(ip: string, port: string): string {
  const safeIp = isValidIpv4(ip) ? ip.trim() : "192.168.1.150";
  const safePort = isValidPort(port) ? port.trim() : "5555";
  return `${safeIp}:${safePort}`;
}
