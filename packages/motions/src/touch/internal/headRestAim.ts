import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { kiss } from "./kiss";
import { prepareKissPose } from "./prepareKissPose";

/*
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
export namespace headRestAim {
  /*
   * The most the neck and the head bend to a side together, degrees
   * (provisional: about the cervical lateral flexion of a healthy adult, 40 to
   * 45 degrees).
   */
  export const TILT: number = 40;

  /*
   * The most a seated trunk leans to a side, degrees: the normal thoracolumbar
   * lateral flexion range, 25 degrees (Physiopedia, Range of Motion Normative
   * Values, https://www.physio-pedia.com/Range_of_Motion_Normative_Values),
   * since a seated trunk bends at the spine over the pelvis the seat holds;
   * standing, the planted hips bound it to the kiss's `ROLL`.
   */
  export const SEATED: number = 25;

  /*
   * The damping of the least-squares step, metres per degree (provisional: a
   * tenth of the head's typical 10 mm per degree).
   */
  export const DAMPING: number = 0.001;

  /*
   * One aim: the kiss's lean and neck flexion, and the head's side bend.
   */
  export interface IAngles extends Omit<
    IAutoMovieMotionHumanKiss.ISolved,
    "miss"
  > {
    /*
     * The side bend shared over the neck and the head, degrees.
     */
    tilt: number;
  }

  /* The initial fit and its distance from the contact point, metres. */
  export interface ISolved extends IAngles {
    miss: number;
  }

  /*
   * A prepared aim for one body, entry and region.
   */
  export interface IAim {
    /*
     * The posture an aim writes at its full share.
     */
    posed(s: IAngles): IAutoMovieMotionHumanPosture;

    /*
     * The angles that bring the region nearest a point, with the miss.
     */
    solve(at: IAutoMovieVector3): ISolved;

    /*
     * The angles that move a solved aim's region onto a moving point.
     */
    follow(solved: ISolved): (to: IAutoMovieVector3) => IAngles;
  }

  /*
   * Prepare the aim of one head region.
   * Parameter body: The body.
   * Parameter entry: The entry posture.
   * Parameter stance: Both feet as they stand.
   * Parameter seated: Whether a seat bears the body.
   * Parameter own: The head's region aimed.
   * Returns: The posture model, the solve and the follower.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    stance: IAutoMovieMotionHumanRise.Stance,
    seated: boolean,
    own: AutoMovieHumanoidRegion,
  ): IAim {
    const leaned: ReturnType<typeof prepareKissPose> = prepareKissPose(
      body,
      entry,
      stance,
      0,
      seated,
    );
    const tilted = prepareHumanHeadShare(1);
    const site = prepareHumanTrunkRegion({ body, region: own });
    function posed(s: IAngles): IAutoMovieMotionHumanPosture {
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
    function region(s: IAngles): IAutoMovieVector3 {
      return site(posed(s)).point;
    }
    const side: number = seated ? SEATED : kiss.ROLL;
    const clamp: ReturnType<typeof prepareClamp> = prepareClamp(side);
    const search: ReturnType<typeof prepareSearch> = prepareSearch(
      region,
      side,
      clamp,
    );
    return {
      posed,
      solve: search,
      follow: ({ miss: _miss, ...solved }: ISolved): ((
        to: IAutoMovieVector3,
      ) => IAngles) => {
        const base: IAutoMovieVector3 = region(solved);
        const columns: IAutoMovieVector3[] = [0, 1, 2, 3].map(
          (k: number): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(region(nudged(solved, k, 1)), base),
        );
        const step: ReturnType<typeof prepareStepped> = prepareStepped(
          columns,
          solved,
        );
        return (to: IAutoMovieVector3): IAngles =>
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
  function prepareSearch(
    region: (s: IAngles) => IAutoMovieVector3,
    side: number,
    clamp: (s: IAngles) => IAngles,
  ): (at: IAutoMovieVector3) => ISolved {
    // The grids the search walks, which no point changes.
    const pitches: readonly number[] = span(-10, 45, 5);
    const flexions: readonly number[] = span(-30, 45, 5);
    const tilts: readonly number[] = span(-TILT, TILT, 2);
    const rolls: readonly number[] = span(-side, side, 1);
    const coarseRolls: readonly number[] = span(-side, side, 5);
    const neutral: ISolved = {
      pitch: 0,
      roll: 0,
      flexion: 0,
      raise: 0,
      tilt: 0,
      miss: Infinity,
    };
    return (at: IAutoMovieVector3): ISolved => {
      // Every candidate is held within the ranges before it is scored.
      function scored(s: ISolved): ISolved {
        const held: IAngles = clamp(s);
        return {
          ...held,
          miss: AutoMovieEngineVector3.distance(region(held), at),
        };
      }
      function least(candidates: readonly ISolved[]): ISolved {
        return candidates
          .map(scored)
          .reduce((a: ISolved, b: ISolved): ISolved =>
            b.miss < a.miss ? b : a,
          );
      }
      function sagittal(s: ISolved): ISolved {
        const coarse: ISolved = least([
          s,
          ...pitches.flatMap((pitch: number): ISolved[] =>
            flexions.map(
              (flexion: number): ISolved => ({ ...s, pitch, flexion }),
            ),
          ),
        ]);
        return least([
          coarse,
          ...span(coarse.pitch - 4, coarse.pitch + 4, 1).flatMap(
            (pitch: number): ISolved[] =>
              span(coarse.flexion - 4, coarse.flexion + 4, 1).map(
                (flexion: number): ISolved => ({ ...coarse, pitch, flexion }),
              ),
          ),
        ]);
      }
      function lateral(s: ISolved): ISolved {
        return least([
          s,
          ...tilts.map((tilt: number): ISolved => ({ ...s, tilt })),
        ]);
      }
      function leaning(s: ISolved): ISolved {
        return least([
          s,
          ...rolls.map((roll: number): ISolved => ({ ...s, roll })),
        ]);
      }
      // The forward and the side lean together on a coarse grid first, so the
      // search does not settle on a forward lean that a side lean would beat.
      let best: ISolved = least(
        pitches.flatMap((pitch: number): ISolved[] =>
          coarseRolls.map(
            (roll: number): ISolved => ({ ...neutral, pitch, roll }),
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
  function span(start: number, end: number, step: number): number[] {
    const out: number[] = [];
    for (let v: number = start; v <= end + 1e-9; v += step) out.push(v);
    return out;
  }

  /*
   * One angle moved by a number of degrees.
   */
  function nudged(s: IAngles, k: number, degrees: number): IAngles {
    const a: Angles = angles(s);
    const v: number[] = a.map(
      (x: number, i: number): number => x + (i === k ? degrees : 0),
    );
    return withAngles(s, [v[0]!, v[1]!, v[2]!, v[3]!]);
  }

  /*
   * Prepare the damped least-squares step `J^T (J J^T + λ² I)^-1 e` on the
   * degree columns.
   * Parameter columns: The region's change per degree of each angle.
   * Parameter solved: The fixed aim after admission.
   * Returns: The angles moved by the step for a new error to close.
   */
  function prepareStepped(
    columns: readonly IAutoMovieVector3[],
    solved: IAngles,
  ): (error: IAutoMovieVector3) => IAngles {
    function row(v: IAutoMovieVector3): Triple {
      return [v.x, v.y, v.z];
    }
    const J: readonly Triple[] = columns.map(row);
    const damping: number = DAMPING * DAMPING;
    function matrixRow(i: 0 | 1 | 2): Triple {
      function entry(j: 0 | 1 | 2): number {
        return (
          J.reduce((sum: number, c: Triple): number => sum + c[i] * c[j], 0) +
          (i === j ? damping : 0)
        );
      }
      return [entry(0), entry(1), entry(2)];
    }
    const solve: ReturnType<typeof prepareSolve3> = prepareSolve3([
      matrixRow(0),
      matrixRow(1),
      matrixRow(2),
    ]);
    const a: Angles = angles(solved);
    return (error: IAutoMovieVector3): IAngles => {
      const y: Triple = solve(row(error));
      const v: number[] = a.map(
        (x: number, k: number): number =>
          x + J[k]![0] * y[0] + J[k]![1] * y[1] + J[k]![2] * y[2],
      );
      return withAngles(solved, [v[0]!, v[1]!, v[2]!, v[3]!]);
    };
  }

  /*
   * Prepare the determinant and fixed minors of a positive definite 3 by 3
   * system for Cramer's rule.
   * Parameter rows: The system's rows.
   * Returns: The reader of the solution by the right-hand side.
   */
  function prepareSolve3(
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
  function angles(s: IAngles): Angles {
    return [s.pitch, s.roll, s.flexion, s.tilt];
  }

  /*
   * An aim with four angles replaced.
   */
  function withAngles(s: IAngles, a: Angles): IAngles {
    return { ...s, pitch: a[0], roll: a[1], flexion: a[2], tilt: a[3] };
  }

  /*
   * Prepare the angles held within the lean's, the neck's and the side bend's
   * ranges.
   * Parameter side: The most the trunk leans to a side, degrees.
   * Returns: The reader of the held angles.
   */
  function prepareClamp(side: number): (s: IAngles) => IAngles {
    return (s: IAngles): IAngles => ({
      ...s,
      pitch: within(s.pitch, -10, 45),
      roll: within(s.roll, -side, side),
      flexion: within(s.flexion, -30, 45),
      tilt: within(s.tilt, -TILT, TILT),
    });
  }

  function within(v: number, lo: number, hi: number): number {
    return Math.min(hi, Math.max(lo, v));
  }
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
