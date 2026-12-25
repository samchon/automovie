import type { IFaceSiteTable } from "../../internal/photo-runtime/face-fit/IFaceSiteTable";
import type { IPhotoPart } from "../IPhotoPart";
import type { IPhotoPartOptions } from "../IPhotoPartOptions";

/** How to read a portrait of another detector, another range or another set of measures. */
export interface IPhotoFaceOptions extends Pick<
  IPhotoPartOptions,
  "limits" | "tiltDegrees"
> {
  /** The detector's points by name. MediaPipe's Face Mesh by default. */
  sites?: IFaceSiteTable;

  /** The measures to read. `HUMAN_PHOTO_FACE` by default. */
  part?: IPhotoPart<"lips">;
}
