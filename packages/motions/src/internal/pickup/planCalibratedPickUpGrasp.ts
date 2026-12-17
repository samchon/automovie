import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import type { IPickUpLift } from "./IPickUpLift";
import { placePickUpTargetAlongGrip } from "./placePickUpTargetAlongGrip";
import { planClearedPickUpGrasp } from "./planClearedPickUpGrasp";
import { planPickUpGrasp } from "./planPickUpGrasp";

/**
 * Fit a stationary power grasp with the wrist and fingers coupled.
 *
 * A sphere needs the whole-body trajectory only after a direct reach fails
 * or crosses the body. Capsules also check digit seating on the first wrist.
 * A retry's plan passes `settle`, the stage after it, from the stances
 * admitted in turn (`planClearedPickUpGrasp`).
 */
export function planCalibratedPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  lift: IPickUpLift,
  retry?: "obstruction" | "reach",
  settle?: (
    planned: ReturnType<typeof planPickUpGrasp>,
  ) => ReturnType<typeof planPickUpGrasp>,
): ReturnType<typeof planPickUpGrasp> {
  const { params, entry }: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams> = context;
  if (
    context.carrier !== undefined ||
    entry.base.kind !== "standing" ||
    params.use !== undefined ||
    entry.holds.left === params.prop ||
    entry.holds.right === params.prop
  )
    return { success: true, value: undefined };
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    params.prop,
  );
  if (!bound.success) return bound;
  const reader: IAutoMovieMotionHumanPropReader = bound.value;
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  if (
    !prop.shapes?.length ||
    !(prop.shapes.length === 1
      ? (retry !== "reach" && prop.shapes[0]?.kind === "capsule") ||
        (retry !== undefined && prop.shapes[0]?.kind === "sphere")
      : retry === undefined && prop.shapes.every((shape) => shape.kind === "capsule")) ||
    prop.fixed === true ||
    prop.soft !== undefined ||
    prop.motion !== undefined ||
    prop.hasArticulations === true ||
    prop.mounted !== undefined ||
    prop.worn !== undefined ||
    prop.held !== undefined ||
    reader.holderAt?.(context.offset) !== undefined ||
    reader.mountAt?.(context.offset) !== undefined ||
    reader.launchAt?.(context.offset) !== undefined
  )
    return { success: true, value: undefined };
  const aperture: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean => site.id === params.handle,
  );
  if (aperture === undefined || (aperture.grip ?? "power") !== "power")
    return { success: true, value: undefined };
  const material: ReturnType<typeof prepareHumanGraspTargetModel> = prepareHumanGraspTargetModel(
    prop,
    aperture,
    context.offset,
  );
  if (!material.success) return material;
  const target: ReturnType<typeof placePickUpTargetAlongGrip<IAutoMovieMotionHumanGrasp.ITarget>> = placePickUpTargetAlongGrip(
    context,
    material.value.at(reader.frame(context.offset)),
  );
  if (!target.success) return material.warnings === undefined ? target
    : { ...target, warnings: [...material.warnings, ...(target.warnings ?? [])] };
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(material.warnings ?? []),
    ...(target.warnings ?? []),
  ];
  const compound: boolean = prop.shapes.length > 1;
  const band = prop.shapes.find((shape) =>
    (shape.kind === "sphere" || shape.kind === "capsule") &&
    Math.abs(target.value.width - 2 * shape.radius) < 1e-8 &&
    (!compound || (shape.kind === "capsule" && aperture.length !== undefined &&
      AutoMovieCoreVector3.distance(shape.transform.position, aperture.frame.translation) < 1e-8)),
  );
  if (band === undefined || (compound && aperture.symmetry !== "round"))
    return { success: true, value: undefined, ...(warnings.length === 0 ? {} : { warnings }) };
  // A round grip can share an axis with narrower sections. Keep the named
  // band's aperture and position. Every section still obstructs the digits.
  if (compound) {
    const axis = AutoMovieCoreQuaternion.rotateVector(aperture.frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
    });
    for (const shape of prop.shapes) {
      const direction = AutoMovieCoreQuaternion.rotateVector(
        shape.transform.rotation,
        { x: 0, y: 1, z: 0 },
      );
      const delta = AutoMovieCoreVector3.subtract(
        shape.transform.position,
        aperture.frame.translation,
      );
      if (shape.kind !== "capsule" || 2 * shape.radius > target.value.width + 1e-8 ||
          AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(direction, axis)) >= 1e-8 ||
          AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(delta, axis)) >= 1e-8)
        return { success: true, value: undefined, ...(warnings.length === 0 ? {} : { warnings }) };
    }
  }
  // A retry keeps the arm out of the body, from the stances admitted in turn.
  const plan: ReturnType<typeof planPickUpGrasp> = retry === undefined
    ? planPickUpGrasp(
        context,
        side,
        lift,
        { type: "stationary", target: target.value },
        compound,
      )
    : planClearedPickUpGrasp(context, side, lift, target.value, settle);
  return warnings.length === 0
    ? plan
    : { ...plan, warnings: [...warnings, ...(plan.warnings ?? [])] };
}
