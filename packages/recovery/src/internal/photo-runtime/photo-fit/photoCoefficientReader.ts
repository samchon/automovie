import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { downloadPhotoModel } from "../photo-model/downloadPhotoModel";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";

/**
 * Keep the most recent source's reader. Different model directories, custom
 * loaders or files never share coefficients. Readers retain no photo or subject
 * inputs.
 *
 * @param pin The packaged file, read unless the caller names another one.
 */
export function photoCoefficientReader<T>(
  pin: IPhotoModelFile,
  prepare: (
    read: () => Promise<ArrayBuffer>,
    file: IPhotoModelFile,
  ) => () => Promise<T>,
): (models?: string | PhotoModelLoader, file?: IPhotoModelFile) => Promise<T> {
  let source: string | PhotoModelLoader | undefined;
  let current: IPhotoModelFile | undefined;
  let reader: (() => Promise<T>) | undefined;
  return (
    models: string | PhotoModelLoader = "/models/photo",
    requested: IPhotoModelFile = pin,
  ): Promise<T> => {
    const { name, bytes: length, sha256 } = requested;
    if (
      !reader ||
      source !== models ||
      current?.name !== name ||
      current.bytes !== length ||
      current.sha256 !== sha256
    ) {
      // The caller may edit its declaration while the loader is pending.
      const file: IPhotoModelFile = { name, bytes: length, sha256 };
      reader = prepare(async (): Promise<ArrayBuffer> => {
        let bytes: ArrayBuffer;
        // Keep the verified bytes through decoding even when the host
        // reuses its buffer during the asynchronous digest.
        if (typeof models === "function") {
          const supplied: ArrayBuffer = await models(file.name);
          if (supplied.byteLength !== file.bytes)
            throw new Error("The photo coefficients do not match the installed model.");
          bytes = supplied.slice(0);
        } else {
          const key: string = file.name + "?sha256=" + file.sha256;
          bytes = await downloadPhotoModel(models.replace(/\/+$/u, "") + "/" + key, {
            mode: "same-origin", redirect: "error", cache: "no-cache",
          });
        }
        if (!(await verifyPhotoModelFile(file, bytes)))
          throw new Error("The photo coefficients do not match the installed model.");
        return bytes;
      }, file);
      source = models;
      current = file;
    }
    return reader();
  };
}
