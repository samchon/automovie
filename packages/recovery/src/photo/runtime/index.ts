export type { IFaceModel } from "../../internal/photo-runtime/face-fit/faceModel";
export { loadFaceFit } from "../../internal/photo-runtime/face-fit/loadFaceFit";
export { PHOTO_FIT_LEVELS } from "../../internal/photo-runtime/photo-fit/PHOTO_FIT_LEVELS";
export {
  projectedHairSpan,
  type IPhotoHairReading,
} from "../../internal/photo-runtime/photo-hair/readPhotoHair";
export { PhotoDetector } from "./PhotoDetector";
export { PhotoSilhouette } from "./PhotoSilhouette";
export {
  estimatePhotoControls,
  type IPhotoControlEstimate,
} from "./estimatePhotoControls";
export type { IPhotoDetection } from "./structures/IPhotoDetection";
export type { IPhotoDetectorBudget } from "./structures/IPhotoDetectorBudget";
export type { IPhotoDetectorFailure } from "./structures/IPhotoDetectorFailure";
export type { IPhotoDetectorResult } from "./structures/IPhotoDetectorResult";
export type { IPhotoDetectorSession } from "./structures/IPhotoDetectorSession";
export type { IPhotoDetectorSuccess } from "./structures/IPhotoDetectorSuccess";
export type { IPhotoFace } from "./structures/IPhotoFace";
export type { IPhotoFacePoint } from "./structures/IPhotoFacePoint";
export type { IPhotoHairResult } from "./structures/IPhotoHairResult";
export type { IPhotoPerson } from "./structures/IPhotoPerson";
export type { IPhotoPose } from "./structures/IPhotoPose";
export type { IPhotoPoseSite } from "./structures/IPhotoPoseSite";
export type { IPhotoRegion } from "./structures/IPhotoRegion";
export type { IPhotoSilhouette } from "./structures/IPhotoSilhouette";
export type { IPhotoSilhouetteExtent } from "./structures/IPhotoSilhouetteExtent";
export type { IPhotoSilhouetteRun } from "./structures/IPhotoSilhouetteRun";
export type { PhotoDetectorBackend } from "./structures/PhotoDetectorBackend";
export type { PhotoDetectorFailureReason } from "./structures/PhotoDetectorFailureReason";
export type { PhotoModelLoader } from "./structures/PhotoModelLoader";
export type { PhotoPoseSiteName } from "./structures/PhotoPoseSiteName";
