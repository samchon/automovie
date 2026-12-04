import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { HumanRideHands, IHumanRideHandsMaterialGrip } from "../riding/HumanRideHands";
import type { IHumanMountedAidsGiven } from "./IHumanMountedAidsGiven";
import { HUMAN_MOUNTED_AIDS_TAKE_UP } from "./HUMAN_MOUNTED_AIDS_TAKE_UP";
import { HUMAN_MOUNTED_AIDS_SHAKE } from "./HUMAN_MOUNTED_AIDS_SHAKE";
import { HUMAN_MOUNTED_AIDS_FLICK } from "./HUMAN_MOUNTED_AIDS_FLICK";
import { HUMAN_MOUNTED_AIDS_ACROSS } from "./HUMAN_MOUNTED_AIDS_ACROSS";
import { prepareHumanMountedAidsWeight } from "./prepareHumanMountedAidsWeight";
import { HUMAN_MOUNTED_AIDS_WAVES } from "./HUMAN_MOUNTED_AIDS_WAVES";

/*
 * A held rein moved by the hand aids of its side at a second: drawn back
 * along the rein, carried out from the neck or across it.
 * Parameter aids: The aids given.
 * Parameter side: The hand.
 * Parameter forearm: The forearm's length, metres.
 * Returns: A reader of local seconds and the rein where the carrier has it,
 * giving the moved grip.
 */
export function prepareHumanMountedAidsRein(
  aids: readonly IHumanMountedAidsGiven[],
  side: AutoMovieHumanSide,
  forearm: number,
): (
  t: number,
  grip: IHumanRideHandsMaterialGrip,
) => IHumanRideHandsMaterialGrip {
  const takeUp: number = -HUMAN_MOUNTED_AIDS_TAKE_UP * forearm;
  const shake: number = HUMAN_MOUNTED_AIDS_SHAKE * forearm;
  const flick: number = HUMAN_MOUNTED_AIDS_FLICK * forearm;
  const across: number = HUMAN_MOUNTED_AIDS_ACROSS * forearm;
  const steps: IHumanMountedAidsReinStep[] = [];
  for (const aid of aids) {
    if (aid.side !== undefined && aid.side !== side) continue;
    const weight: (t: number) => number = prepareHumanMountedAidsWeight(aid);
    if (aid.kind === "takeUp")
      steps.push({
        weight,
        move: (point, grip, _t, w) =>
          grip.axis === undefined
            ? point
            : AutoMovieEngineVector3.add(
                point,
                AutoMovieEngineVector3.scale(grip.axis, takeUp * w),
              ),
      });
    else if (aid.kind === "shake") {
      const duration: number = Math.max(1e-6, aid.time - aid.onset);
      steps.push({
        weight,
        move: (point, _grip, t, w) =>
          AutoMovieEngineVector3.add(point, {
            x: 0,
            y:
              shake *
              w *
              Math.sin(2 * Math.PI * HUMAN_MOUNTED_AIDS_WAVES * Math.min(1, (t - aid.onset) / duration)),
            z: 0,
          }),
      });
    } else if (aid.kind === "whipTouch")
      steps.push({
        weight,
        move: (point, grip, _t, w) =>
          grip.axis === undefined
            ? point
            : AutoMovieEngineVector3.add(
                point,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.add(grip.axis, { x: 0, y: 1, z: 0 })),
                  flick * w,
                ),
              ),
      });
    else if (aid.kind === "openRein" || aid.kind === "neckRein") {
      const sign: number =
        (side === "left" ? 1 : -1) * (aid.kind === "openRein" ? 1 : -1);
      steps.push({
        weight,
        move: (point, grip, _t, w) =>
          grip.axis === undefined
            ? point
            : AutoMovieEngineVector3.add(
                point,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.normalize(
                    AutoMovieEngineVector3.cross(
                      { x: 0, y: 1, z: 0 },
                      grip.axis,
                    ),
                  ),
                  sign * across * w,
                ),
              ),
      });
    }
  }
  return (
    t: number,
    grip: IHumanRideHandsMaterialGrip,
  ): IHumanRideHandsMaterialGrip => {
    let point: IAutoMovieVector3 = grip.point;
    for (const { weight, move } of steps) {
      const w: number = weight(t);
      if (w === 0) continue;
      point = move(point, grip, t, w);
    }
    return point === grip.point ? grip : { ...grip, point };
  };
}

/*
 * A rein aid's weight and the point it moves.
 */
interface IHumanMountedAidsReinStep {
  weight: (t: number) => number;
  move: (
    point: IAutoMovieVector3,
    grip: IHumanRideHandsMaterialGrip,
    t: number,
    w: number,
  ) => IAutoMovieVector3;
}
