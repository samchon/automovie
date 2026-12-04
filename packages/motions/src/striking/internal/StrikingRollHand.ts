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

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { StrikingHeld } from "./StrikingHeld";
import { StrikingRoll } from "./StrikingRoll";
import { prepareStrikingHandStrain } from "../../internal/striking-blade/prepareStrikingHandStrain";

/*
 * Prepare the unchanged tool and world-axis geometry of a roll search. Every
 * placement still ranks the original grid against its actual posture, then
 * physically fits/refines the same preferred candidates.
 * Parameter context: The unchanged canonical body used by every search.
 * Parameter tool: The unchanged held tool and hand side.
 * Parameter back: Metres behind the working point of the point being placed.
 * Parameter axis: The unchanged world line, normalized by the original rule.
 * Parameter cone: The unchanged allowed lean, degrees.
 * Returns: A reader of the chosen hand at a changing world point and posture.
 */
export function StrikingRollHand(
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
  const aside: IAutoMovieVector3 = StrikingRollHand.aside(along);
  const runOf: ReturnType<typeof StrikingRollHand.prepareRun> =
    StrikingRollHand.prepareRun(along, aside);
  const shoulder: ReturnType<typeof StrikingRoll.prepareShoulder> =
    StrikingRoll.prepareShoulder(context, tool.side);
  function rigid(
    values: readonly number[],
  ): ReturnType<typeof StrikingHeld.prepareHand> {
    const [tilt, around, turn] = values as readonly [number, number, number];
    const run: IAutoMovieVector3 = runOf(tilt, around);
    return StrikingHeld.prepareHand(
      tool,
      back,
      run,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(run)(turn),
        AutoMovieEngineVector3.cross(run, aside),
      ),
    );
  }
  const grid: number[][] = StrikingRollHand.grid(cone);
  const fixed: ReturnType<typeof StrikingHeld.prepareHand>[] = grid.map(rigid);
  // The lean's share of each grid triple's rank.
  const leans: number[] = grid.map(
    (values: number[]): number => (0.1 * values[0]! * Math.PI) / 180,
  );
  const freedoms: IAutoMovieMotionHumanStrikingRoll.IChoice["freedoms"] = [
    { kind: "bounded", step: cone > 0 ? 5 : 0, least: 0, greatest: cone },
    { kind: "wrapped", step: 22.5, period: 360 },
    { kind: "wrapped", step: 15, period: 360 },
  ];
  const choose: ReturnType<typeof StrikingRoll.prepareChosen> =
    StrikingRoll.prepareChosen(context, tool, back);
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
        if (error instanceof AutoMovieMotionHumanRefusal) return Infinity;
        throw error;
      }
    }
    const candidates: IStrikingRollHandCandidatesResult[] = grid.map(
      (values: number[], index: number): IStrikingRollHandCandidatesResult => ({
        values,
        rank: rank(fixed[index]!(at)) + leans[index]!,
      }),
    );
    candidates.sort(
      (a: IStrikingRollHandB, b: IStrikingRollHandB): number => a.rank - b.rank,
    );
    return choose({
      frame,
      tried: candidates
        .slice(0, StrikingRoll.TRIED)
        .map(
          (candidate: IStrikingRollHandCandidate): number[] => candidate.values,
        ),
      freedoms,
      posture,
    });
  };
}

/*
 * The hand frames a roll searches.
 */
export namespace StrikingRollHand {
  /*
   * A unit perpendicular to an axis: across it from the vertical, or from +Z
   * when the axis is near vertical.
   * Parameter along: The unit axis.
   * Returns: The unit perpendicular.
   */
  export function aside(along: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        along,
        Math.abs(along.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 },
      ),
    );
  }

  /*
   * The tool's run tilted off its axis: tilted about the perpendicular, then
   * turned about the axis.
   * Parameter along: The unit axis.
   * Parameter aside: The unit perpendicular.
   * Returns: A reader of the unit run at a tilt and a turn about the axis,
   * degrees.
   */
  export function prepareRun(
    along: IAutoMovieVector3,
    aside: IAutoMovieVector3,
  ): (tilt: number, around: number) => IAutoMovieVector3 {
    const turnAbout: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > = AutoMovieEngineQuaternion.prepareAxisAngle(along);
    const tiltAbout: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > = AutoMovieEngineQuaternion.prepareAxisAngle(aside);
    return (tilt: number, around: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        turnAbout(around),
        AutoMovieEngineQuaternion.rotateVector(tiltAbout(tilt), along),
      );
  }

  /*
   * The search grid of tilt, turn about the axis and roll about the run,
   * degrees: the untilted run rolled every 30 degrees, and each tilt every 10
   * degrees within the cone turned every 45 degrees and rolled every 30.
   * Parameter cone: The greatest tilt, degrees.
   * Returns: The [tilt, around, turn] triples.
   */
  export function grid(cone: number): number[][] {
    const grid: number[][] = [];
    for (let tilt: number = 0; tilt <= cone + 1e-9; tilt += 10)
      for (let around: number = 0; around < 360; around += 45) {
        for (let turn: number = 0; turn < 360; turn += 30)
          grid.push([tilt, around, turn]);
        if (tilt === 0) break;
      }
    return grid;
  }
}

/*
 * The record of `IStrikingRollHandCandidate`'s site.
 */
type IStrikingRollHandCandidate = { values: number[] };

/*
 * The record of `IStrikingRollHandB`'s site.
 */
type IStrikingRollHandB = { rank: number };

/*
 * The record of `IStrikingRollHandCandidatesResult`'s site.
 */
type IStrikingRollHandCandidatesResult = { values: number[]; rank: number };
