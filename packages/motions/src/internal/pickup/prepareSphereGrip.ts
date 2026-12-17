import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { readPrehensionAperture } from "../prehension/readPrehensionAperture";
import { preparePickUpDigitTrajectory } from "./preparePickUpDigitTrajectory";

/**
 * Bind a centred sphere's power grip once in the wrist frame. Rotating the
 * hand around the sphere preserves all material distances except the floor.
 * An absent result names another type of grip. Null means no station fitted.
 */
export function prepareSphereGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanGrasp.ITarget,
  floor: number | undefined,
  reference: () => IAutoMovieQuaternion,
  rotates: boolean = false,
): ISphereGrip | null | undefined {
  const collider = target.colliders[0];
  if (target.grip !== "power" || target.colliders.length !== 1 ||
      collider?.shape.kind !== "sphere") return undefined;
  const radius: number = collider.shape.radius;
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    collider.frame.position,
    AutoMovieCoreQuaternion.rotateVector(
      collider.frame.rotation,
      collider.shape.transform.position,
    ),
  );
  // Only roundoff from composing the two frames may separate the authored
  // centre and aperture from the collider. Never recenter an offset grasp.
  const precision: number = Number.EPSILON * Math.max(
    radius, AutoMovieCoreVector3.length(centre), AutoMovieCoreVector3.length(collider.frame.position),
  );
  if (Math.abs(target.width - 2 * radius) > Number.EPSILON * target.width ||
      AutoMovieCoreVector3.distance(centre, target.point) > precision) return undefined;
  const name: AutoMovieHumanoidBone = `${side}Hand`;
  const hand = body.profile.segments.find((segment) => segment.bone === name);
  if (hand === undefined || hand.shapes.length === 0) return null;
  const rest: IAutoMovieResolvedBones = body.poseResolution.prepareTuples([
    name, `${side}IndexProximal`, `${side}LittleProximal`,
  ])({})({ skeleton: body.skeleton.id, root: null });
  const origin = rest[AutoMovieCoreBoneIndex[name]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    origin.worldRotation,
  );
  function knuckle(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(
        rest[AutoMovieCoreBoneIndex[bone]]!.worldPosition,
        origin.worldPosition,
      ),
    );
  }
  const index: IAutoMovieVector3 = knuckle(`${side}IndexProximal`);
  const little: IAutoMovieVector3 = knuckle(`${side}LittleProximal`);
  const palm: IAutoMovieMotionHumanHand.IFrame = prepareOffset(body, side, "palm", "flat")();
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    palm.normal,
    palm.forward,
  );
  // Centre the longitudinal support in the palm shared by the outer rays.
  // The transverse minimax station bisects their span. Moving toward it
  // shortens the little finger's reach at the expense of thumb opposition.
  const reach: number = Math.min(
    AutoMovieCoreVector3.dot(index, palm.forward),
    AutoMovieCoreVector3.dot(little, palm.forward),
  );
  const row: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    palm.point,
    palm.forward,
    reach / 2 - AutoMovieCoreVector3.dot(palm.point, palm.forward),
  );
  const span: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(index, little), 0.5),
      row,
    ),
    across,
  );
  const distances = hand.shapes.map((shape) =>
    AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreQuaternion.identity(),
    }),
  );
  const close = prepareCloseHumanGrip(body, side, target.grip);
  const model = preparePickUpDigitTrajectory(body, side, collider);
  const peak: number = readPrehensionAperture(target.width);
  const rotation: IAutoMovieQuaternion = reference();
  // A convex palm hull need not be a capsule. Its offset by the sphere
  // cuts a line in an interval. Approach that interval from the clear side.
  function seat(shift: number): IAutoMovieVector3 | undefined {
    const station: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      row,
      across,
      shift,
    );
    function clear(height: number): boolean {
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        station,
        palm.normal,
        height,
      );
      return distances.every((distance) => distance(point, point) >= radius);
    }
    let inside: number = 0;
    let outside: number = radius;
    if (clear(inside) || !clear(outside)) return undefined;
    while (outside - inside > 1e-7) {
      const middle: number = (outside + inside) / 2;
      if (clear(middle)) outside = middle;
      else inside = middle;
    }
    return AutoMovieCoreVector3.addScaled(station, palm.normal, outside);
  }
  // A small sphere can still miss the shortest finger under the midpoint.
  // The little MCP bounds the remaining support in that direction. Keep
  // the original station first, then bisect toward that MCP only on a miss.
  const outer: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(little, row),
    across,
  );
  let lower: number = 0;
  let upper: number = span;
  let extended: boolean = false;
  do {
    const shift: number = (lower + upper) / 2;
    const local: IAutoMovieVector3 | undefined = seat(shift);
    if (local === undefined) {
      upper = shift;
      continue;
    }
    function at(
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieMotionHumanHand.IWrist {
      return {
        rotation,
        point: AutoMovieCoreVector3.subtract(
          centre,
          AutoMovieCoreQuaternion.rotateVector(rotation, local!),
        ),
      };
    }
    const wrist: IAutoMovieMotionHumanHand.IWrist = at(rotation);
    const contact = close(wrist, target.colliders);
    if (contact.gaps.Little !== undefined && contact.gaps.Little > 0.002) {
      lower = shift;
      if (!extended && upper === span && Math.abs(upper - lower) <= 1e-7 &&
          (outer - span) * span >= 0) {
        upper = outer;
        extended = true;
      }
    } else {
      // A fixed approach must clear its support here. A rotating family
      // tests the floor separately at every actual wrist orientation.
      const joints = model.close(
        wrist,
        contact.joints,
        peak,
        rotates ? undefined : floor,
      );
      if (joints !== undefined)
        return {
          at, joints, model, floor,
          clears: floor === undefined ? () => true : model.prepareFloor(joints, floor),
        };
      upper = shift;
    }
  } while (Math.abs(upper - lower) > 1e-7);
  return null;
}

interface ISphereGrip {
  at(rotation: IAutoMovieQuaternion): IAutoMovieMotionHumanHand.IWrist;
  clears(wrist: IAutoMovieMotionHumanHand.IWrist): boolean;
  joints: IAutoMovieMotionHumanPosture["joints"];
  model: ReturnType<typeof preparePickUpDigitTrajectory>;
  floor: number | undefined;
}
