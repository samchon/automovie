import type { PhotoModelLoader } from "../../../photo/runtime/structures/PhotoModelLoader";
import type { IPhotoModelFile } from "../photo-model/IPhotoModelFile";

/** One required coefficient file shared by the installer and both SDK loading paths. */
export interface IPhotoCoefficientFile extends IPhotoModelFile {
  name: Parameters<PhotoModelLoader>[0];
}
