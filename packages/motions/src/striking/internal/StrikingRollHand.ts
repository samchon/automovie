import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieEntry,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { StrikingHeld } from "./StrikingHeld";
import { StrikingRoll } from "./StrikingRoll";
import { StrikingStrain } from "./StrikingStrain";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";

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
  const strain: ReturnType<typeof StrikingStrain> = StrikingStrain(
    context.body,
    tool.side,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const aside: IAutoMovieVector3 = StrikingRollHand.aside(along);
  const shoulderBones: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([`${tool.side}UpperArm`]);
  function shoulder(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return resolveHumanTrunk(context.body, posture, undefined, undefined, shoulderBones).get(`${tool.side}UpperArm`)!.worldPosition;
  }
  function rigid(
    values: readonly number[],
  ): ReturnType<typeof StrikingHeld.prepareHand> {
    const [tilt, around, turn] = values as readonly [number, number, number];
    const run: IAutoMovieVector3 = StrikingRollHand.run(
      along,
      aside,
      tilt,
      around,
    );
    return StrikingHeld.prepareHand(
      tool,
      back,
      run,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(run, turn),
        AutoMovieEngineVector3.cross(run, aside),
      ),
    );
  }
  const fixed: IAutoMovieEntry<string, ReturnType<typeof StrikingHeld.prepareHand>>[] = [];
  const grid: number[][] = StrikingRollHand.grid(cone);
  for (const values of grid) {
const next: IAutoMovieEntry<string, ReturnType<typeof StrikingHeld.prepareHand>> = { key: key(values), value: rigid(values) };
const at: number = fixed.findIndex((entry: IAutoMovieEntry<string, ReturnType<typeof StrikingHeld.prepareHand>>): boolean => entry.key === next.key);
if (at < 0) fixed.push(next);
else fixed[at] = next;
}
  return (
    at: IAutoMovieVector3,
    posture: IAutoMovieMotionHumanStrikingRoll.IChoice["posture"],
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const from: IAutoMovieVector3 | undefined =
      typeof posture === "function" ? undefined : shoulder(posture);
    function frame(
      values: readonly number[],
    ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
      return (fixed.find((entry: IAutoMovieEntry<string, ReturnType<typeof StrikingHeld.prepareHand>>): boolean => entry.key === key(values))?.value ?? rigid(values))(at);
    }
    function rank(values: readonly number[]): number {
      const posed: IAutoMovieMotionHumanStrikingHeld.IHandFrame = frame(values);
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
      (values: number[]): IStrikingRollHandCandidatesResult => ({
        values: [...values],
        rank: rank(values) + (0.1 * values[0]! * Math.PI) / 180,
      }),
    );
    candidates.sort(
      (a: IStrikingRollHandB, b: IStrikingRollHandB): number => a.rank - b.rank,
    );
    return StrikingRoll.chosen(context, tool, {
      frame,
      tried: candidates
        .slice(0, StrikingRoll.TRIED)
        .map(
          (candidate: IStrikingRollHandCandidate): number[] => candidate.values,
        ),
      freedoms: [
        { kind: "bounded", step: cone > 0 ? 5 : 0, least: 0, greatest: cone },
        { kind: "wrapped", step: 22.5, period: 360 },
        { kind: "wrapped", step: 15, period: 360 },
      ],
      back,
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
   * Parameter tilt: The tilt, degrees.
   * Parameter around: The turn about the axis, degrees.
   * Returns: The unit run.
   */
  export function run(
    along: IAutoMovieVector3,
    aside: IAutoMovieVector3,
    tilt: number,
    around: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle(along, around),
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(aside, tilt),
        along,
      ),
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
 * Exact finite angle identity; do not conflate negative and positive zero.
 */
function key(values: readonly number[]): string {
  return values
    .map((value: number): string =>
      Object.is(value, -0) ? "-0" : String(value),
    )
    .join("/");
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
