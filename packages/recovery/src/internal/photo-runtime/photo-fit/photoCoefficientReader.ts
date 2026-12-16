import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";

/**
 * Keep the most recent source's reader. Different model directories or custom
 * loaders never share coefficients. Readers retain no photo or subject inputs.
 */
export function photoCoefficientReader<T>(
  name: Parameters<PhotoModelLoader>[0],
  prepare: (read: () => Promise<ArrayBuffer>) => () => Promise<T>,
  pin?: IPhotoModelFile,
): (models?: string | PhotoModelLoader) => Promise<T> {
  let source: string | PhotoModelLoader | undefined;
  let reader: (() => Promise<T>) | undefined;
  return (models: string | PhotoModelLoader = "/models/photo"): Promise<T> => {
    if (!reader || source !== models) {
      reader = prepare(async (): Promise<ArrayBuffer> => {
        let bytes: ArrayBuffer;
        if (typeof models === "function") bytes = await models(name);
        else {
          const key: string = pin ? name + "?sha256=" + pin.sha256 : name;
          const response: Response = await fetch(models.replace(/\/+$/u, "") + "/" + key, {
            mode: "same-origin", redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(30_000),
          });
          if (!response.ok) throw new Error(`Photo model request failed (${response.status}).`);
          bytes = await response.arrayBuffer();
        }
        if (pin && !(await verifyPhotoModelFile(pin, bytes)))
          throw new Error("The photo coefficients do not match the installed model.");
        return bytes;
      });
      source = models;
    }
    return reader();
  };
}
