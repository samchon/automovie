import {
  AutoMovieEngineHumanoidSurfaceRays,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanMountRider } from "./HumanMountRider";
import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";

/*
 * How deep a hand's palm skin lies below its palm socket at the station a
 * holding hand closes on: `HumanMountRider.CENTRE` hand lengths along the
 * fingers from the palm socket, measured along the palm's normal to the body's
 * own skin. A ride's round articulated handle is held at this depth
 * (`HumanRideHands`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surfaces: The body's surface rays at rest, built once by the caller.
 * Returns: The depth, metres.
 */
export function measureRidePalmDepth(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surfaces: ReturnType<typeof AutoMovieEngineHumanoidSurfaceRays.tools>,
): number {
  const palm: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
  const bone: IAutoMovieResolvedBone = surfaces.at(palm.bone);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bone.worldRotation,
    palm.normal,
  );
  const fingers: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bone.worldRotation,
    palm.forward!,
  );
  const station: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineVector3.scale(
      fingers,
      HumanMountRider.CENTRE * body.measure.hand,
    ),
  );
  const skin: IAutoMovieVector3 = surfaces.exit(palm.bone, station, normal);
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(skin, station),
    normal,
  );
}

/*
 * The ride's handles' palm depths (`measureRidePalmDepth`).
 */
export namespace measureRidePalmDepth {
  /*
   * Measure, once, the palm depth of every holding hand whose handle is a round
   * riding handle on a fixed seat and declares no depth of its own.
   * Parameter body: The body.
   * Parameter handles: The ride's handles by hand.
   * Parameter holding: The hands that hold.
   * Parameter fixedSeat: Whether the rider sits a fixed seat.
   * Returns: The depth of each hand that needs one, which the caller sets on
   * its handle.
   */
  export function handles(
    body: IAutoMovieMotionHumanBody,
    handles: Partial<Record<AutoMovieHumanSide, IHumanRideHandsHandle>>,
    holding: readonly AutoMovieHumanSide[],
    fixedSeat: boolean,
  ): Partial<Record<AutoMovieHumanSide, number>> {
    const rounded: AutoMovieHumanSide[] = holding.filter(
      (side: AutoMovieHumanSide): boolean => {
        const held: IHumanRideHandsHandle = (
          side === "left" ? handles.left : handles.right
        )!;
        const a: IAutoMovieAffordance | undefined = held.affordance;
        return (
          fixedSeat &&
          held.palmDepth === undefined &&
          a?.kind === "handle" &&
          a.rides !== undefined &&
          a.symmetry === "round" &&
          a.aperture !== undefined
        );
      },
    );
    if (rounded.length === 0) return {};
    const surfaces: ReturnType<
      typeof AutoMovieEngineHumanoidSurfaceRays.tools
    > = AutoMovieEngineHumanoidSurfaceRays.tools(body.skeleton, body.profile);
    // The hands listed are distinct, so each depth is measured once.
    const depths: Partial<Record<AutoMovieHumanSide, number>> = {};
    for (const side of rounded) {
      const depth: number = measureRidePalmDepth(body, side, surfaces);
      if (side === "left") depths.left = depth;
      else depths.right = depth;
    }
    return depths;
  }
}
