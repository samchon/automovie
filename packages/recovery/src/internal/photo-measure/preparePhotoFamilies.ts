import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
} from "@automovie/interface";

import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import { checkPhotoRotation } from "../photo-recovery/checkPhotoRotation";
import { createPhotoAxes } from "./createPhotoAxes";
import type { IPhotoFamily } from "./IPhotoFamily";
import { PHOTO_ROTATION_ERROR } from "./PHOTO_ROTATION_ERROR";

/** Admit a subject and join the measures that one oblique mark can mix. */
export function preparePhotoFamilies(
  subject: IAutoMovieRecoveryPhotoSubject,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoFamily[] {
  const known: Set<string> = new Set();
  function refuse(path: string, value: unknown, expected: string, fix: string): void {
    errors.push(refuseRecoveryHumanPhoto("$input.subject." + path, value, expected, fix));
  }
  function name(path: string, value: string): void {
    if (known.has(value)) refuse(path, value, "a name of its own for each measure and section", "Rename one of them.");
    known.add(value);
  }
  function unit(path: string, value: Readonly<AutoMovieVector3Tuple>): void {
    if (!(Math.abs(Math.hypot(...value) - 1) <= PHOTO_ROTATION_ERROR))
      refuse(path, value, "a unit vector", "Divide the direction by its length.");
  }
  function square(path: string, directions: readonly Readonly<AutoMovieVector3Tuple>[]): void {
    if (directions.length > 3 || directions.some((a: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
      directions.slice(i + 1).some((b: Readonly<AutoMovieVector3Tuple>): boolean =>
        Math.abs(AutoMovieGeometrySolidVector.dot([...a], [...b])) > PHOTO_ROTATION_ERROR)))
      refuse(path, directions, "at most three directions, perpendicular to each other", "Split the measures or turn them.");
  }

  for (const [view, rotation] of Object.entries(subject.views)) {
    const problem: string | null = checkPhotoRotation(rotation);
    if (problem !== null) refuse(`views.${view}`, rotation, problem, "Supply a rotation in row-major order.");
  }
  unit("up", subject.up);
  const pairs: Map<string, IAutoMovieRecoveryPhotoSubject.IDistance[]> = new Map();
  for (const [i, distance] of subject.distances.entries()) {
    name(`distances[${i}].field`, distance.field);
    unit(`distances[${i}].direction`, distance.direction);
    if (distance.from === distance.to)
      refuse(`distances[${i}].to`, distance.to, "two different landmarks", "Name the other end.");
    const key: string = JSON.stringify([distance.from, distance.to]);
    pairs.set(key, [...(pairs.get(key) ?? []), distance]);
  }
  for (const [i, { name: section, outline, measures }] of subject.sections.entries()) {
    name(`sections[${i}].name`, section);
    for (const [k, { field, direction }] of measures.entries()) {
      name(`sections[${i}].measures[${k}].field`, field);
      unit(`sections[${i}].measures[${k}].direction`, direction);
    }
    if (measures.length === 0)
      refuse(`sections[${i}].measures`, measures, "at least one measure", "Declare a width or drop the section.");
    if (outline !== undefined && outline < 1)
      refuse(`sections[${i}].outline`, outline, "an exponent of at least 1", "Use 1 for a rectangle or 2 for an ellipse.");
  }
  for (const field of [...subject.scales, ...(subject.height === undefined ? [] : [subject.height])])
    if (!known.has(field) || subject.sections.some((section: IAutoMovieRecoveryPhotoSubject.ISection): boolean => section.name === field))
      refuse("scales", field, "measures that the subject declares", "Declare the measure or drop its name.");
  if (errors.length > 0) return [];

  const families: IPhotoFamily[] = [];
  for (const group of pairs.values()) {
    const directions: Readonly<AutoMovieVector3Tuple>[] = group.map(({ direction }) => direction);
    square("distances", directions);
    const { from, to } = group[0]!;
    families.push({
      name: `${from} - ${to}`, power: 1, axes: createPhotoAxes(directions),
      fields: group.map(({ field }) => field), ends: { from, to }, section: null,
    });
  }
  for (const [i, section] of subject.sections.entries()) {
    const directions: Readonly<AutoMovieVector3Tuple>[] = section.measures.map(({ direction }) => direction);
    square(`sections[${i}].measures`, directions);
    families.push({
      name: section.name, power: section.outline ?? 2, axes: createPhotoAxes(directions),
      fields: section.measures.map(({ field }) => field), ends: null, section,
    });
  }
  return errors.length > 0 ? [] : families;
}
