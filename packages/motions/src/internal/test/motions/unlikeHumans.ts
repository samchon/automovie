import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { F_SMALL } from "../people/F_SMALL";
import { M_AVERAGE } from "../people/M_AVERAGE";
import { analyticHuman } from "./analyticHuman";
import { humanPerformer } from "./humanPerformance";
import { movementRig } from "./movementRig";

/** Two bodies that differ in size and in the ratio of their limbs, for one suite to run on both. */
export namespace unlikeHumans {
  /** One body, spawned under an id at a call site. */
  export type IBody = (id: string, location: IAutoMovieCompilerLocation | undefined) => IAutoMovieHumanInput;

  /** The height of the ankle, the hip and the shoulder of the average fixture, metres. */
  const ANKLE: number = 0.09;
  const HIP: number = 0.93;
  const SHOULDER: number = 1.37;

  /** Where the arm begins and where the hand does, metres from the middle. */
  const ACROMION: number = 0.19;
  const WRIST: number = 0.69;

  /** Six percent more leg, taken from the trunk, and eight percent more arm. */
  const LEG: number = 1.06;
  const ARM: number = 1.08;

  /** An average man, and a small woman of another build with longer legs and arms for her height. */
  export const BODIES: readonly (readonly [string, IBody])[] = [
    ["an average man", (id, location) => analyticHuman({ id, location })],
    ["a small long-limbed woman", (id, location) => analyticHuman({
      id,
      location,
      person: F_SMALL,
      observations: longLimbed(),
    })],
  ];

  /** The performer of `humanPerformer`, on a body of this list. */
  export function performer(body: IBody): typeof humanPerformer {
    return (location, id, plays, frame = movementRig.ORIGIN): IAutoMovieMotionPerformance.IPerformer => ({
      ...humanPerformer(location, id, plays, frame),
      source: { type: "spawn", subject: body(id + "-body", location), frame },
    });
  }

  function longLimbed(): readonly IAutoMovieHumanInput.IObservation[] {
    const scale: number =
      F_SMALL.params.body.anatomy.stature! / M_AVERAGE.params.body.anatomy.stature!;
    const stretched = (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const x: number = Math.abs(point.x) / scale;
      const arm: number = Math.max(0, Math.min(WRIST, x) - ACROMION);
      return {
        x: Math.sign(point.x) * (x + arm * (ARM - 1)) * scale,
        y: height(point.y / scale) * scale,
        z: point.z,
      };
    };
    return analyticHuman.observations(scale).map((row) => ({
      ...row,
      center: stretched(row.center),
      ...(row.toward === undefined ? {} : { toward: stretched(row.toward) }),
    }));
  }

  /** The height of a point after the hip rose and the trunk gave the difference. */
  function height(y: number): number {
    const raised: number = (HIP - ANKLE) * (LEG - 1);
    if (y <= ANKLE) return y;
    if (y <= HIP) return ANKLE + (y - ANKLE) * LEG;
    if (y >= SHOULDER) return y;
    return y + raised * (SHOULDER - y) / (SHOULDER - HIP);
  }
}
