import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import { PHOTO_ROTATION_ERROR } from "./PHOTO_ROTATION_ERROR";
import { findPhotoRotation } from "./findPhotoRotation";

/** Landmarks of a subject and the widths that one direction shows. */
export function listPhotoMarks(
  subject: IAutoMovieRecoveryPhotoSubject,
  type: IAutoMovieRecoveryPhotoView["type"],
): { levels: string[]; widths: string[] } {
  const rotation: readonly number[] | null = findPhotoRotation(type, subject);
  const right: AutoMovieVector3Tuple = (rotation ?? [0, 0, 0]).slice(
    0,
    3,
  ) as AutoMovieVector3Tuple;
  return {
    levels: [...new Set(subject.distances.flatMap((
      { from, to }: IAutoMovieRecoveryPhotoSubject.IDistance,
    ): string[] => [to, from]))],
    widths: subject.sections.flatMap((
      { name, measures }: IAutoMovieRecoveryPhotoSubject.ISection,
    ): string[] => {
      const shares: number[] = measures.map(({ direction }): number => Math.abs(AutoMovieGeometrySolidVector.dot(right, [...direction])));
      const straight: number = shares.findIndex((share: number): boolean => 1 - share <= PHOTO_ROTATION_ERROR);
      if (straight >= 0) return [measures[straight]!.field];
      // An oblique camera sees a mixture that belongs to the whole section.
      return shares.some((share: number): boolean => share > PHOTO_ROTATION_ERROR) ? [name] : [];
    }),
  };
}
