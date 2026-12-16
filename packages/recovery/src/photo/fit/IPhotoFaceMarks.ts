import type { IMarks } from "../photoMarks";

/** Rows in the source photo, with an optional reference length in millimetres. */
export type IPhotoFaceMarks = Pick<IMarks, "levels" | "length" | "pixels">;
