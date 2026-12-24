import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieRecoveryPhotoSource,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "@automovie/interface";

import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import { checkPhotoRotation } from "../photo-recovery/checkPhotoRotation";
import type { IPhotoFamily } from "./IPhotoFamily";
import type { IPhotoPreparedView } from "./IPhotoPreparedView";
import type { IPhotoRow } from "./IPhotoRow";
import { PHOTO_ROTATION_ERROR } from "./PHOTO_ROTATION_ERROR";
import { findPhotoRotation } from "./findPhotoRotation";
import { isPhotoLength } from "./isPhotoLength";
import { refusePhotoOverflow } from "./refusePhotoOverflow";

/**
 * Read one photo and list its marked lengths.
 *
 * A mark that cannot be used is left out and named, in this order: an unknown
 * direction, a reference that is not positive, a landmark or width that is
 * repeated or not the subject's, a distance that runs the wrong way, two
 * landmarks in the wrong order, edges in the wrong order and a length the
 * arithmetic cannot represent. Of repeated marks the first counts. A wrong order
 * does not say which landmark is misplaced, so both keep their place. A photo of
 * unknown direction shows nothing.
 */
export function preparePhotoView(
  view: IAutoMovieRecoveryPhotoView,
  subject: IAutoMovieRecoveryPhotoSubject,
  families: readonly IPhotoFamily[],
  path: string,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoPreparedView {
  function refuse(
    at: string,
    value: unknown,
    expected: string,
    fix: string,
  ): void {
    errors.push(refuseRecoveryHumanPhoto(path + at, value, expected, fix));
  }
  const rotation: readonly number[] | null = findPhotoRotation(
    view.type,
    subject,
  );
  const problem: string | null = rotation === null
    ? `one of the views ${Object.keys(subject.views).join(", ")}, or a rotation`
    : checkPhotoRotation(rotation);
  if (rotation === null || problem !== null) {
    // A declared view with a wrong rotation is the subject's finding.
    if (rotation === null || typeof view.type !== "string")
      refuse(".type", view.type, problem!, "Name a declared view or supply the camera's rotation.");
    return { rows: [], levels: new Map(), reference: null, down: [0, 0, 0] };
  }
  const { reference } = view;
  if (reference !== undefined && reference.length <= 0)
    refuse(".reference.length", reference.length, "a finite positive reference length in millimetres",
      "Enter the reference object's true length.");
  if (reference !== undefined && reference.pixels <= 0)
    refuse(".reference.pixels", reference.pixels, "a finite positive reference length in pixels",
      "Mark both ends of the reference object on the photo.");

  const right: AutoMovieVector3Tuple = rotation.slice(
    0,
    3,
  ) as AutoMovieVector3Tuple;
  const down: AutoMovieVector3Tuple = rotation.slice(
    3,
    6,
  ) as AutoMovieVector3Tuple;
  const landmarks: Set<string> = new Set([
    ...subject.distances.flatMap((
      { from, to }: IAutoMovieRecoveryPhotoSubject.IDistance,
    ): string[] => [from, to]),
    ...(subject.order ?? []).flat(),
    ...(subject.base === undefined ? [] : [subject.base]),
  ]);
  const levels: Map<string, IAutoMovieRecoveryPhotoView.ILevel> = new Map();
  const places: Map<string, string> = new Map();
  const repeated: Set<string> = new Set();
  for (const [i, level] of view.levels.entries()) {
    const { landmark } = level;
    if (!landmarks.has(landmark))
      refuse(`.levels[${i}].landmark`, landmark, "a landmark of the subject", "Correct the name or declare a distance to it.");
    if (levels.has(landmark)) {
      repeated.add(landmark);
      refuse(
        `.levels[${i}].landmark`,
        landmark,
        "one place per landmark in a photo",
        "Remove the repeated mark or name its own landmark.",
      );
      continue;
    }
    levels.set(landmark, level);
    places.set(landmark, `.levels[${i}]`);
  }
  const rows: IPhotoRow[] = [];
  function add(
    family: IPhotoFamily,
    shares: readonly number[],
    pixels: number,
    source: AutoMovieRecoveryPhotoSource,
    at: string,
    ends: readonly (readonly [string, number])[],
    width?: { y: number | null; limit: number | null; field: string },
  ): void {
    const seen: number[] = shares.flatMap(
      (share: number, k: number): number[] => (share === 0 ? [] : [k]),
    );
    if (seen.length === 0) return;
    const axis: number | null = seen.length === 1 ? seen[0]! : null;
    // A distance that is seen alone may run either way across the photo.
    const turned: number = axis !== null && shares[axis]! < 0 ? -1 : 1;
    const named: number[] = seen.filter(
      (k: number): boolean => family.fields[k] !== undefined,
    );
    const main: number | undefined = named.sort(
      (a: number, b: number): number => Math.abs(shares[b]!) - Math.abs(shares[a]!),
    )[0];
    rows.push({
      family,
      field: width?.field ?? (main === undefined ? family.name : family.fields[main]!),
      coefficients: shares.map((share: number): number => share * turned),
      axis,
      pixels: pixels * turned,
      limit: width?.limit ?? null,
      source,
      path: path + at,
      ends: new Map(
        ends.map(([end, sign]: readonly [string, number]): [string, number] => [
          end,
          sign * turned,
        ]),
      ),
      y: width?.y ?? null,
      right,
    });
  }

  for (const family of families) {
    if (family.ends === null) continue;
    const { from, to } = family.ends;
    const a: IAutoMovieRecoveryPhotoView.ILevel | undefined = levels.get(from);
    const b: IAutoMovieRecoveryPhotoView.ILevel | undefined = levels.get(to);
    if (a === undefined || b === undefined) continue;
    const source: AutoMovieRecoveryPhotoSource = combine(a.source, b.source);
    // Rows grow downward, so a landmark that lies higher has the smaller one.
    add(
      family,
      family.axes.map(
        (axis: AutoMovieVector3Tuple): number => -share(down, axis),
      ),
      a.y - b.y,
      source,
      places.get(to)! + ".y",
      [
        ["y:" + from, 1],
        ["y:" + to, -1],
      ],
    );
    if (a.x !== undefined && b.x !== undefined)
      add(family, family.axes.map((axis: AutoMovieVector3Tuple): number => share(right, axis)), b.x - a.x, source,
        places.get(to)! + ".x", [["x:" + to, 1], ["x:" + from, -1]]);
  }
  const backward: Set<IPhotoRow> = new Set();
  for (const row of rows) {
    const { axis, family, pixels, path: at } = row;
    if (axis === null || family.fields[axis] === undefined || pixels > 0)
      continue;
    backward.add(row);
    errors.push(
      refuseRecoveryHumanPhoto(
        at,
        pixels,
        `"${family.fields[axis]}" running from "${family.ends!.from}" to "${family.ends!.to}"`,
        "Move either landmark so that the distance has its declared direction.",
      ),
    );
  }
  const rising: number = -share(down, subject.up);
  if (Math.abs(rising) === 1)
    for (const [upper, lower] of subject.order ?? []) {
      const a: IAutoMovieRecoveryPhotoView.ILevel | undefined = levels.get(
        upper,
      );
      const b: IAutoMovieRecoveryPhotoView.ILevel | undefined = levels.get(
        lower,
      );
      if (
        a === undefined ||
        b === undefined ||
        repeated.has(upper) ||
        repeated.has(lower)
      )
        continue;
      if ((b.y - a.y) * rising <= 0)
        refuse(places.get(lower)! + ".y", b.y, `"${lower}" below "${upper}"`, "Move either landmark to its place.");
    }

  const widths: Set<string> = new Set();
  for (const [i, width] of view.widths.entries()) {
    const at: string = `.widths[${i}]`;
    const family: IPhotoFamily | undefined = families.find((
      { section, fields }: IPhotoFamily,
    ): boolean =>
      section !== null && (section.name === width.field || fields.includes(width.field)));
    if (family === undefined) {
      refuse(
        at + ".field",
        width.field,
        "a section of the subject or one of its measures",
        "Correct the name or declare the section.",
      );
      continue;
    }
    if (widths.has(width.field)) {
      refuse(
        at + ".field",
        width.field,
        "one width per section or measure in a photo",
        "Remove the repeated width or name its own measure.",
      );
      continue;
    }
    widths.add(width.field);
    const shares: number[] = family.axes.map(
      (axis: AutoMovieVector3Tuple): number => Math.abs(share(right, axis)),
    );
    const own: number = family.fields.indexOf(width.field);
    // A measure along the line of sight cannot be seen in this photo.
    if (own >= 0 && shares[own] === 0) continue;
    if (width.evidence === "unknown") continue;
    if (width.evidence === "envelope" && width.edgeError === undefined)
      continue;
    if (
      width.evidence !== undefined &&
      width.evidence !== "surface" &&
      width.evidence !== "envelope"
    ) {
      refuse(
        at + ".evidence",
        width.evidence,
        "surface, envelope or unknown",
        "Identify the outline or leave it unconfirmed.",
      );
      continue;
    }
    if (width.right <= width.left) {
      refuse(
        at + ".right",
        width.right,
        "a right edge right of the left edge",
        "Place each edge on its own side of the outline.",
      );
      continue;
    }
    const pixels: number = width.right - width.left;
    const limit: number | null = width.evidence === "envelope"
      ? pixels + 2 * width.edgeError!
      : null;
    if (limit !== null && (width.edgeError! < 0 || limit === Infinity)) {
      refuse(
        at + ".edgeError",
        width.edgeError,
        "a finite nonnegative allowance and finite envelope",
        "Check the outer edges and the uncertainty per edge in pixels.",
      );
      continue;
    }
    const axis: number = shares.findIndex(
      (value: number): boolean => value !== 0,
    );
    const single: boolean = shares.filter((value: number): boolean => value !== 0).length ===
      1;
    add(
      family,
      shares,
      pixels,
      width.source,
      at + ".right",
      [
        [`${at}.right`, 1],
        [`${at}.left`, -1],
      ],
      {
        y: width.y ?? null,
        limit,
        field: single ? (family.fields[axis] ?? family.name) : family.name,
      },
    );
  }

  let scale: IAutoMovieRecoveryPhotoView.IReference | null =
    reference !== undefined && reference.length > 0 && reference.pixels > 0
      ? reference
      : null;
  if (scale !== null && !isPhotoLength(scale.length / scale.pixels)) {
    errors.push(
      refusePhotoOverflow(path + ".reference", scale.length / scale.pixels),
    );
    scale = null;
  }
  const usable: IPhotoRow[] = rows.filter((row: IPhotoRow): boolean => {
    const { axis, pixels, path: at } = row;
    if (backward.has(row)) return false;
    // Detects overflow of the difference of two coordinates.
    const lost: boolean = axis === null ? Math.abs(pixels) === Infinity : !isPhotoLength(Math.abs(pixels)) && pixels !== 0;
    if (lost) errors.push(refusePhotoOverflow(at, pixels));
    return !lost;
  });
  return { rows: usable, levels, reference: scale, down };
}

/** Part of a unit vector along a camera axis, without the rounding of the rotation. */
function share(
  camera: AutoMovieVector3Tuple,
  axis: Readonly<AutoMovieVector3Tuple>,
): number {
  const value: number = AutoMovieGeometrySolidVector.dot(camera, [...axis]);
  if (Math.abs(value) <= PHOTO_ROTATION_ERROR) return 0;
  return 1 - Math.abs(value) <= PHOTO_ROTATION_ERROR ? Math.sign(value) : value;
}

/** A reading's source: `corrected` when a person placed either end. */
function combine(
  first: AutoMovieRecoveryPhotoSource,
  second: AutoMovieRecoveryPhotoSource,
): AutoMovieRecoveryPhotoSource {
  return first === "corrected" || second === "corrected"
    ? "corrected"
    : "detected";
}
