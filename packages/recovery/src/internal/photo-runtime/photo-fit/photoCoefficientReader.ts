import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";

/**
 * Keep the most recent source's reader. Different model directories or custom
 * loaders never share coefficients. Readers retain no photo or subject inputs.
 */
export function photoCoefficientReader<T>(
  name: Parameters<PhotoModelLoader>[0],
  prepare: (read: () => Promise<ArrayBuffer>) => () => Promise<T>,
): (models?: string | PhotoModelLoader) => Promise<T> {
  let source: string | PhotoModelLoader | undefined;
  let reader: (() => Promise<T>) | undefined;
  return (models: string | PhotoModelLoader = "/models/photo"): Promise<T> => {
    if (!reader || source !== models) {
      reader = prepare(async (): Promise<ArrayBuffer> => {
        if (typeof models === "function") return models(name);
        const response: Response = await fetch(models.replace(/\/+$/u, "") + "/" + name, {
          mode: "same-origin", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) throw new Error(`Photo model request failed (${response.status}).`);
        return response.arrayBuffer();
      });
      source = models;
    }
    return reader();
  };
}
