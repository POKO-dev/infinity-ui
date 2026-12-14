import { installElasticRails } from "./elastic-scroll";
import { installDeviceTier } from "./device";
import { applySurfaceClarity, readSurfaceClarity } from "../material/surface-tokens";

let installed = false;

/**
 * Bootstrap Infinity UI global runtime listeners (visibility idle flag,
 * elastic rail overscroll, display refresh rate calibration, surface clarity).
 * Safe to call multiple times or during SSR.
 */
export function installUiRuntime(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;

  applySurfaceClarity(readSurfaceClarity());
  installElasticRails();
  installDeviceTier();

  const root = document.documentElement;
  const sync = () => {
    if (document.visibilityState === "hidden") root.dataset["uiIdle"] = "on";
    else delete root.dataset["uiIdle"];
  };

  document.addEventListener("visibilitychange", sync, { passive: true });
  window.addEventListener("pagehide", sync, { passive: true });
  window.addEventListener("pageshow", sync, { passive: true });
  sync();
}
