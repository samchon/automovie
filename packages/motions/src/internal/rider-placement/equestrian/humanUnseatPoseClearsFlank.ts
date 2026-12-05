import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { type IHumanMountedFrameReader } from "./HumanMountedFrame";
import {
  type IHumanUnseatFlightFlight,
  prepareHumanUnseatFlightAt,
} from "./HumanUnseatFlight";

/**
 * Refuse a sideways fall whose root would cross the carrier's flank below the
 * seat: inside the half width the rider's feet straddle, lower than the
 * seat.
 * Parameter body: The body.
 * Parameter entry: The seated entry posture.
 * Parameter origin: The carrier contact's frame at the act's start.
 * Parameter carrier: The carrier contact's frame reader.
 * Parameter release: The release, film seconds.
 * Parameter flight: The flight.
 * When the flight passes through the flank.
 */
export function humanUnseatPoseClearsFlank(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  origin: IAutoMovieRigidTransform,
  carrier: IHumanMountedFrameReader,
  release: number,
  flight: IHumanUnseatFlightFlight,
): void {
  const local = (
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  const feet: number[] = [entry.limbs.leftLeg?.point, entry.limbs.rightLeg?.point]
    .filter((p): p is IAutoMovieVector3 => p !== undefined)
    .map((p: IAutoMovieVector3): number => Math.abs(local(origin, p).x));
  const flank: number =
    feet.length === 0
      ? body.measure.hipHalfWidth
      : Math.max(...feet) - body.measure.shankRadius;
  const at = prepareHumanUnseatFlightAt(flight);
  for (let k: number = 1; k <= 8; ++k) {
    const t: number = (flight.land * k) / 8;
    const p: IAutoMovieVector3 = local(carrier(release + t), at(t));
    if (Math.abs(p.x) < flank && p.y < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "push",
        value: AutoMovieEngineVector3.length(flight.push),
        feasible: null,
        reason: `the fall crosses the carrier's flank ${t.toFixed(3)} s after the release`,
        fix: "push the fall harder to the side, or fall backward or forward",
      });
  }
}
