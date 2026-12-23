import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import { downloadPhotoModel } from "../photo-model/downloadPhotoModel";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";
import type { IPhotoCoefficientFile } from "./IPhotoCoefficientFile";

/**
 * Keep the most recent source's reader. Different model directories or custom
 * loaders never share coefficients. Readers retain no photo or subject inputs.
 */
export function photoCoefficientReader<T>(
  pin: IPhotoCoefficientFile,
  prepare: (read: () => Promise<ArrayBuffer>) => () => Promise<T>,
): (models?: string | PhotoModelLoader) => Promise<T> {
  let source: string | PhotoModelLoader | undefined;
  let reader: (() => Promise<T>) | undefined;
  return (models: string | PhotoModelLoader = "/models/photo"): Promise<T> => {
    if (!reader || source !== models) {
      reader = prepare(async (): Promise<ArrayBuffer> => {
        let bytes: ArrayBuffer;
        // Keep the verified bytes through decoding even when the host
        // reuses its buffer during the asynchronous digest.
        if (typeof models === "function") {
          const supplied: ArrayBuffer = await models(pin.name);
          if (supplied.byteLength !== pin.bytes)
            throw new Error("The photo coefficients do not match the installed model.");
          bytes = supplied.slice(0);
        } else {
          const key: string = pin.name + "?sha256=" + pin.sha256;
          bytes = await downloadPhotoModel(models.replace(/\/+$/u, "") + "/" + key, {
            mode: "same-origin", redirect: "error", cache: "no-cache",
          });
        }
        if (!(await verifyPhotoModelFile(pin, bytes)))
          throw new Error("The photo coefficients do not match the installed model.");
        return bytes;
      });
      source = models;
    }
    return reader();
  };
}
