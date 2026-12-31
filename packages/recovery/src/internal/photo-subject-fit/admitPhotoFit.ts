import type { IAutoMovieRecoveryError } from "../contracts";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refusePhotoInput } from "../photo-measure/refusePhotoInput";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { preparePhotoFitPrior } from "./preparePhotoFitPrior";

/**
 * Check the numbers of a request in the order of its inputs.
 *
 * A mark, outline, length or prior with an unusable number is left out. A photo
 * with an unusable camera stays in its place without marks. A start outside its
 * limits moves to them.
 *
 * @returns The usable request, or null without a photo.
 */
export function admitPhotoFit(
  model: IPhotoSubjectModel,
  views: readonly IPhotoSubjectView[],
  options: IPhotoSubjectOptions,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoFitProblem | null {
  const { lengths = [], outlierDeviations = Infinity, maxIterations } = options;
  function check(
    valid: boolean,
    path: string,
    value: unknown,
    expected: string,
    fix: string,
  ): boolean {
    if (!valid) errors.push(refusePhotoInput(path, value, expected, fix));
    return valid;
  }
  function positive(value: number, path: string): boolean {
    return check(
      value > 0,
      path,
      value,
      "a positive number",
      "Supply a positive number.",
    );
  }
  function dimensions(
    values: readonly number[],
    count: number,
    path: string,
  ): boolean {
    return check(
      values.length === count,
      path,
      values,
      `${count} coordinates`,
      "Supply every coordinate.",
    );
  }
  const paths: Set<string> = new Set();
  const parameters: IPhotoSubjectModel.IParameter[] = model.parameters.map(
    (
      parameter: IPhotoSubjectModel.IParameter,
      j: number,
    ): IPhotoSubjectModel.IParameter => {
      const { path, start, step, minimum = -Infinity, maximum = Infinity } = parameter;
      const { prior, ...rest } = parameter;
      const at: string = `$input.model.parameters[${j}]`;
      check(!paths.has(path), at + ".path", path, "a path of its own", "Name each parameter once.");
      paths.add(path);
      const from: number = check(start >= minimum && start <= maximum, at + ".start", start,
        "a value within the limits", "Start inside the limits.")
        ? start
        : Math.min(maximum, Math.max(minimum, start));
      const sized: boolean = positive(step, at + ".step");
      const known = prior !== undefined && positive(prior.deviation, at + ".prior.deviation");
      return {
        ...rest, ...(known ? { prior } : {}), start: from,
        // Without a step the value's own size is the scale of its changes.
        step: sized ? step : Math.abs(from) || 1,
      };
    },
  );
  check(
    views.length > 0,
    "$input.views",
    0,
    "at least one view",
    "Supply a photo.",
  );
  const seen: IPhotoSubjectView[] = views.map((
    view: IPhotoSubjectView,
    i: number,
  ): IPhotoSubjectView => {
    const { camera, landmarks = [], outline, knot } = view;
    const shared = knot !== undefined ? { knot } : {};
    const at: string = `$input.views[${i}]`;
    const placed: boolean = (camera.type === "perspective"
      ? [
          dimensions(camera.intrinsic, 9, at + ".camera.intrinsic"),
          dimensions(camera.pose.rotation, 9, at + ".camera.pose.rotation"),
          dimensions(camera.pose.translation, 3, at + ".camera.pose.translation"),
        ]
      : [
          dimensions(camera.rotation, 9, at + ".camera.rotation"),
          dimensions(camera.offset, 2, at + ".camera.offset"),
          positive(camera.scale, at + ".camera.scale"),
        ]).every((valid: boolean): boolean => valid);
    if (!placed)
      return { camera: camera.type === "perspective" ? { ...camera, free: [] } : { ...camera, free: [] }, ...shared };
    const marks: NonNullable<IPhotoSubjectView["landmarks"]> = landmarks.filter((
      { pixel, deviationPx },
      k: number,
    ): boolean =>
      [dimensions(pixel, 2, `${at}.landmarks[${k}].pixel`), positive(deviationPx, `${at}.landmarks[${k}].deviationPx`)]
        .every((valid: boolean): boolean => valid));
    if (!outline) return { camera, landmarks: marks, ...shared };
    const points: typeof outline.points = outline.points.filter((
      point,
      k: number,
    ): boolean =>
      dimensions(point, 2, `${at}.outline.points[${k}]`));
    return positive(outline.deviationPx, at + ".outline.deviationPx")
      ? { camera, landmarks: marks, outline: { ...outline, points }, ...shared }
      : { camera, landmarks: marks, ...shared };
  });
  const measured: IPhotoSubjectOptions.ILength[] = lengths.filter((
    { length, deviation }: IPhotoSubjectOptions.ILength,
    i: number,
  ): boolean =>
    [positive(length, `$input.options.lengths[${i}].length`), positive(deviation, `$input.options.lengths[${i}].deviation`)]
      .every((valid: boolean): boolean => valid));
  const outlier: number = check(
    outlierDeviations > 0,
    "$input.options.outlierDeviations",
    outlierDeviations,
    "a positive number",
    "Supply standard deviations or omit it.",
  )
    ? outlierDeviations
    : Infinity;
  const iterations: number | null = maxIterations !== undefined && check(Number.isSafeInteger(maxIterations) && maxIterations >= 0,
    "$input.options.maxIterations", maxIterations, "a nonnegative integer", "Supply a count or omit it.") ? maxIterations : null;
  function evaluate(
    values: readonly number[],
    view: number,
  ): IPhotoSubjectModel.IShape | null {
    return model.evaluate(values, view);
  }
  // The rows and columns of a prior that was left out go with it.
  const declared: number[] = model.parameters.flatMap(
    ({ prior }: IPhotoSubjectModel.IParameter, j: number): number[] => (prior
      ? [j]
      : []),
  );
  function keep<T>(list: readonly T[]): readonly T[] {
    return list.length === declared.length
      ? list.filter(
          (_: T, k: number): boolean => parameters[declared[k]!]!.prior !== undefined,
        )
      : list;
  }
  const priorCovariance: readonly (readonly number[])[] | undefined =
    model.priorCovariance && keep(model.priorCovariance.map(keep));
  const joint: IPhotoFitProblem["prior"] | null = preparePhotoFitPrior({
    parameters,
    evaluate,
    ...(priorCovariance ? { priorCovariance } : {}),
  });
  check(
    joint !== null,
    "$input.model.priorCovariance",
    priorCovariance,
    "a symmetric positive definite matrix over the parameters with a prior",
    "Correct the covariance or omit it.",
  );
  if (views.length === 0) return null;
  return {
    model: { parameters, evaluate },
    views: seen, lengths: measured, outlier, iterations,
    // Without a usable covariance the priors count one by one.
    prior: joint ?? preparePhotoFitPrior({ parameters, evaluate }) ?? [],
    topologies: new Map(),
  };
}
