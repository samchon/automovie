import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoRuntime } from "./IPhotoRuntime";
import { photoRuntimeUrl } from "./photoRuntimeUrl";

/** Load the same-origin engine module only when the page requests inference. */
export async function loadPhotoRuntime(
  models: string,
  signal: AbortSignal,
): Promise<IPhotoRuntime> {
  signal.throwIfAborted();
  const url: URL = photoRuntimeUrl(models, "PhotoRuntime.js");
  const engines: Readonly<Record<string, IPhotoEngine>> = await new Promise<IPhotoRuntime["engines"]>((resolve, reject): void => {
    function abort(): void {
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
    import(/* webpackIgnore: true */ url.href)
      .then((module): void => resolve(module.default.engines))
      .catch((): void => reject(new Error(`Could not load ${url.href}`)))
      .finally((): void => signal.removeEventListener("abort", abort));
  });
  signal.throwIfAborted();
  return { engines, models: new URL(".", url).href };
}
