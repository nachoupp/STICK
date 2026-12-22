"use client";

import { useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Bluetooth,
  Cpu,
  Download,
  ExternalLink,
  Gamepad2,
  Gauge,
  HardDrive,
  Monitor,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
  Wifi,
} from "lucide-react";
import {
  type AnimationScale,
  type ConfigState,
  DEFAULT_CONFIG,
  FIRE_PACKAGES,
  HOMEBREW_ROMS,
  OPTIONAL_APPS,
  type PackageGroup,
  STORAGE_KEY,
  formatTarget,
  isValidIpv4,
  isValidPackageName,
  isValidPort,
} from "@/lib/config";
import { generateCommandScript } from "@/lib/scriptGenerator";
import { CopyButton } from "./CopyButton";

const GROUP_META: Record<PackageGroup, { title: string; subtitle: string }> = {
  extras: {
    title: "Extras de Amazon",
    subtitle: "Apps preinstaladas. Desmarca Game Hub si usas Luna.",
  },
  ads: {
    title: "Publicidad, compras y stubs",
    subtitle: "Módulos de promos, ShopTV y recomendaciones.",
  },
  telemetry: {
    title: "Telemetría, métricas y logs",
    subtitle: "Servicios en segundo plano que consumen RAM.",
  },
  optional: {
    title: "Opcionales con aviso",
    subtitle: "Alexa, Whisperplay y OTA (Fire OS 7.7.1.8 suele proteger OTA).",
  },
};

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedConfig: ConfigState = DEFAULT_CONFIG;

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribeConfig(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getConfigSnapshot(): ConfigState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedConfig;
    cachedRaw = raw;
    if (!raw) {
      cachedConfig = DEFAULT_CONFIG;
      return cachedConfig;
    }
    const parsed = JSON.parse(raw) as Partial<ConfigState>;
    cachedConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
      selectedApps: Array.isArray(parsed.selectedApps)
        ? parsed.selectedApps
        : DEFAULT_CONFIG.selectedApps,
      selectedRoms: Array.isArray(parsed.selectedRoms)
        ? parsed.selectedRoms
        : DEFAULT_CONFIG.selectedRoms,
      disabledPackages: Array.isArray(parsed.disabledPackages)
        ? parsed.disabledPackages
        : DEFAULT_CONFIG.disabledPackages,
    };
    return cachedConfig;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function getServerSnapshot(): ConfigState {
  return DEFAULT_CONFIG;
}

function writeConfig(next: ConfigState) {
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedConfig = next;
  } catch {
    cachedConfig = next;
  }
  emitChange();
}

function toggleItem(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function Configurator() {
  const config = useSyncExternalStore(
    subscribeConfig,
    getConfigSnapshot,
    getServerSnapshot,
  );
  const [downloaded, setDownloaded] = useState(false);

  const ipOk = isValidIpv4(config.ip);
  const portOk = isValidPort(config.port);
  const pkgOk = isValidPackageName(config.restorePackage);
  const target = formatTarget(config.ip, config.port);
  const adbPrefix = `adb -s ${target}`;

  function update(patch: Partial<ConfigState>) {
    writeConfig({ ...config, ...patch });
  }

  function handleDownloadScript() {
    if (!ipOk || !portOk) return;
    const script = generateCommandScript(config);
    const blob = new Blob([script], { type: "text/x-shellscript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "configurar-firestick.command";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 3000);
  }

  function handleReset() {
    writeConfig(DEFAULT_CONFIG);
  }

  const macUnlockCmd =
    "chmod +x ~/Downloads/configurar-firestick.command && xattr -d com.apple.quarantine ~/Downloads/configurar-firestick.command";

  const quickCommands = [
    {
      title: "Almacenamiento libre (/data)",
      cmd: `${adbPrefix} shell df -h /data`,
      icon: HardDrive,
    },
    {
      title: "Memoria RAM disponible",
      cmd: `${adbPrefix} shell head -n 5 /proc/meminfo`,
      icon: Cpu,
    },
    {
      title: "Cerrar apps en segundo plano",
      cmd: `${adbPrefix} shell am kill-all`,
      icon: Gauge,
    },
    {
      title: "Verificar Fire OS y ABI (32-bit)",
      cmd: `${adbPrefix} shell getprop ro.build.version.name && ${adbPrefix} shell getprop ro.product.cpu.abilist`,
      icon: Terminal,
    },
    {
      title: "Abrir ajustes Bluetooth",
      cmd: `${adbPrefix} shell am start -a android.settings.BLUETOOTH_SETTINGS`,
      icon: Bluetooth,
    },
    {
      title: "Privacidad (limitar ads y telemetría)",
      cmd: `${adbPrefix} shell settings put secure limit_ad_tracking 1 && ${adbPrefix} shell settings put secure non_amz_limit_ad_tracking 1 && ${adbPrefix} shell settings put secure usage_metrics_marketing_enabled 0 && ${adbPrefix} shell settings put secure pact_usage_collection_enabled 0`,
      icon: ShieldCheck,
    },
  ];

  const groups: PackageGroup[] = ["extras", "ads", "telemetry", "optional"];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8 flex flex-col gap-4 border-b border-zinc-800/80 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>AFTSSS / S3L46N · Fire OS 7 (Android 9) · armeabi-v7a</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              FireStick Minimal &amp; Gamer Configurator{" "}
              <span className="text-cyan-400">v2</span>
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Genera un script macOS <code className="text-zinc-200">.command</code>{" "}
              seguro, reversible y sin root, con RetroArch 32-bit y ROMs homebrew legales.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restablecer
            </button>
            <button
              type="button"
              onClick={handleDownloadScript}
              disabled={!ipOk || !portOk}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {downloaded
                ? "¡Script descargado!"
                : "Descargar Script 1-Click (.command)"}
            </button>
          </div>
        </header>

        {/* Módulo A: Conexión */}
        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Wifi className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Módulo A · Conexión ADB (macOS)
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label
                htmlFor="fire-ip"
                className="mb-1.5 block text-xs font-medium text-zinc-400"
              >
                IP del Fire TV Stick
              </label>
              <input
                id="fire-ip"
                type="text"
                value={config.ip}
                onChange={(e) => update({ ip: e.target.value })}
                placeholder="192.168.1.150"
                className={`w-full rounded-xl border bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none transition ${
                  ipOk
                    ? "border-zinc-700 focus:border-cyan-500"
                    : "border-red-500/80 focus:border-red-400"
                }`}
              />
              {!ipOk && (
                <p className="mt-1 text-xs text-red-400">
                  Introduce una dirección IPv4 válida (0–255 por octeto).
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="fire-port"
                className="mb-1.5 block text-xs font-medium text-zinc-400"
              >
                Puerto
              </label>
              <input
                id="fire-port"
                type="text"
                value={config.port}
                onChange={(e) => update({ port: e.target.value })}
                placeholder="5555"
                className={`w-full rounded-xl border bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none transition ${
                  portOk
                    ? "border-zinc-700 focus:border-cyan-500"
                    : "border-red-500/80 focus:border-red-400"
                }`}
              />
            </div>

            <div className="flex flex-col justify-end gap-2 md:col-span-5">
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton
                  text={`adb connect ${target}`}
                  label={`Copiar adb connect ${target}`}
                />
                <CopyButton text="adb devices" label="Copiar adb devices" />
              </div>
              <p className="text-xs text-zinc-400">
                Activa <span className="text-zinc-200">Opciones de desarrollador → Depuración ADB</span>{" "}
                y acepta el aviso RSA en la TV.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="overflow-x-auto text-xs text-cyan-300">
              {macUnlockCmd}
            </code>
            <CopyButton text={macUnlockCmd} label="Copiar desbloqueo macOS" />
          </div>
        </section>

        {/* Grid principal */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Columna izquierda: Fluidez + Privacidad + Pantalla */}
          <section className="space-y-6 lg:col-span-1">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Gauge className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">
                  Fluidez y ajustes Fire OS 7
                </h2>
              </div>

              <div className="mb-4">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Escalas de animación (window / transition / animator)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["0.0", "0.5", "1.0"] as AnimationScale[]).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => update({ animationScale: scale })}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition cursor-pointer ${
                        config.animationScale === scale
                          ? "border-cyan-500 bg-cyan-500/15 text-cyan-300"
                          : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500"
                      }`}
                    >
                      {scale === "0.0" ? "0.0 (Off)" : `${scale}x`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                  <input
                    type="checkbox"
                    checked={config.privacyHardening}
                    onChange={(e) =>
                      update({ privacyHardening: e.target.checked })
                    }
                    className="mt-0.5 accent-cyan-400"
                  />
                  <div>
                    <div className="font-medium text-zinc-100">
                      Privacidad y menos seguimiento
                    </div>
                    <p className="text-xs text-zinc-400">
                      Activa <code>limit_ad_tracking</code> y desactiva métricas de
                      marketing y pact.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                  <input
                    type="checkbox"
                    checked={config.highTextContrast}
                    onChange={(e) =>
                      update({ highTextContrast: e.target.checked })
                    }
                    className="mt-0.5 accent-cyan-400"
                  />
                  <div>
                    <div className="font-medium text-zinc-100">
                      Alto contraste de texto (accesibilidad)
                    </div>
                    <p className="text-xs text-zinc-400">
                      Añade contorno al texto de UI. <strong>No afecta al HDR HDMI.</strong>
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                  <input
                    type="checkbox"
                    checked={config.openBluetooth}
                    onChange={(e) =>
                      update({ openBluetooth: e.target.checked })
                    }
                    className="mt-0.5 accent-cyan-400"
                  />
                  <div>
                    <div className="font-medium text-zinc-100">
                      Abrir Bluetooth al finalizar
                    </div>
                    <p className="text-xs text-zinc-400">
                      Para mandos genéricos usa modo Android / Gamepad (D-Input).
                    </p>
                  </div>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
              <div className="mb-2 flex items-center gap-2 text-amber-300">
                <Monitor className="h-4 w-4" />
                <h3 className="text-sm font-semibold">
                  Nota real sobre HDR / pantalla oscura
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-zinc-300">
                En <strong>Fire OS 7 (Android 9)</strong> no existen{" "}
                <code className="text-amber-200">hdr_conversion_mode</code> (es de
                Android 14) ni control de brillo HDMI por{" "}
                <code className="text-amber-200">screen_brightness</code>. Para
                corregir imagen oscura, entra en{" "}
                <strong>Configuración → Pantalla y sonido → Pantalla → Rango dinámico</strong>{" "}
                (elige <em>Adaptativo</em> o <em>Desactivar HDR</em>) y revisa el
                nivel de negro HDMI en tu televisor.
              </p>
            </div>
          </section>

          {/* Columna derecha: Apps + RetroArch & ROMs */}
          <section className="space-y-6 lg:col-span-2">
            {/* Apps */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-cyan-400" />
                  <h2 className="text-base font-semibold text-white">
                    Pack de apps (32-bit / armeabi-v7a)
                  </h2>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={config.installApps}
                    onChange={(e) => update({ installApps: e.target.checked })}
                    className="accent-cyan-400"
                  />
                  Incluir en el script 1-Click
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {OPTIONAL_APPS.map((app) => {
                  const checked = config.selectedApps.includes(app.id);
                  return (
                    <label
                      key={app.id}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition ${
                        !config.installApps
                          ? "opacity-45 border-zinc-800 bg-zinc-950/40"
                          : checked
                            ? "border-cyan-500/60 bg-cyan-500/5"
                            : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          disabled={!config.installApps}
                          checked={checked}
                          onChange={() =>
                            update({
                              selectedApps: toggleItem(config.selectedApps, app.id),
                            })
                          }
                          className="mt-0.5 accent-cyan-400"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-white">
                              {app.name}
                            </span>
                            {app.recommended && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                                Recomendado
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] font-mono text-zinc-500">
                            {app.abiNote}
                          </p>
                          <p className="mt-1 text-xs text-zinc-400">
                            {app.description}
                          </p>
                          {app.warning && (
                            <p className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-300/90">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                              <span>{app.warning}</span>
                            </p>
                          )}
                        </div>
                      </div>
                      <a
                        href={app.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 self-end text-[11px] text-cyan-400 hover:text-cyan-300"
                      >
                        Fuente oficial
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* RetroArch + Homebrew ROMs */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5 text-violet-400" />
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      ROMs de prueba legales (Homebrew para RetroArch)
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Se descargan de <code>retrobrews</code> y se envían a{" "}
                      <code>/sdcard/ROMs/NES</code> y <code>/sdcard/ROMs/GBA</code>.
                    </p>
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={config.installHomebrewRoms}
                    onChange={(e) =>
                      update({ installHomebrewRoms: e.target.checked })
                    }
                    className="accent-violet-400"
                  />
                  Enviar ROMs de prueba
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {HOMEBREW_ROMS.map((rom) => {
                  const checked = config.selectedRoms.includes(rom.id);
                  return (
                    <label
                      key={rom.id}
                      className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 transition ${
                        !config.installHomebrewRoms
                          ? "opacity-45 border-zinc-800 bg-zinc-950/40"
                          : checked
                            ? "border-violet-500/60 bg-violet-500/10"
                            : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!config.installHomebrewRoms}
                        checked={checked}
                        onChange={() =>
                          update({
                            selectedRoms: toggleItem(config.selectedRoms, rom.id),
                          })
                        }
                        className="mt-0.5 accent-violet-400"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-white">
                            {rom.name}
                          </span>
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-mono text-violet-300">
                            {rom.system}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">{rom.genre}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-zinc-400">
                En RetroArch (32-bit), descarga los núcleos recomendados{" "}
                <strong className="text-zinc-200">FCEUmm / Nestopia</strong> (NES),{" "}
                <strong className="text-zinc-200">mGBA / gpSP</strong> (GBA) o{" "}
                <strong className="text-zinc-200">PCSX ReARMed</strong> (PS1). En
                922 MB de RAM evita PS2/GameCube/Switch.
              </p>
            </div>
          </section>
        </div>

        {/* Debloat selectivo */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-rose-400" />
              <div>
                <h2 className="text-base font-semibold text-white">
                  Debloat selectivo reversible (<code>pm disable-user --user 0</code>)
                </h2>
                <p className="text-xs text-zinc-400">
                  Lista verificada en <code>sheldonp</code> (Fire OS 7.7.1.8). Protegidos
                  y excluidos: <code>com.amazon.tv.launcher</code>,{" "}
                  <code>com.android.systemui</code>,{" "}
                  <code>com.amazon.tv.settings.v2</code> y{" "}
                  <code>com.netflix.ninja</code>.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs font-mono text-zinc-300">
              {config.disabledPackages.length} seleccionados
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => {
              const items = FIRE_PACKAGES.filter((p) => p.group === group);
              const meta = GROUP_META[group];
              return (
                <div
                  key={group}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-white">
                      {meta.title}
                    </h3>
                    <p className="text-xs text-zinc-400">{meta.subtitle}</p>
                  </div>
                  <div className="space-y-2">
                    {items.map((pkg) => {
                      const checked = config.disabledPackages.includes(pkg.id);
                      return (
                        <label
                          key={pkg.id}
                          className="flex cursor-pointer items-start gap-2 rounded-lg p-1.5 transition hover:bg-zinc-900"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              update({
                                disabledPackages: toggleItem(
                                  config.disabledPackages,
                                  pkg.id,
                                ),
                              })
                            }
                            className="mt-1 accent-rose-400"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-100">
                              {pkg.label}
                            </div>
                            <div className="truncate font-mono text-[11px] text-zinc-500">
                              {pkg.id}
                            </div>
                            {pkg.warning && (
                              <div className="text-[11px] text-amber-300/90">
                                {pkg.warning}
                              </div>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Módulo C: Comandos individuales */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Terminal className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Módulo C · Utilidades y mantenimiento individual
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickCommands.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
                >
                  <div>
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-zinc-200">
                      <Icon className="h-4 w-4 text-cyan-400" />
                      <span>{item.title}</span>
                    </div>
                    <code className="block break-all text-[11px] text-zinc-400">
                      {item.cmd}
                    </code>
                  </div>
                  <div className="flex justify-end">
                    <CopyButton text={item.cmd} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rehabilitar paquete */}
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="restore-pkg"
                className="mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-300"
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                Rehabilitar paquete individual (<code>pm enable</code>)
              </label>
              <input
                id="restore-pkg"
                type="text"
                value={config.restorePackage}
                onChange={(e) => update({ restorePackage: e.target.value })}
                placeholder="com.amazon.bueller.music"
                className={`w-full rounded-lg border bg-zinc-900 px-3 py-2 font-mono text-xs text-white outline-none ${
                  pkgOk
                    ? "border-zinc-700 focus:border-emerald-500"
                    : "border-red-500/80"
                }`}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <CopyButton
                text={
                  pkgOk
                    ? `${adbPrefix} shell pm enable ${config.restorePackage.trim()}`
                    : `${adbPrefix} shell pm enable com.amazon.bueller.music`
                }
                label="Copiar pm enable"
              />
              <CopyButton
                text={
                  pkgOk
                    ? `${adbPrefix} shell cmd package install-existing ${config.restorePackage.trim()}`
                    : `${adbPrefix} shell cmd package install-existing com.amazon.bueller.music`
                }
                label="Copiar install-existing"
              />
            </div>
          </div>
        </section>

        <footer className="mt-8 border-t border-zinc-800/80 pt-4 text-center text-xs text-zinc-500">
          100% client-side · Listo para Vercel · Sin root ni cambios permanentes (el
          script genera backup y <code>revertir-*.command</code>).
        </footer>
      </div>
    </div>
  );
}
