import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import {
  prepareStrikingHandStrain,
} from "../striking-blade/prepareStrikingHandStrain";
import { STRIKING_ROLL_LIMITS } from "./STRIKING_ROLL_LIMITS";
import type {
  IStrikingRollHandB,
} from "./prepare-striking-roll-hand/IStrikingRollHandB";
import type {
  IStrikingRollHandCandidate,
} from "./prepare-striking-roll-hand/IStrikingRollHandCandidate";
import type {
  IStrikingRollHandCandidatesResult,
} from "./prepare-striking-roll-hand/IStrikingRollHandCandidatesResult";
import { prepareStrikingChosenRoll } from "./prepareStrikingChosenRoll";
import { prepareStrikingHeldHand } from "./prepareStrikingHeldHand";
import { prepareStrikingReachMiss } from "./prepareStrikingReachMiss";
import { prepareStrikingRollHandRun } from "./prepareStrikingRollHandRun";
import { prepareStrikingRollShoulder } from "./prepareStrikingRollShoulder";
import { prepareStrikingWristReach } from "./prepareStrikingWristReach";
import { readStrikingRollHandAside } from "./readStrikingRollHandAside";
import { readStrikingRollHandGrid } from "./readStrikingRollHandGrid";

/**
 * Bind the world axis and cone in degrees, then rank and fit the authored hand
 * frames at each decisive posture.
 */
export function prepareStrikingRollHand(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
  axis: IAutoMovieVector3,
  cone: number,
): (
  at: IAutoMovieVector3,
  posture: IAutoMovieMotionHumanStrikingRoll.IChoice["posture"],
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const strain: ReturnType<typeof prepareStrikingHandStrain> = prepareStrikingHandStrain(
    context.body,
    tool.side,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const aside: IAutoMovieVector3 = readStrikingRollHandAside(along);
  const runOf: ReturnType<typeof prepareStrikingRollHandRun> =
    prepareStrikingRollHandRun(along, aside);
  const shoulder: ReturnType<typeof prepareStrikingRollShoulder> =
    prepareStrikingRollShoulder(context, tool.side);
  function rigid(
    values: readonly number[],
  ): ReturnType<typeof prepareStrikingHeldHand> {
    const [tilt, around, turn] = values as readonly [number, number, number];
    const run: IAutoMovieVector3 = runOf(tilt, around);
    return prepareStrikingHeldHand(
      tool,
      back,
      run,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(run)(turn),
        AutoMovieEngineVector3.cross(run, aside),
      ),
    );
  }
  const grid: number[][] = readStrikingRollHandGrid(cone);
  const fixed: ReturnType<typeof prepareStrikingHeldHand>[] = grid.map(rigid);
  // The lean's share of each grid triple's rank.
  const leans: number[] = grid.map(
    (values: number[]): number => (0.1 * values[0]! * Math.PI) / 180,
  );
  const zeroCount: number = grid.findIndex(
    (values: number[]): boolean => values[0]! > 0,
  );
  const exactCount: number = zeroCount < 0 ? grid.length : zeroCount;
  const zeroFreedoms: IAutoMovieMotionHumanStrikingRoll.IChoice["freedoms"] = [
    { kind: "bounded", step: 0, least: 0, greatest: 0 },
    { kind: "wrapped", step: 0, period: 360 },
    { kind: "wrapped", step: 15, period: 360 },
  ];
  const freedoms: IAutoMovieMotionHumanStrikingRoll.IChoice["freedoms"] = [
    { kind: "bounded", step: cone > 0 ? 5 : 0, least: 0, greatest: cone },
    { kind: "wrapped", step: 22.5, period: 360 },
    { kind: "wrapped", step: 15, period: 360 },
  ];
  const choose: ReturnType<typeof prepareStrikingChosenRoll> =
    prepareStrikingChosenRoll(context, tool, back);
  const wrist: ReturnType<typeof prepareStrikingWristReach> =
    prepareStrikingWristReach(context, tool);
  const miss: ReturnType<typeof prepareStrikingReachMiss> =
    prepareStrikingReachMiss(context, tool, back);
  return (
    at: IAutoMovieVector3,
    posture: IAutoMovieMotionHumanStrikingRoll.IChoice["posture"],
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const from: IAutoMovieVector3 | undefined =
      typeof posture === "function" ? undefined : shoulder(posture);
    function frame(
      values: readonly number[],
    ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
      return rigid(values)(at);
    }
    function rank(
      posed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    ): number {
      try {
        return strain(
          posed,
          from ??
            shoulder(typeof posture === "function" ? posture(posed) : posture),
        );
      } catch (error) {
        if (isHumanMotionAbort(error)) return Infinity;
        throw error;
      }
    }
    // Fast path: rank and test the exact-axis (zero-tilt) rolls first. When an
    // un-tilted blade already fits within straight-arm reach and the held-tool
    // bound, skip scoring hundreds of tilted cone candidates.
    const zeroCandidates: IStrikingRollHandCandidatesResult[] = [];
    for (let index: number = 0; index < exactCount; ++index)
      zeroCandidates.push({
        values: grid[index]!,
        rank: rank(fixed[index]!(at)),
      });
    zeroCandidates.sort(
      (a: IStrikingRollHandB, b: IStrikingRollHandB): number => a.rank - b.rank,
    );
    if (cone > 0) {
      const zeroChosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame = choose({
        frame,
        tried: zeroCandidates
          .slice(0, STRIKING_ROLL_LIMITS.TRIED)
          .map(
            (candidate: IStrikingRollHandCandidate): number[] =>
              candidate.values,
          ),
        freedoms: zeroFreedoms,
        posture,
      });
      try {
        const current =
          typeof posture === "function" ? posture(zeroChosen) : posture;
        const reach = wrist(zeroChosen, current);
        if (
          reach.distance <= reach.limit &&
          miss(zeroChosen, current) <= STRIKING_ROLL_LIMITS.MISS
        )
          return zeroChosen;
      } catch (error) {
        if (!isHumanMotionAbort(error)) throw error;
      }
    } else {
      return choose({
        frame,
        tried: zeroCandidates
          .slice(0, STRIKING_ROLL_LIMITS.TRIED)
          .map(
            (candidate: IStrikingRollHandCandidate): number[] =>
              candidate.values,
          ),
        freedoms: zeroFreedoms,
        posture,
      });
    }
    const candidates: IStrikingRollHandCandidatesResult[] = [...zeroCandidates];
    for (let index: number = exactCount; index < grid.length; ++index)
      candidates.push({
        values: grid[index]!,
        rank: rank(fixed[index]!(at)) + leans[index]!,
      });
    candidates.sort(
      (a: IStrikingRollHandB, b: IStrikingRollHandB): number => a.rank - b.rank,
    );
    return choose({
      frame,
      tried: candidates
        .slice(0, STRIKING_ROLL_LIMITS.TRIED)
        .map(
          (candidate: IStrikingRollHandCandidate): number[] => candidate.values,
        ),
      freedoms,
      posture,
    });
  };
}
