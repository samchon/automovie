import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";

/** A page's installed photo engines and their absolute model directory. */
export interface IPhotoRuntime {
  engines: Readonly<Record<string, IPhotoEngine>>;
  models: string;
}
