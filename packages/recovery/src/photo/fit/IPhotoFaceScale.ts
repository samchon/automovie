import type { IPhotoFaceAssumedScale } from "./IPhotoFaceAssumedScale";
import type { IPhotoFaceMeasuredScale } from "./IPhotoFaceMeasuredScale";

/** The scale a portrait's spans were read at. */
export type IPhotoFaceScale = IPhotoFaceMeasuredScale | IPhotoFaceAssumedScale;
