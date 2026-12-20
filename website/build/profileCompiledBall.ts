import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightReader,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieProjectileState,
} from "@automovie/interface";
import { AutoMovieMotionCompiler, AutoMovieMotionFactory } from "@automovie/motions";

import { admitted, origin, type IProfileEntityPlan } from "./profile-entities/plan";

/** Author and bind one ball drop, then follow the rebound until the next floor contact. */
export function profileCompiledBall(): IProfileEntityPlan {
  type Inputs = Record<"ball", "flightLaunch"> & Record<"floor", "flightPlane"> & Record<"surface", "flightBounce">;
  const inputs: Inputs = { ball: "flightLaunch", floor: "flightPlane", surface: "flightBounce" };
  const drill: AutoMovieMotionFactory.IScope<Inputs, "drill"> =
    AutoMovieMotionFactory.scope("drill", inputs);
  const drop: AutoMovieMotionFactory.ISlot<"flightLaunch", "drill"> =
    drill.solve("drop", { type: "flightLaunch", launch: "ball" });
  const hit: AutoMovieMotionFactory.ISlot<"flightImpact", "drill"> =
    drill.solve("contact", { type: "flightImpact", flight: drop, plane: "floor" });
  const bounce: AutoMovieMotionFactory.ISlot<"flightContinuation", "drill"> =
    drill.solve("bounce", { type: "flightContinuation", impact: hit, bounce: "surface" });
  const plan: IAutoMovieMotionPlan = admitted(AutoMovieMotionCompiler.compile({
    roots: [drill.define(drop, bounce)],
  }));
  const [incoming, outgoing]: readonly IAutoMovieMotionOutput[] = admitted(plan.bind([
    {
      type: "flightLaunch", name: "ball", generation: 0,
      value: {
        origin: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: 0, z: 2 },
        gravity: AutoMovieGeometryGravity.down(), radius: 0.12, scope: { start: 0, end: 2 },
      },
    },
    {
      type: "flightPlane", name: "floor", generation: 0,
      value: { id: "court", point: origin.position, normal: { x: 0, y: 1, z: 0 }, velocity: origin.position },
    },
    {
      type: "flightBounce", name: "surface", generation: 0,
      value: { restitution: 0.8, friction: 0.2, gyration: 2 / 3 },
    },
  ]));
  if (incoming?.type !== "flightLaunch" || outgoing?.type !== "flightContinuation")
    throw new Error("The court drill requires both legs of the bounce.");
  const before: IAutoMovieMotionFlightReader = admitted(incoming.value);
  const after: IAutoMovieMotionFlightContinuation = admitted(outgoing.value);
  return {
    duration: after.interval.end,
    read(time: number): IAutoMovieProjectileState {
      return time < after.interval.start ? before.at(time) : after.at(time);
    },
  };
}
