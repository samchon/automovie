import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanLanceCouchCarriage } from "./HumanLanceCouchCarriage";
import { HumanLanceCouchClear } from "./HumanLanceCouchClear";
import { HumanLanceCouchHangingData } from "./HumanLanceCouchHangingData";
import { HumanLanceCouchPick } from "./HumanLanceCouchPick";
import { prepareHumanLanceCouchCarriage } from "./prepareHumanLanceCouchCarriage";
import { prepareHumanLanceCouchClear } from "./prepareHumanLanceCouchClear";

/*
 * The carry from the arm's own line: the upper arm out and down from the
 * shoulder (`UPPER`), the forearm at the grasp's angle to the shaft, clear of
 * the horse, turned about the shaft to the place whose hand turns least from
 * the hand the rider enters with, so the forearm twists no further than it
 * must; the grip at the forearm's end.
 * Parameter arm: The rider's lance arm.
 * Parameter shoulder: The right shoulder, seat-frame metres.
 * Parameter tool: The held lance in the hand's frame.
 * Parameter along: The direction the shaft runs, seat frame.
 * Parameter entered: The entry hand's rotation, seat frame.
 * Parameter horse: The horse's body, which the carriage keeps clear of.
 * Parameter reaches: Whether the arm's own fit holds a carriage.
 * Returns: The hand's frame and the elbow.
 * On `target` when no forearm about the shaft lays the
 * carry.
 */
export function HumanLanceCouchHanging(
  arm: HumanLanceCouchCarriage.IArm,
  shoulder: IAutoMovieVector3,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  along: IAutoMovieVector3,
  entered: IAutoMovieQuaternion,
  horse: HumanLanceCouchClear.IHorseBody,
  reaches: (laid: HumanLanceCouchCarriage.ICarriage) => number,
): HumanLanceCouchCarriage.ICarriage {
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(along);
  const alpha: number = Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        AutoMovieEngineVector3.dot(
          arm.line,
          AutoMovieEngineVector3.normalize(tool.axis),
        ),
      ),
    ),
  );
  const seed: IAutoMovieVector3 =
    Math.abs(d.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const p: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      seed,
      AutoMovieEngineVector3.scale(d, AutoMovieEngineVector3.dot(seed, d)),
    ),
  );
  const q: IAutoMovieVector3 = AutoMovieEngineVector3.cross(d, p);
  const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    shoulder,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(HumanLanceCouchHangingData.UPPER),
      arm.upperArm,
    ),
  );
  const carriage: ReturnType<typeof prepareHumanLanceCouchCarriage> =
    prepareHumanLanceCouchCarriage(arm, shoulder, tool);
  const clear: ReturnType<typeof prepareHumanLanceCouchClear> =
    prepareHumanLanceCouchClear(horse);
  const options: HumanLanceCouchPick.IOption[] = [];
  let laidCount: number = 0;
  for (
    let around: number = 0;
    around < 360;
    around += HumanLanceCouchHanging.AROUND
  ) {
    const phi: number = (around * Math.PI) / 180;
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(p, Math.cos(phi)),
      AutoMovieEngineVector3.scale(q, Math.sin(phi)),
    );
    const f: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(d, Math.cos(alpha)),
      AutoMovieEngineVector3.scale(u, Math.sin(alpha)),
    );
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      elbow,
      AutoMovieEngineVector3.scale(f, arm.fore),
    );
    try {
      const laid: HumanLanceCouchCarriage.ICarriage = carriage(grip, d);
      ++laidCount;
      if (!clear(laid)) continue;
      options.push({
        laid,
        turn: AutoMovieEngineQuaternion.angle(laid.hand.rotation, entered),
      });
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    }
  }
  const picked: HumanLanceCouchPick.IPick = HumanLanceCouchPick(
    options,
    reaches,
  );
  if (picked.laid === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: (alpha * 180) / Math.PI,
      feasible: null,
      reason: `no forearm at the grasp's ${((alpha * 180) / Math.PI).toFixed(0)} degrees to the lance lays its carry from the upper arm out and down: ${laidCount} of ${360 / HumanLanceCouchHanging.AROUND} turns about the shaft lay an arm, ${options.length} of them clear the horse, and the arm's own fit holds none of the ${Math.min(HumanLanceCouchPick.TRIES, options.length)} turning least, the nearest leaving the lance ${(picked.miss * 1000).toFixed(0)} mm off`,
      fix: "take the lance by a grasp nearer its own line",
    });
  return picked.laid;
}

/*
 * The bound `HumanLanceCouchHanging` and the strike's search share.
 */
export namespace HumanLanceCouchHanging {
  /*
   * The directions a strike's grip is sought from the target in: around the
   * target's vertical, in degrees.
   */
  export const AROUND: number = 15;
}
