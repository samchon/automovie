import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { preparePhotoFitPrior } from "./preparePhotoFitPrior";

/** Check the numbers of a request in the order of its inputs. */
export function admitPhotoFit(
  model: IPhotoSubjectModel,
  views: readonly IPhotoSubjectView[],
  options: IPhotoSubjectOptions,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoFitProblem {
  const { lengths = [], outlierDeviations = Infinity, maxIterations = 0 } = options;
  function check(valid: boolean, path: string, value: unknown, expected: string, fix: string): void {
    if (!valid) errors.push(refuseRecoveryHumanPhoto(path, value, expected, fix));
  }
  function positive(value: number, path: string): void {
    check(value > 0 && value < Infinity, path, value, "a finite positive number", "Supply a positive number.");
  }
  function finite(values: readonly number[], count: number, path: string): void {
    check(values.length === count && values.every(Number.isFinite), path, values, `${count} finite numbers`, "Supply finite numbers.");
  }
  const paths: Set<string> = new Set();
  for (const [j, { path, start, step, minimum = -Infinity, maximum = Infinity, prior }] of model.parameters.entries()) {
    const at: string = `$input.model.parameters[${j}]`;
    check(!paths.has(path), at + ".path", path, "a path of its own", "Name each parameter once.");
    paths.add(path);
    check(Number.isFinite(start) && start >= minimum && start <= maximum, at + ".start", start,
      "a finite value within the limits", "Start inside the limits.");
    positive(step, at + ".step");
    if (prior) {
      finite([prior.mean], 1, at + ".prior.mean");
      positive(prior.deviation, at + ".prior.deviation");
    }
  }
  check(views.length > 0, "$input.views", 0, "at least one view", "Supply a photo.");
  for (const [i, { camera, landmarks = [], outline }] of views.entries()) {
    const at: string = `$input.views[${i}]`;
    if (camera.type === "perspective") {
      finite(camera.intrinsic, 9, at + ".camera.intrinsic");
      finite(camera.pose.rotation, 9, at + ".camera.pose.rotation");
      finite(camera.pose.translation, 3, at + ".camera.pose.translation");
    } else {
      finite(camera.rotation, 9, at + ".camera.rotation");
      finite(camera.offset, 2, at + ".camera.offset");
      positive(camera.scale, at + ".camera.scale");
    }
    for (const [k, { pixel, deviationPx }] of landmarks.entries()) {
      finite(pixel, 2, `${at}.landmarks[${k}].pixel`);
      positive(deviationPx, `${at}.landmarks[${k}].deviationPx`);
    }
    if (outline) {
      for (const [k, point] of outline.points.entries()) finite(point, 2, `${at}.outline.points[${k}]`);
      positive(outline.deviationPx, at + ".outline.deviationPx");
    }
  }
  for (const [i, { length, deviation }] of lengths.entries()) {
    positive(length, `$input.options.lengths[${i}].length`);
    positive(deviation, `$input.options.lengths[${i}].deviation`);
  }
  check(outlierDeviations > 0, "$input.options.outlierDeviations", outlierDeviations, "a positive number", "Supply standard deviations or omit it.");
  check(Number.isSafeInteger(maxIterations) && maxIterations >= 0, "$input.options.maxIterations", maxIterations,
    "a nonnegative integer", "Supply a count or omit it.");
  const prior: IPhotoFitProblem["prior"] | null = preparePhotoFitPrior(model);
  if (errors.length === 0)
    check(prior !== null, "$input.model.priorCovariance", model.priorCovariance,
      "a symmetric positive definite matrix over the parameters with a prior", "Correct the covariance or omit it.");
  return { model, views, lengths, outlier: outlierDeviations, prior: prior ?? [] };
}
