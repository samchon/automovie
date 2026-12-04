import { HUMAN_KISS_ROLL } from "../kiss/HUMAN_KISS_ROLL";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanJoints,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { prepareKissPose } from "../kiss/prepareKissPose";
import type { IHeadRestAim } from "./IHeadRestAim";
import type { IHeadRestAimAngles } from "./IHeadRestAimAngles";
import { HEAD_REST_AIM_SEATED } from "./HEAD_REST_AIM_SEATED";
import type { IHeadRestAimSolution } from "./IHeadRestAimSolution";
import { HEAD_REST_AIM_TILT } from "./HEAD_REST_AIM_TILT";
import { HEAD_REST_AIM_DAMPING } from "./HEAD_REST_AIM_DAMPING";

/**
 * Prepare the aim of one head region.
 * Parameter body: The body.
 * Parameter entry: The entry posture.
 * Parameter stance: Both feet as they stand.
 * Parameter seated: Whether a seat bears the body.
 * Parameter own: The head's region aimed.
 * Returns: The posture model, the solve and the follower.
 *
 * How a resting head is aimed at a point: the kiss's lean from the hips and
 * neck flexion (`kissPose`) with a side bend shared over the neck and the head,
 * scored by the distance of the head's own region to the point. `solve` finds
 * the angles once by a coordinate search (the forward and the side lean on a
 * coarse grid, then the forward lean and the neck on a grid and the side lean
 * and the side bend on lines, the round repeated); `follow` then keeps the
 * region on a moving point at each second with one damped least-squares step on
 * the region's Jacobian at the solution (Wampler 1986; Buss 2004, "Introduction
 * to inverse kinematics with Jacobian transpose, pseudoinverse and damped least
 * squares methods"), the correction a held contact needs as the partner
 * breathes or turns.
 */
export function prepareHeadRestAim(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanRise.Stance,
  seated: boolean,
  own: AutoMovieHumanoidRegion,
): IHeadRestAim {
  const leaned: ReturnType<typeof prepareKissPose> = prepareKissPose(
    body,
    entry,
    stance,
    0,
    seated,
  );
  const tilted = prepareHumanHeadShare(1);
  const site = prepareHumanTrunkRegion({ body, region: own });
  function posed(s: IHeadRestAimAngles): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = leaned(s);
    const bend: IAutoMovieMotionHumanJoints.Angles = tilted(s.tilt);
    function add(bone: PosedAddBone): readonly [number, number, number] {
      const held: readonly [number, number, number] = posture.joints[
        bone
      ] ?? [0, 0, 0];
      return [held[0], held[1] + bend[bone]![1], held[2]];
    }
    return {
      ...posture,
      joints: { ...posture.joints, neck: add("neck"), head: add("head") },
    };
  }
  function region(s: IHeadRestAimAngles): IAutoMovieVector3 {
    return site(posed(s)).point;
  }
  const side: number = seated ? HEAD_REST_AIM_SEATED : HUMAN_KISS_ROLL;
  const clamp: ReturnType<typeof prepareHeadRestAimClamp> = prepareHeadRestAimClamp(side);
  const search: ReturnType<typeof prepareHeadRestAimSearch> = prepareHeadRestAimSearch(
    region,
    side,
    clamp,
  );
  return {
    posed,
    solve: search,
    follow: ({ miss: _miss, ...solved }: IHeadRestAimSolution): ((
      to: IAutoMovieVector3,
    ) => IHeadRestAimAngles) => {
      const base: IAutoMovieVector3 = region(solved);
      const columns: IAutoMovieVector3[] = [0, 1, 2, 3].map(
        (k: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(region(nudgeHeadRestAim(solved, k, 1)), base),
      );
      const step: ReturnType<typeof prepareHeadRestAimStep> = prepareHeadRestAimStep(
        columns,
        solved,
      );
      return (to: IAutoMovieVector3): IHeadRestAimAngles =>
        clamp(step(AutoMovieEngineVector3.subtract(to, base)));
    },
  };
}

/*
 * Prepare the coordinate search: the sagittal grid, the side lean, the side
 * bend, then the grid and the bend again.
 * Parameter region: The head region's point of an aim.
 * Parameter side: The most the trunk leans to a side, degrees.
 * Parameter clamp: The angles held within their ranges.
 * Returns: The reader of the angles that bring the region nearest a point,
 * with the miss.
 */
function prepareHeadRestAimSearch(
  region: (s: IHeadRestAimAngles) => IAutoMovieVector3,
  side: number,
  clamp: (s: IHeadRestAimAngles) => IHeadRestAimAngles,
): (at: IAutoMovieVector3) => IHeadRestAimSolution {
  // The grids the search walks, which no point changes.
  const pitches: readonly number[] = readHeadRestAimSpan(-10, 45, 5);
  const flexions: readonly number[] = readHeadRestAimSpan(-30, 45, 5);
  const tilts: readonly number[] = readHeadRestAimSpan(-HEAD_REST_AIM_TILT, HEAD_REST_AIM_TILT, 2);
  const rolls: readonly number[] = readHeadRestAimSpan(-side, side, 1);
  const coarseRolls: readonly number[] = readHeadRestAimSpan(-side, side, 5);
  const neutral: IHeadRestAimSolution = {
    pitch: 0,
    roll: 0,
    flexion: 0,
    raise: 0,
    tilt: 0,
    miss: Infinity,
  };
  return (at: IAutoMovieVector3): IHeadRestAimSolution => {
    // Every candidate is held within the ranges before it is scored.
    function scored(s: IHeadRestAimSolution): IHeadRestAimSolution {
      const held: IHeadRestAimAngles = clamp(s);
      return {
        ...held,
        miss: AutoMovieEngineVector3.distance(region(held), at),
      };
    }
    function least(candidates: readonly IHeadRestAimSolution[]): IHeadRestAimSolution {
      return candidates
        .map(scored)
        .reduce((a: IHeadRestAimSolution, b: IHeadRestAimSolution): IHeadRestAimSolution =>
          b.miss < a.miss ? b : a,
        );
    }
    function sagittal(s: IHeadRestAimSolution): IHeadRestAimSolution {
      const coarse: IHeadRestAimSolution = least([
        s,
        ...pitches.flatMap((pitch: number): IHeadRestAimSolution[] =>
          flexions.map(
            (flexion: number): IHeadRestAimSolution => ({ ...s, pitch, flexion }),
          ),
        ),
      ]);
      return least([
        coarse,
        ...readHeadRestAimSpan(coarse.pitch - 4, coarse.pitch + 4, 1).flatMap(
          (pitch: number): IHeadRestAimSolution[] =>
            readHeadRestAimSpan(coarse.flexion - 4, coarse.flexion + 4, 1).map(
              (flexion: number): IHeadRestAimSolution => ({ ...coarse, pitch, flexion }),
            ),
        ),
      ]);
    }
    function lateral(s: IHeadRestAimSolution): IHeadRestAimSolution {
      return least([
        s,
        ...tilts.map((tilt: number): IHeadRestAimSolution => ({ ...s, tilt })),
      ]);
    }
    function leaning(s: IHeadRestAimSolution): IHeadRestAimSolution {
      return least([
        s,
        ...rolls.map((roll: number): IHeadRestAimSolution => ({ ...s, roll })),
      ]);
    }
    // The forward and the side lean together on a coarse grid first, so the
    // search does not settle on a forward lean that a side lean would beat.
    let best: IHeadRestAimSolution = least(
      pitches.flatMap((pitch: number): IHeadRestAimSolution[] =>
        coarseRolls.map(
          (roll: number): IHeadRestAimSolution => ({ ...neutral, pitch, roll }),
        ),
      ),
    );
    best = lateral(leaning(sagittal(lateral(best))));
    best = lateral(leaning(sagittal(best)));
    return lateral(leaning(sagittal(best)));
  };
}

/*
 * The values from a start to an end by a step.
 */
function readHeadRestAimSpan(start: number, end: number, step: number): number[] {
  const out: number[] = [];
  for (let v: number = start; v <= end + 1e-9; v += step) out.push(v);
  return out;
}

/*
 * One angle moved by a number of degrees.
 */
function nudgeHeadRestAim(s: IHeadRestAimAngles, k: number, degrees: number): IHeadRestAimAngles {
  const a: Angles = readHeadRestAimAngles(s);
  const v: number[] = a.map(
    (x: number, i: number): number => x + (i === k ? degrees : 0),
  );
  return withHeadRestAimAngles(s, [v[0]!, v[1]!, v[2]!, v[3]!]);
}

/*
 * Prepare the damped least-squares step `J^T (J J^T + λ² I)^-1 e` on the
 * degree columns.
 * Parameter columns: The region's change per degree of each angle.
 * Parameter solved: The fixed aim after admission.
 * Returns: The angles moved by the step for a new error to close.
 */
function prepareHeadRestAimStep(
  columns: readonly IAutoMovieVector3[],
  solved: IHeadRestAimAngles,
): (error: IAutoMovieVector3) => IHeadRestAimAngles {
  function row(v: IAutoMovieVector3): Triple {
    return [v.x, v.y, v.z];
  }
  const J: readonly Triple[] = columns.map(row);
  const damping: number = HEAD_REST_AIM_DAMPING * HEAD_REST_AIM_DAMPING;
  function matrixRow(i: 0 | 1 | 2): Triple {
    function entry(j: 0 | 1 | 2): number {
      return (
        J.reduce((sum: number, c: Triple): number => sum + c[i] * c[j], 0) +
        (i === j ? damping : 0)
      );
    }
    return [entry(0), entry(1), entry(2)];
  }
  const solve: ReturnType<typeof prepareHeadRestAimSolve3> = prepareHeadRestAimSolve3([
    matrixRow(0),
    matrixRow(1),
    matrixRow(2),
  ]);
  const a: Angles = readHeadRestAimAngles(solved);
  return (error: IAutoMovieVector3): IHeadRestAimAngles => {
    const y: Triple = solve(row(error));
    const v: number[] = a.map(
      (x: number, k: number): number =>
        x + J[k]![0] * y[0] + J[k]![1] * y[1] + J[k]![2] * y[2],
    );
    return withHeadRestAimAngles(solved, [v[0]!, v[1]!, v[2]!, v[3]!]);
  };
}

/*
 * Prepare the determinant and fixed minors of a positive definite 3 by 3
 * system for Cramer's rule.
 * Parameter rows: The system's rows.
 * Returns: The reader of the solution by the right-hand side.
 */
function prepareHeadRestAimSolve3(
  rows: readonly [Triple, Triple, Triple],
): (b: Triple) => Triple {
  const [[a, b, c], [d, e, f], [g, h, i]] = rows;
  const firstMinor: number = e * i - f * h;
  const secondMinor: number = d * i - f * g;
  const thirdMinor: number = d * h - e * g;
  const determinant: number = a * firstMinor - b * secondMinor + c * thirdMinor;
  return ([x, y, z]): Triple => {
    const withThird: number = y * i - f * z;
    const withFirst: number = d * z - y * g;
    return [
      (x * firstMinor - b * withThird + c * (y * h - e * z)) / determinant,
      (a * withThird - x * secondMinor + c * withFirst) / determinant,
      (a * (e * z - y * h) - b * withFirst + x * thirdMinor) / determinant,
    ];
  };
}

/*
 * The aim's four angles.
 */
function readHeadRestAimAngles(s: IHeadRestAimAngles): Angles {
  return [s.pitch, s.roll, s.flexion, s.tilt];
}

/*
 * An aim with four angles replaced.
 */
function withHeadRestAimAngles(s: IHeadRestAimAngles, a: Angles): IHeadRestAimAngles {
  return { ...s, pitch: a[0], roll: a[1], flexion: a[2], tilt: a[3] };
}

/*
 * Prepare the angles held within the lean's, the neck's and the side bend's
 * ranges.
 * Parameter side: The most the trunk leans to a side, degrees.
 * Returns: The reader of the held angles.
 */
function prepareHeadRestAimClamp(side: number): (s: IHeadRestAimAngles) => IHeadRestAimAngles {
  return (s: IHeadRestAimAngles): IHeadRestAimAngles => ({
    ...s,
    pitch: isHeadRestAimWithin(s.pitch, -10, 45),
    roll: isHeadRestAimWithin(s.roll, -side, side),
    flexion: isHeadRestAimWithin(s.flexion, -30, 45),
    tilt: isHeadRestAimWithin(s.tilt, -HEAD_REST_AIM_TILT, HEAD_REST_AIM_TILT),
  });
}

function isHeadRestAimWithin(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/*
 * The four angles a resting head is aimed by, in order: forward lean, side
 * lean, neck flexion, side bend.
 */
type Angles = readonly [number, number, number, number];

/*
 * A three-vector as components, or a row of the 3 by 3 system.
 */
type Triple = readonly [number, number, number];

/*
 * The alternatives of `PosedAddBone`'s site.
 */
type PosedAddBone = "neck" | "head";
