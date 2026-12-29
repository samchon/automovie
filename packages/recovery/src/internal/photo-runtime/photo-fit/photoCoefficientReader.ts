import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";
import { downloadPhotoModel } from "../photo-model/downloadPhotoModel";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";
import type { IPhotoCoefficientReader } from "./IPhotoCoefficientReader";

/**
 * Create a caller-owned reader that retains at most one verified source's
 * decoded model until a different source or file succeeds or `close()` runs.
 *
 * Different model directories, custom loaders or files never share
 * coefficients. A failed load leaves any earlier committed reader intact, and
 * `close()` clears all held state so late settlements are never retained.
 *
 * @param pin The packaged file, read unless the caller names another one.
 */
export function photoCoefficientReader<T>(
  pin: IPhotoModelFile,
  prepare: (
    read: () => Promise<ArrayBuffer>,
    file: IPhotoModelFile,
  ) => () => Promise<T>,
): IPhotoCoefficientReader<T> {
  let source: string | PhotoModelLoader | undefined;
  let current: IPhotoModelFile | undefined;
  let committedPromise: Promise<T> | undefined;
  let pendingSource: string | PhotoModelLoader | undefined;
  let pendingFile: IPhotoModelFile | undefined;
  let pendingPromise: Promise<T> | undefined;
  let generation: number = 0;

  function sameFile(
    stored: IPhotoModelFile | undefined,
    name: string,
    length: number,
    sha256: string,
  ): boolean {
    return (
      stored !== undefined &&
      stored.name === name &&
      stored.bytes === length &&
      stored.sha256 === sha256
    );
  }

  function close(): void {
    ++generation;
    source = undefined;
    current = undefined;
    committedPromise = undefined;
    pendingSource = undefined;
    pendingFile = undefined;
    pendingPromise = undefined;
  }

  function load(
    models: string | PhotoModelLoader = "/models/photo",
    requested: IPhotoModelFile = pin,
  ): Promise<T> {
    const { name, bytes: length, sha256 } = requested;
    if (
      committedPromise &&
      source === models &&
      sameFile(current, name, length, sha256)
    )
      return committedPromise;
    if (
      pendingPromise &&
      pendingSource === models &&
      sameFile(pendingFile, name, length, sha256)
    )
      return pendingPromise;
    // The caller may edit its declaration while the loader is pending.
    const file: IPhotoModelFile = { name, bytes: length, sha256 };
    const candidate: () => Promise<T> = prepare(
      async (): Promise<ArrayBuffer> => {
        let bytes: ArrayBuffer;
        // Keep the verified bytes through decoding even when the host
        // reuses its buffer during the asynchronous digest.
        if (typeof models === "function") {
          const supplied: ArrayBuffer = await models(file.name);
          if (supplied.byteLength !== file.bytes)
            throw new Error(
              "The photo coefficients do not match the installed model.",
            );
          bytes = supplied.slice(0);
        } else {
          const key: string = file.name + "?sha256=" + file.sha256;
          bytes = await downloadPhotoModel(
            models.replace(/\/+$/u, "") + "/" + key,
            {
              mode: "same-origin",
              redirect: "error",
              cache: "no-cache",
            },
          );
        }
        if (!(await verifyPhotoModelFile(file, bytes)))
          throw new Error(
            "The photo coefficients do not match the installed model.",
          );
        return bytes;
      },
      file,
    );
    const ticket: number = generation;
    const promise: Promise<T> = candidate()
      .then((value: T): T => {
        if (ticket === generation) {
          source = models;
          current = file;
          committedPromise = promise;
          if (pendingPromise === promise) {
            pendingSource = undefined;
            pendingFile = undefined;
            pendingPromise = undefined;
          }
        }
        return value;
      })
      .catch((error: unknown): never => {
        if (pendingPromise === promise) {
          pendingSource = undefined;
          pendingFile = undefined;
          pendingPromise = undefined;
        }
        throw error;
      });
    pendingSource = models;
    pendingFile = file;
    pendingPromise = promise;
    return promise;
  }

  return { load, close };
}
