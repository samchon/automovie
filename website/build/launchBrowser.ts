// Launch the headless browser the build scripts look at pages with.
//
// Each script takes `--backend gpu|software`. `gpu`, the default, draws WebGL
// with the host graphics driver. `software` draws it with SwiftShader on the
// CPU, for a machine without a GPU, such as a CI runner, since Chromium no
// longer falls back to SwiftShader by itself.
import { type Browser, chromium } from "playwright-core";

/** How the browser draws WebGL. */
export type BrowserBackend = "gpu" | "software";

/** The `--backend` value, the GPU when it is absent. */
export function readBrowserBackend(value: string | undefined): BrowserBackend {
  const backend: string = value ?? "gpu";
  if (backend !== "gpu" && backend !== "software")
    throw new Error(`--backend "${backend}" is not gpu or software`);
  return backend;
}

/** Launch headless Chromium drawing on the backend. */
export function launchBrowser(backend: BrowserBackend): Promise<Browser> {
  return chromium.launch({ headless: true, args: ARGS[backend] });
}

/** The switches that select each backend. */
const ARGS: Record<BrowserBackend, string[]> = {
  gpu: ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"],
  software: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
};
