import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "../../internal/simulation-playback/IHumanSimulationMember";

/*
 * The world box a simulated window's bodies can reach: every segment origin
 * their sampled poses cover, from the floor up, widened on every side but the
 * floor by a stature, the most a fallen body lies from where it stood, and by
 * the farthest its centre can coast over the window. That coasting speed is the
 * change the impulses give the lightest body, `sum |J| / m`, plus the fastest
 * its root moves in the samples; friction and the floor only slow it.
 * Parameter members: The simulated performers.
 * Parameter impulses: The window's impulses.
 * Parameter rate: Steps per second.
 * Parameter floor: The floor's height, metres.
 * Returns: The box, metres.
 */
export function reachHumanSimulation(
  members: readonly IHumanSimulationMember[],
  impulses: IAutoMoviePhysicalSimulationInput.IInput["impulses"],
  rate: number,
  floor: number,
): reachHumanSimulation.IBox {
  const stature: number = Math.max(
    ...members.map(
      ({ body }: IHumanSimulationMember): number => body.measure.stature,
    ),
  );
  const mass: number = Math.min(
    ...members.map(
      ({ body }: IHumanSimulationMember): number => body.profile.mass,
    ),
  );
  const struck: number = impulses.reduce(
    (
      sum: number,
      impulse: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number],
    ): number => sum + AutoMovieEngineVector3.length(impulse.impulse),
    0,
  );
  let speed: number = 0;
  let steps: number = 0;
  const { minimum, maximum }: reachHumanSimulation.IBox = {
    minimum: { x: Infinity, y: floor, z: Infinity },
    maximum: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (const { body, profile, targets } of members) {
    const root: string = body.skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.parent === null,
    )!.bone;
    steps = Math.max(steps, targets.length - 1);
    let last: IAutoMovieVector3 | undefined;
    for (const segments of targets) {
      for (const { bone } of profile.segments) {
        const { position }: IAutoMovieRigidTransform = segments[bone]!;
        minimum.x = Math.min(minimum.x, position.x);
        minimum.y = Math.min(minimum.y, position.y);
        minimum.z = Math.min(minimum.z, position.z);
        maximum.x = Math.max(maximum.x, position.x);
        maximum.y = Math.max(maximum.y, position.y);
        maximum.z = Math.max(maximum.z, position.z);
      }
      const { position }: IAutoMovieRigidTransform = segments[root]!;
      if (last !== undefined)
        speed = Math.max(
          speed,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(position, last),
          ) * rate,
        );
      last = position;
    }
  }
  const margin: number = stature + (struck / mass + speed) * (steps / rate);
  return {
    minimum: {
      x: minimum.x - margin,
      y: minimum.y,
      z: minimum.z - margin,
    },
    maximum: {
      x: maximum.x + margin,
      y: maximum.y + margin,
      z: maximum.z + margin,
    },
  };
}

/*
 * Companion types of reachHumanSimulation.
 */
export namespace reachHumanSimulation {
  /*
   * A world-axis box, metres.
   */
  export interface IBox {
    /*
     * Least corner.
     */
    minimum: IAutoMovieVector3;

    /*
     * Greatest corner.
     */
    maximum: IAutoMovieVector3;
  }
}
