import {
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMeasureHumanFloor } from "../motion-compiler/body-measure/prepareMeasureHumanFloor";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";
import type { IMeasuredPush } from "./measure-custody-push/IMeasuredPush";

/** Measure a horizontal handle load on level footing. */
export function measureCustodyPush(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMeasurePush,
): IAutoMovieResult<IMeasuredPush, IAutoMovieMotionError, null> {
  const { handles, resistance }: IAutoMovieMotionHumanCustody.IMeasurePush =
    props;
  const { body, entry: { feet, posture } } = context;
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  function refuse(finding: IHumanMotionAbortProps, point = posture.root): void {
    errors.push(...humanValidationFailure(context, [finding], 0, point).errors);
  }
  if (
    handles.length < 1 ||
    handles.length > 2 ||
    (handles.length === 2 && handles[0]!.side === handles[1]!.side)
  )
    refuse({
      kind: "parameter",
      axis: "handles",
      value: handles,
      feasible: null,
      reason: "a push needs one handle per hand, with at least one hand",
      fix: "give one handle or one for each hand",
    });
  const binding: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.carrier,
  );
  warnings.push(...(binding.warnings ?? []));
  if (!binding.success) errors.push(...binding.errors);
  const reader: IAutoMovieMotionHumanPropReader | null = binding.value;
  const sites: readonly IAutoMovieAffordance[] = reader?.prop.affordances ?? [];
  const entry: IAutoMovieRigidTransform | undefined = reader?.frame(
    context.offset,
  );
  const place: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> | undefined =
    entry === undefined
      ? undefined
      : AutoMovieCoreRigidTransform.preparePoint(entry);
  const heading: IAutoMovieVector3 | undefined = reader !== null && props.direction === "drag"
    ? AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.prepareAxisAngle(UP)(posture.yaw),
        FORWARD,
      )
    : undefined;
  let totalHeight: number = 0;
  for (const [index, { site }] of handles.entries()) {
    if (reader === null || place === undefined) break;
    const handle: IAutoMovieAffordance | undefined = sites.find(
      (candidate: IAutoMovieAffordance): boolean => candidate.id === site,
    );
    if (handle === undefined) {
      refuse({
        kind: "affordance",
        axis: `handles[${index}].site`,
        value: site,
        feasible: {
          kind: "alternatives",
          values: sites.map(({ id }: IAutoMovieAffordance): string => id),
        },
        reason: `"${props.carrier}" declares no handle "${site}"`,
        fix: "name a handle the carrier declares",
      });
      continue;
    }
    const sampled: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null> | undefined =
      reader.prepareSite?.(site)(context.offset);
    warnings.push(...(sampled?.warnings ?? []));
    if (sampled?.success === false) {
      errors.push(...sampled.errors);
      continue;
    }
    const point: IAutoMovieVector3 = sampled?.value.position ??
      place(handle.frame.translation);
    if (heading !== undefined && AutoMovieCoreVector3.dot(
      heading,
      AutoMovieCoreVector3.subtract(point, posture.root),
    ) >= 0)
      refuse({
        kind: "affordance",
        axis: `handles[${index}].site`,
        value: site,
        feasible: null,
        reason: "the drag handle is ahead of the performer's rearward reach",
        fix: "face along the drag with this handle behind the hips",
      }, point);
    totalHeight += point.y;
  }
  const gravity: number = AutoMovieCoreGravity.STANDARD;
  const weight: number = body.massModel.mass * gravity;
  let newtons: number | undefined;
  if (resistance.type === "force") newtons = resistance.newtons;
  else {
    for (const field of ["load", "coefficient"] as const) {
      const amount: typeof resistance[typeof field] = resistance[field];
      if (typeof amount !== "number")
        refuse({
          kind: "parameter",
          axis: `resistance.${field}`,
          value: amount,
          reason: "weight-based resistance needs a resolved load and coefficient",
          fix: "give the load in kilograms and a numeric coefficient",
        });
      else if (amount < 0)
        refuse({
          kind: "parameter",
          axis: `resistance.${field}`,
          value: resistance[field],
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: field === "load" ? "kg" : "",
          },
          reason: `the carrier's resistance ${field} is negative`,
          fix: `give a nonnegative ${field}`,
        });
    }
    if (reader !== null && reader.prop.body === undefined)
      refuse({
        kind: "parameter",
        axis: "resistance",
        value: resistance,
        feasible: null,
        reason: `"${props.carrier}" has no mass for a weight-based resistance`,
        fix: "give the carrier a body mass or state its resistance in newtons",
      });
    else if (
      reader?.prop.body !== undefined &&
      typeof resistance.load === "number" &&
      typeof resistance.coefficient === "number" &&
      resistance.load >= 0 &&
      resistance.coefficient >= 0
    )
      newtons =
        resistance.coefficient === 0
          ? 0
          : resistance.coefficient *
            (reader.prop.body.mass + resistance.load) *
            gravity;
  }
  // Same nominal shoe-floor coefficient as workoutWallSit. Coulomb friction
  // gives the horizontal force bound for a purely horizontal handle reaction.
  // Use the same coefficient, mass, gravity order as the resistance above
  // so an equal load cannot round one step above its inclusive limit.
  const maximum: number = 0.6 * body.massModel.mass * gravity;
  if (newtons !== undefined && (newtons < 0 || newtons > maximum))
    refuse({
      kind: "parameter",
      axis: "resistance",
      value: newtons,
      feasible: { kind: "range", minimum: 0, maximum, unit: "N" },
      reason: `the requested ${newtons} N falls outside the nominal traction range`,
      fix: "give a resistance from zero to the stated traction limit",
    });
  if (errors.length !== 0 || reader === null || entry === undefined)
    return { success: false, value: null, errors, ...(warnings.length === 0 ? {} : { warnings }) };
  if (newtons === undefined)
    throw new Error("Admitted resistance needs an effort");

  const floor: number = prepareMeasureHumanFloor(body)(feet);
  // Equal handle force shares give F times their mean height as the moment.
  // The body's weight balances it at a horizontal offset F*h / W. Use hip
  // height as the effective rise of the body line for the trunk-angle proxy.
  const height: number = Math.max(0, totalHeight / handles.length - floor);
  const tilt: number =
    (Math.atan2(newtons * height, weight * body.measure.hipHeight) * 180) /
    Math.PI;
  // P = F*v. Garcin et al. (1996, doi:10.1007/BF00242278) tested sedentary
  // subjects pushing at 7 kg-force and 3 km/h. Use that external power as a
  // provisional staging budget, capped by the shared unloaded slow gait.
  const power: number = 7 * gravity * (3 / 3.6);
  const slow: number = Math.sqrt(
    WALK_FROUDE.slow * gravity * body.measure.hipHeight,
  );
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      reader,
      entry,
      height,
      effort: {
        newtons,
        lean: props.direction === "pull" ? -tilt : tilt,
        speed: newtons === 0 ? slow : Math.min(slow, power / newtons),
      },
    },
  };
}
