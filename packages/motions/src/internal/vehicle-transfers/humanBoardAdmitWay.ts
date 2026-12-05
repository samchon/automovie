import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BOARD_ADMIT_DATA_BOUNDS } from "./HUMAN_BOARD_ADMIT_DATA_BOUNDS";

/*
 * The board admission's checks.
 */
/**
 * Admit a boarding's way: the take-off's speed against the seat at most 1.5
 * m/s, and the way from the take-off to the seated key at most 2.5 m across,
 * 1.5 m up and 3 m down (`BOUNDS`).
 * Parameter slip: The performer's speed against the seat at the take-off, m/s.
 * Parameter from: The take-off posture.
 * Parameter key: The seated key posture.
 * When any of them exceeds its bound.
 */
export function humanBoardAdmitWay(
  slip: number,
  from: Pick<IAutoMovieMotionHumanPosture, "root">,
  key: Pick<IAutoMovieMotionHumanPosture, "root">,
): void {
  const way: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    key.root,
    from.root,
  );
  const checks: readonly [string, number, number][] = [
    ["speed", slip, HUMAN_BOARD_ADMIT_DATA_BOUNDS.speed],
    ["reach", Math.hypot(way.x, way.z), HUMAN_BOARD_ADMIT_DATA_BOUNDS.reach],
    ["rise", way.y, HUMAN_BOARD_ADMIT_DATA_BOUNDS.rise],
    ["drop", -way.y, HUMAN_BOARD_ADMIT_DATA_BOUNDS.drop],
  ];
  for (const [axis, value, most] of checks)
    if (value > most)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: most,
          unit: axis === "speed" ? "m/s" : "m",
        },
        reason: `boarding the seat asks a ${axis} of ${value.toFixed(3)}, beyond ${most}`,
        fix: "run level with the seat and take off from within reach of it",
      });
}
