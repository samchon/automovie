import type {
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionLattice,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";
import { prepareSoftBodyStepAt } from "../soft-body-solver/prepareSoftBodyStepAt";

/** Read a retained integration history without visiting the original boundary. */
export function bindSoftReplay(
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice,
  history: Soft.IHistory,
): Soft.IReplay {
  const { frames, forces, rims } = history;
  const stepAt: (seconds: number) => number = prepareSoftBodyStepAt(domain);
  function at(seconds: number): number {
    const step: number = stepAt(seconds);
    if (!(seconds >= 0 &&
      step < frames.length))
      throw new RangeError("Outside the recorded soft body.");
    return step;
  }
  return {
    history,
    positions: (seconds) => Array.from(frames[at(seconds)]!),
    rim(name, seconds) {
      const positions: Float64Array = frames[at(seconds)]!;
      return rims.get(name)?.map((i) => ({
        x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]!,
      })) ?? null;
    },
    load(performer, side, seconds) {
      const value: Vector | undefined = forces[at(seconds)]!.get(side + "Hand/" + performer);
      return value ? { ...value } : { x: 0, y: 0, z: 0 };
    },
  };
}
