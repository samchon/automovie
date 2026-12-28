import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
} from "../contracts";

import { checkPhotoRotation } from "../photo-recovery/checkPhotoRotation";
import type { IPhotoFamily } from "./IPhotoFamily";
import type { IPhotoPreparedSubject } from "./IPhotoPreparedSubject";
import { PHOTO_ROTATION_ERROR } from "./PHOTO_ROTATION_ERROR";
import { createPhotoAxes } from "./createPhotoAxes";
import { refusePhotoInput } from "./refusePhotoInput";

/**
 * Read a subject and join the measures that one oblique mark can mix.
 *
 * A declaration that cannot be used is left out and named. A direction of
 * another length is made a unit vector, and an outline below 1 counts as
 * omitted.
 */
export function preparePhotoFamilies(
  subject: IAutoMovieRecoveryPhotoSubject,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoPreparedSubject {
  const known: Set<string> = new Set();
  function refuse(
    path: string,
    value: unknown,
    expected: string,
    fix: string,
  ): void {
    errors.push(
      refusePhotoInput("$input.subject." + path, value, expected, fix),
    );
  }
  function name(path: string, value: string): boolean {
    const free: boolean = !known.has(value);
    if (!free)
      refuse(path, value, "a name of its own for each measure and section", "Rename one of them.");
    known.add(value);
    return free;
  }
  /** The direction in unit length, or null where it has none. */
  function unit(
    path: string,
    value: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple | null {
    const [x, y, z] = value;
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (Math.abs(length - 1) <= PHOTO_ROTATION_ERROR) return [x, y, z];
    refuse(path, value, "a unit vector", "Divide the direction by its length.");
    return length > 0 && length < Infinity
      ? [x / length, y / length, z / length]
      : null;
  }
  /** Keep up to three directions that are perpendicular to those before them. */
  function square<Measure extends { readonly direction: Readonly<AutoMovieVector3Tuple> }>(
    path: string,
    measures: readonly Measure[],
  ): Measure[] {
    const kept: Measure[] = [];
    for (const measure of measures)
      if (kept.length < 3 && kept.every(({ direction }: Measure): boolean =>
        Math.abs(AutoMovieGeometrySolidVector.dot([...direction], [...measure.direction])) <= PHOTO_ROTATION_ERROR))
        kept.push(measure);
    if (kept.length < measures.length)
      refuse(path, measures.map(({ direction }: Measure) => direction), "at most three directions, perpendicular to each other",
        "Split the measures or turn them.");
    return kept;
  }

  for (const [view, rotation] of Object.entries(subject.views)) {
    const problem: string | null = checkPhotoRotation(rotation);
    if (problem !== null)
      refuse(`views.${view}`, rotation, problem, "Supply a rotation in row-major order.");
  }
  // Without an upward direction no order and no level can be judged.
  const up: AutoMovieVector3Tuple = unit("up", subject.up) ?? [0, 0, 0];
  const pairs: Map<string, IAutoMovieRecoveryPhotoSubject.IDistance[]> = new Map();
  for (const [i, distance] of subject.distances.entries()) {
    const free: boolean = name(`distances[${i}].field`, distance.field);
    const direction: AutoMovieVector3Tuple | null = unit(
      `distances[${i}].direction`,
      distance.direction,
    );
    if (distance.from === distance.to)
      refuse(`distances[${i}].to`, distance.to, "two different landmarks", "Name the other end.");
    if (!free || direction === null || distance.from === distance.to) continue;
    const key: string = JSON.stringify([distance.from, distance.to]);
    pairs.set(key, [...(pairs.get(key) ?? []), { ...distance, direction }]);
  }
  const sections: IAutoMovieRecoveryPhotoSubject.ISection[] = [];
  for (const [i, section] of subject.sections.entries()) {
    const free: boolean = name(`sections[${i}].name`, section.name);
    const measures: IAutoMovieRecoveryPhotoSubject.ISection["measures"][number][] = [];
    for (const [k, measure] of section.measures.entries()) {
      const own: boolean = name(
        `sections[${i}].measures[${k}].field`,
        measure.field,
      );
      const direction: AutoMovieVector3Tuple | null = unit(
        `sections[${i}].measures[${k}].direction`,
        measure.direction,
      );
      if (own && direction !== null) measures.push({ ...measure, direction });
    }
    if (section.measures.length === 0)
      refuse(`sections[${i}].measures`, section.measures, "at least one measure", "Declare a width or drop the section.");
    if (section.outline !== undefined && section.outline < 1)
      refuse(`sections[${i}].outline`, section.outline, "an exponent of at least 1", "Use 1 for a rectangle or 2 for an ellipse.");
    if (free && measures.length > 0) sections.push({ ...section, measures });
  }
  function measured(field: string): boolean {
    return known.has(field) &&
      !subject.sections.some((
      section: IAutoMovieRecoveryPhotoSubject.ISection,
    ): boolean => section.name === field);
  }
  for (
    const field of
    [...subject.scales, ...(subject.height === undefined ? [] : [subject.height])]
  )
    if (!measured(field))
      refuse("scales", field, "measures that the subject declares", "Declare the measure or drop its name.");

  const families: IPhotoFamily[] = [];
  const distances: IAutoMovieRecoveryPhotoSubject.IDistance[] = [];
  for (const group of pairs.values()) {
    const kept: IAutoMovieRecoveryPhotoSubject.IDistance[] = square(
      "distances",
      group,
    );
    const { from, to } = kept[0]!;
    distances.push(...kept);
    families.push({
      name: `${from} - ${to}`,
      power: 1,
      axes: createPhotoAxes(kept.map(({ direction }) => direction)),
      fields: kept.map(({ field }) => field),
      ends: { from, to },
      section: null,
    });
  }
  for (const section of sections) {
    const kept: IAutoMovieRecoveryPhotoSubject.ISection["measures"][number][] = square(
      `sections[${subject.sections.findIndex(({ name: other }) => other === section.name)}].measures`,
      section.measures,
    );
    families.push({
      name: section.name,
      power: section.outline !== undefined && section.outline >= 1
        ? section.outline
        : 2,
      axes: createPhotoAxes(kept.map(({ direction }) => direction)),
      fields: kept.map(({ field }) => field),
      ends: null,
      section,
    });
  }
  return {
    families,
    subject: {
      ...subject,
      up,
      distances,
      sections,
      scales: subject.scales.filter(measured),
    },
  };
}
