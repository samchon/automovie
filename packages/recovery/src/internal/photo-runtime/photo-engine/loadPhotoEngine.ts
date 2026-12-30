import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import { resolvePhotoModelUrl } from "../photo-model/resolvePhotoModelUrl";

/**
 * Find the engine a detector names.
 *
 * A name of the packaged engines answers at once. Any other name is a module
 * under the models root, on the page's own origin, whose default export is
 * the engine.
 *
 * @param name The engine's name or module path.
 * @param packaged The installed engines.
 * @param models The models root on the page's origin.
 * @param base The page URL.
 * @returns The engine.
 * @throws {Error} When the module is off-origin, fails to load or exports no engine.
 */
export async function loadPhotoEngine(
  name: string,
  packaged: Readonly<Record<string, IPhotoEngine>>,
  models: string,
  base: string,
): Promise<IPhotoEngine> {
  if (Object.hasOwn(packaged, name)) return packaged[name]!;
  const url: URL | null = resolvePhotoModelUrl(models, name, base);
  if (url === null)
    throw new Error(`The engine ${name} is off the page's origin`);
  let loaded: { default?: Partial<IPhotoEngine> };
  try {
    loaded = await import(/* webpackIgnore: true */ url.href);
  } catch {
    throw new Error(
      `The engine ${name} is neither packaged (${Object.keys(packaged).join(", ")}) nor a module under the models root`,
    );
  }
  if (typeof loaded.default?.open !== "function")
    throw new Error(`The module ${name} exports no engine as its default`);
  return loaded.default as IPhotoEngine;
}
