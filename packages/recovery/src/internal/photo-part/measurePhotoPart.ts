import type { IPhotoPart } from "../../photo/IPhotoPart";
import type { IPhotoPartEstimate } from "../../photo/IPhotoPartEstimate";
import type { IPhotoPartFit } from "../../photo/IPhotoPartFit";
import type { IPhotoPartOmission } from "../../photo/IPhotoPartOmission";
import type { IPhotoPartOptions } from "../../photo/IPhotoPartOptions";
import type { IPhotoPartScale } from "../../photo/IPhotoPartScale";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";
import type { IPhotoPartSpan } from "./IPhotoPartSpan";
import type { IPhotoPartTurn } from "./IPhotoPartTurn";
import { estimatePhotoPartPose } from "./estimatePhotoPartPose";
import { measurePhotoCondition } from "./measurePhotoCondition";
import { projectPhotoPartSpan } from "./projectPhotoPartSpan";
import { readPhotoSites } from "./readPhotoSites";

/** Measure every span of a part under the checks measurePart lists. */
export function measurePhotoPart<Condition extends string>(
  part: IPhotoPart<Condition>,
  sites: IFaceSiteTable,
  points: readonly IPhotoFacePoint[],
  options: IPhotoPartOptions,
): IPhotoPartFit<Condition> {
  const { mmPerPixel, known, limits, correction } = options;
  const tilt: number = options.tiltDegrees ?? part.tiltDegrees;
  const places: ReadonlyMap<string, IPhotoFacePoint> = readPhotoSites(
    sites,
    points,
  );
  const turn: IPhotoPartTurn | null = estimatePhotoPartPose(part.shape, places);
  const names: Condition[] = Object.keys(part.conditions) as Condition[];
  const conditions: Record<Condition, number | null> = Object.fromEntries(
    names.map((name: Condition): [Condition, number | null] => [
      name,
      measurePhotoCondition(part.conditions[name], places),
    ]),
  ) as Record<Condition, number | null>;
  function met(name: Condition): boolean {
    const gap: number | null = conditions[name];
    return gap !== null && gap <= part.conditions[name].maximum;
  }
  function project(span: IPhotoPart.ISpan<Condition>): IPhotoPartSpan {
    return projectPhotoPartSpan(span, turn?.rotation ?? null, places);
  }

  // A correction is made for a straight, perspective-qualified front view, so it runs only when all checks pass.
  const flat: boolean =
    turn === null || turn.perspectiveDistortion <= MAX_PERSPECTIVE_DISTORTION;
  const front: boolean = turn !== null && turn.tilt <= tilt && flat;
  const visible: boolean = flat && (front || !part.frontOnly);
  let scale: IPhotoPartScale | null = null;
  if (mmPerPixel !== undefined) {
    if (mmPerPixel !== null && mmPerPixel > 0)
      scale = { type: "measured", mmPerPixel };
  } else {
    const field: string = part.scale;
    const span: IPhotoPart.ISpan<Condition> | undefined = part.spans.find(
      (item: IPhotoPart.ISpan<Condition>): boolean => item.field === field,
    );
    const length: number | undefined = known?.[field];
    if (span && length !== undefined) {
      const seen: IPhotoPartSpan = project(span);
      const implied = seen.pixels !== null && seen.pixels > 0 && visible && seen.tilt !== null && seen.tilt <= tilt && (span.conditions ?? []).every(met)
        ? length / seen.pixels
        : null;
      // Plain positive acceptance rejects an unseen span and arithmetic overflow.
      if (implied !== null && implied > 0 && implied < Infinity)
        scale = { type: "assumed", field, length, mmPerPixel: implied };
    }
  }

  const corrections: Readonly<Record<string, number | null>> | null =
    correction && front && scale !== null && names.every(met)
      ? correction.read()
      : null;
  const estimates: IPhotoPartEstimate[] = [];
  const omissions: IPhotoPartOmission<Condition>[] = [];
  function admit(
    field: string,
    pixels: number,
    foreshortening: number,
    learned: boolean,
  ): boolean {
    const value: number = pixels * scale!.mmPerPixel;
    const range: { readonly minimum: number; readonly maximum: number } | undefined = limits?.[field];
    // A scaled length that overflows or underflows fails the acceptance.
    const representable: boolean = value > 0 && value < Infinity;
    if (!representable) return false;
    if (range && (value < range.minimum || value > range.maximum))
      return false;
    estimates.push({
      field,
      value,
      foreshortening,
      ...(learned ? { learned } : {}),
    });
    return true;
  }
  for (const span of part.spans) {
    const { field } = span;
    const supplied: boolean = correction?.fields.includes(field) ?? false;
    // Neither the length that sets the scale nor an absent correction is a finding.
    if (field === part.scale && mmPerPixel === undefined) continue;
    if (span.corrected && !supplied) continue;
    const seen: IPhotoPartSpan = project(span);
    const failed: Condition | undefined = span.conditions?.find(
      (name: Condition): boolean => !met(name),
    );
    const inView = visible && seen.tilt !== null && seen.tilt <= tilt;
    const reason: IPhotoPartOmission<Condition>["reason"] | null =
      seen.lean > tilt && !inView
        ? "depth"
        : !inView || (span.corrected && !front)
          ? "view"
          : (failed ?? (scale === null ? "scale" : null));
    if (reason !== null) {
      omissions.push({ field, reason });
      continue;
    }
    const pixels: number | null | undefined = supplied
      ? corrections?.[field]
      : null;
    if (
      typeof pixels === "number" &&
      admit(field, pixels / seen.foreshortening, seen.foreshortening, true)
    )
      continue;
    if (span.corrected)
      omissions.push({ field, reason: corrections === null ? "landmarks" : "domain" });
    else if (seen.pixels === null)
      omissions.push({ field, reason: "landmarks" });
    else if (!admit(field, seen.pixels, seen.foreshortening, false))
      omissions.push({ field, reason: "domain" });
  }
  return { scale, pose: turn?.pose ?? null, conditions, estimates, omissions };
}

/**
 * Maximum depth-dependent radial magnification variation across the face before
 * perspective distortion invalidates scaled-orthographic width measurement.
 * Derived from ISO/IEC 39794-5 portrait standoff distance (~1.25-2 m vs ~9.8 cm face depth).
 */
const MAX_PERSPECTIVE_DISTORTION: number = 0.08;
