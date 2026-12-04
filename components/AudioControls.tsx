"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  playWaterDrop,
  setOceanWavesPlaying,
  setSfxEnabled,
} from "@/lib/sound-fx";

const SFX_STORAGE_KEY = "oceanmind_sfx_enabled";
const SFX_EVENT = "oceanmind-sfx-change";

function subscribeSfx(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SFX_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SFX_EVENT, callback);
  };
}

function getSfxSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SFX_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

function getServerSfxSnapshot(): boolean {
  return true;
}

export function AudioControls() {
  const sfxOn = useSyncExternalStore(
    subscribeSfx,
    getSfxSnapshot,
    getServerSfxSnapshot
  );
  const [wavesOn, setWavesOn] = useState(false);

  useEffect(() => {
    setSfxEnabled(sfxOn);
  }, [sfxOn]);

  useEffect(() => {
    function handleGlobalClick(e: MouseEvent) {
      if (!sfxOn) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-audio-control='true']")) return;
      if (target.closest("button, a[href]")) {
        playWaterDrop();
      }
    }

    document.addEventListener("click", handleGlobalClick, { passive: true });
    return () => {
      document.removeEventListener("click", handleGlobalClick);
    };
  }, [sfxOn]);

  useEffect(() => {
    return () => {
      setOceanWavesPlaying(false);
    };
  }, []);

  function toggleSfx() {
    const next = !sfxOn;
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    setSfxEnabled(next);
    window.dispatchEvent(new Event(SFX_EVENT));
    if (next) {
      playWaterDrop();
    }
  }

  function toggleWaves() {
    const next = !wavesOn;
    const playing = setOceanWavesPlaying(next);
    setWavesOn(playing);
  }

  return (
    <div
      className="flex items-center gap-1.5"
      role="group"
      aria-label="Contrôles audio océan"
    >
      <button
        type="button"
        data-audio-control="true"
        aria-pressed={sfxOn}
        onClick={toggleSfx}
        title={sfxOn ? "Couper les effets sonores" : "Activer les effets sonores"}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
          sfxOn
            ? "border-cyan-400/45 bg-cyan-400/15 text-[#E6E9F5]"
            : "border-slate-700 bg-[#081A2E] text-[#9BB4CE] hover:text-[#E6E9F5]"
        }`}
      >
        <span aria-hidden="true">{sfxOn ? "🔊" : "🔇"}</span>
        <span className="hidden sm:inline">Sons</span>
      </button>

      <button
        type="button"
        data-audio-control="true"
        aria-pressed={wavesOn}
        onClick={toggleWaves}
        title={
          wavesOn
            ? "Mettre l'ambiance vagues en pause"
            : "Écouter l'ambiance vagues de l'océan"
        }
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
          wavesOn
            ? "border-teal-400/55 bg-teal-400/20 text-[#E6E9F5]"
            : "border-slate-700 bg-[#081A2E] text-[#9BB4CE] hover:text-[#E6E9F5]"
        }`}
      >
        <span
          aria-hidden="true"
          className={wavesOn ? "motion-safe:animate-pulse" : ""}
        >
          🌊
        </span>
        <span className="hidden sm:inline">
          {wavesOn ? "Vagues On" : "Vagues"}
        </span>
      </button>
    </div>
  );
}
