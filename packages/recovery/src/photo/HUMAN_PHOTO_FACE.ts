import { HUMAN_PHOTO_FACE_PART } from "../internal/photo-part/HUMAN_PHOTO_FACE_PART";
import type { IPhotoPart } from "./IPhotoPart";

/**
 * The human face of a neutral portrait, measured into the fields of a head.
 *
 * Defines the canonical face pose basis, the neutral-mouth condition and the
 * anatomical spans projected into the portrait plane.
 */
export const HUMAN_PHOTO_FACE: IPhotoPart<"lips"> = HUMAN_PHOTO_FACE_PART;
