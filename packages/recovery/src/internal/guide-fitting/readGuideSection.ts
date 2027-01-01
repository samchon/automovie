import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IAutoMovieRecoveryError, IAutoMovieRecoveryResult } from "../contracts";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { angleSpan } from "./angleSpan";
import { guideDirection } from "./guideDirection";
import { guideRadius } from "./guideRadius";
import { scaledRadius } from "./scaledRadius";

/** Read edited rays without reselecting any correspondences. */
export function readGuideSection(
  model: AutoMovieRecoveryGuideFitting.IModel,
  stationMm: number,
): IAutoMovieRecoveryResult<AutoMovieRecoveryGuideFitting.ISection> {
  const operator: string = "radial-section/1";
  const [lo, hi] = model.intervalMm;
  const rays: readonly AutoMovieRecoveryGuideFitting.IRay[] = model.rays;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  function invalid(path: string, value: unknown, reason: string): void {
    errors.push(recoveryAdmissionFinding(path, value, "One valid radial chart.", reason,
      "Restore the chart or change the offending coordinate."));
  }
  function finite(value: number): boolean {
    return Math.abs(value) < Infinity;
  }
  // The difference of opposite endpoints can overflow.
  if (!finite(lo) || !finite(hi) || lo >= hi || hi - lo === Infinity) invalid("$model.intervalMm", model.intervalMm, "Invalid station interval.");
  else if (!finite(stationMm) || stationMm < lo || stationMm > hi) invalid("$stationMm", stationMm, "Extrapolation is unsupported.");
  if (rays.length < 3) invalid("$model.rays", rays.length, "A closed loop needs three or more corners.");
  const keys: number[] = [];
  for (const [i, { angle, radiusMm, profile }] of rays.entries()) {
    const path: string = `$model.rays[${i}]`;
    const previous: number = rays[i === 0 ? rays.length - 1 : i - 1]!.angle;
    if (!finite(angle) || angle <= -Math.PI || angle > Math.PI || (i > 0 && angle <= previous) ||
      angleSpan(previous, angle) >= Math.PI)
      invalid(path + ".angle", angle, "The angles must increase, with each arc shorter than a half turn.");
    if (!finite(radiusMm) || radiusMm <= 0) invalid(path + ".radiusMm", radiusMm, "Invalid reference radius.");
    if (profile === undefined) continue;
    keys.push(i);
    if (profile.length < 2 || profile[0]![0] !== lo || profile[profile.length - 1]![0] !== hi)
      invalid(path + ".profile", profile.length, "The profile must cover the complete interval.");
    for (const [j, [h, r]] of profile.entries())
      if (!finite(h) || !finite(r) || (j > 0 && h <= profile[j - 1]![0]) || r <= 0)
        invalid(`${path}.profile[${j}]`, [h, r], "Expected increasing height with positive radius.");
  }
  if (errors.length) return interruptedRecovery(operator, { success: false, value: null, errors });

  const pointsMm: AutoMovieVector2Tuple[] = [];
  const radii: number[] = keys.map((i: number): number => guideRadius(rays[i]!.profile!, stationMm));
  let k: number = 0;
  for (const [i, ray] of rays.entries()) {
    let r: number = ray.radiusMm;
    if (keys[k] === i) {
      r = radii[k]!;
      ++k;
    } else if (keys.length) {
      const a: number = k === 0 ? keys.length - 1 : k - 1;
      const b: number = k === keys.length ? 0 : k;
      const left: AutoMovieRecoveryGuideFitting.IRay = rays[keys[a]!]!;
      const right: AutoMovieRecoveryGuideFitting.IRay = rays[keys[b]!]!;
      r = scaledRadius(ray.angle, r, left.angle, right.angle,
        radii[a]! / left.radiusMm, radii[b]! / right.radiusMm);
    }
    // The relative scale can exceed the representable range on an edited ray.
    if (r > 0 && r < Infinity) {
      const { x, y } = guideDirection(ray.angle);
      pointsMm.push([x * r, y * r]);
    } else invalid(`$model.rays[${i}]`, r, "The edited radius is outside the representable range.");
  }
  if (errors.length) return interruptedRecovery(operator, { success: false, value: null, errors });
  if (model.clockwise) pointsMm.reverse();
  return completeRecovery(operator, "complete", { stationMm, closed: true, pointsMm }, []);
}
