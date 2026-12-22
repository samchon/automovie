import { AutoMovieGeometryGravity } from "@automovie/geometry";
import { createProfileCompiler } from "./profileCompiler";
import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightReader,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import { admitted, origin, profileEntityLocation, type IProfileEntityPlan } from "./profile-entities/plan";

/** Author and bind one ball drop, then follow the rebound until the next floor contact. */
export function profileCompiledBall(): IProfileEntityPlan {
  const definition: IAutoMovieMotionDefinition = {
    type: "program",
    id: "drill",
    location: profileEntityLocation,
    parameters: [
      { type: "flightLaunch", name: "ball" },
      { type: "flightPlane", name: "floor" },
      { type: "flightBounce", name: "surface" },
    ],
    commands: [
      {
        type: "solve",
        id: "drop",
        location: profileEntityLocation,
        law: { type: "flightLaunch", launch: "ball" },
      },
      {
        type: "solve",
        id: "contact",
        location: profileEntityLocation,
        law: { type: "flightImpact", flight: "drop", plane: "floor" },
      },
      {
        type: "solve",
        id: "bounce",
        location: profileEntityLocation,
        law: { type: "flightContinuation", impact: "contact", bounce: "surface" },
      },
    ],
    outputs: ["drop", "bounce"],
  };
  const compiler = createProfileCompiler();
  try {
    const plan: IAutoMovieMotionPlan = admitted(compiler.motion.author.program(definition));
    const [incoming, outgoing]: readonly IAutoMovieMotionOutput[] = admitted(plan.bind([
      {
        type: "flightLaunch", name: "ball",
        value: {
          origin: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: 0, z: 2 },
          gravity: AutoMovieGeometryGravity.down(), radius: 0.12, scope: { start: 0, end: 2 },
        },
      },
      {
        type: "flightPlane", name: "floor",
        value: { id: "court", point: origin.position, normal: { x: 0, y: 1, z: 0 }, velocity: origin.position },
      },
      {
        type: "flightBounce", name: "surface",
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
  } finally {
    compiler.close();
  }
}
