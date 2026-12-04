import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMatrix3,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { HumanMountRider } from "./HumanMountRider";

/*
 * How far a seated rider leans the trunk forward to reach what the hands hold
 * (`HumanMountRider.lean`), in closed form: flexing the spine turns everything
 * above it about the spine joint's flexion axis, so each shoulder runs on a
 * circle read from three forward-kinematics passes, and the least flexion
 * bringing both points within reach is found on the intersection of the
 * reachable arcs.
 */
export namespace HumanMountReach {
  /*
   * How far a seated rider leans the trunk forward to reach what the hands
   * hold: the least flexion of the spine, up to `LEAN`, that brings each
   * shoulder within `ARM` of its arm's length of its point, as a cyclist leans
   * to the bar and a fixed-seat rower to the catch.
   *
   * Flexing the spine turns everything above it rigidly about the spine joint's
   * flexion axis, a line fixed in the world while the other angles hold
   * (`jointToQuaternion` applies flexion innermost), so each shoulder runs on a
   * circle: `s(θ) = a + b cos θ + c sin θ`, with `b` and `c` of one length and
   * at right angles. The three vectors are read once, from the shoulder at
   * three flexions by forward kinematics. A point's squared distance from the
   * shoulder is then `K + B cos θ + C sin θ`, and the least flexion bringing it
   * within the arm's reach is a closed-form arccos root, so a reach that
   * follows a moving grip costs no forward kinematics per instant.
   * Parameter body: The body.
   * Parameter seated: The seated posture.
   * Parameter sides: The holding hands.
   * Parameter bow: The optional rotation about the seat or the hips in place of
   * spine flexion.
   * Parameter span: The bounds of that rotation, degrees from the entered posture.
   * Returns: For the hand goals in the seated frame, the rotation nearest the
   * entered posture that reaches both, or the least worst excess reach when
   * the arcs do not overlap.
   */
  export function prepareReach(
    body: IAutoMovieMotionHumanBody,
    span: readonly [number, number] = [0, HumanMountRider.LEAN],
  ): (
    seated: IAutoMovieMotionHumanPosture,
    sides: readonly AutoMovieHumanSide[],
    bow?: (degrees: number) => IAutoMovieMotionHumanPosture,
  ) => (points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>) => number {
    // The shoulders at three flexions, 0, half and the whole of `LEAN`.
    const angles: readonly [number, number, number] = [
      0,
      HumanMountRider.LEAN / 2,
      HumanMountRider.LEAN,
    ];
    // The first resolution reads the shoulders, elbows and wrists, the others
    // the shoulders alone, through one forward-kinematics reader each.
    const shoulderRead: IHumanPoseBones = preparePoseBones(body, [
      "leftUpperArm",
      "rightUpperArm",
    ]);
    const measuredRead: IHumanPoseBones = preparePoseBones(body, [
      "leftUpperArm",
      "rightUpperArm",
      "leftLowerArm",
      "leftHand",
      "rightLowerArm",
      "rightHand",
    ]);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const frame: ReturnType<typeof prepareCircle> = prepareCircle(
      angles.map((degrees: number): number => (degrees * Math.PI) / 180) as [
        number,
        number,
        number,
      ],
    );
    const least: number = (span[0] * Math.PI) / 180;
    const most: number = (span[1] * Math.PI) / 180;
    const period: number = 2 * Math.PI;
    // The angles of `turn`, brought into the span by whole turns, none when it is past it.
    const within = (turn: number): number[] => {
      const angle: number = turn + period * Math.ceil((least - turn) / period);
      return angle <= most ? [angle] : [];
    };
    const zeroes = (arc: IArc): number[] => {
      const amplitude: number = Math.hypot(arc.cos, arc.sin);
      if (amplitude === 0 || Math.abs(arc.k) > amplitude) return [];
      const phase: number = Math.atan2(arc.sin, arc.cos);
      const turn: number = Math.acos(-arc.k / amplitude);
      return [...within(phase - turn), ...within(phase + turn)];
    };
    return (
      seated: IAutoMovieMotionHumanPosture,
      sides: readonly AutoMovieHumanSide[],
      bow: (degrees: number) => IAutoMovieMotionHumanPosture = (
        degrees: number,
      ): IAutoMovieMotionHumanPosture =>
        HumanMountRider.leant(seated, degrees),
    ): ((
      points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    ) => number) => {
      if (sides.length === 0) return (): number => 0;
      const read: IAutoMovieResolvedBones[] = angles.map(
        (degrees: number, index: number): IAutoMovieResolvedBones => {
          const pose: IAutoMoviePose = resolve({
            ...bow(degrees),
            limbs: {},
          }).pose;
          return (index === 0 ? measuredRead : shoulderRead)(pose);
        },
      );
      const circles: ICircle[] = sides.map(
        (side: AutoMovieHumanSide): ICircle => {
          const left: boolean = side === "left";
          const upper: number = left
            ? AutoMovieEngineBoneIndex.leftUpperArm
            : AutoMovieEngineBoneIndex.rightUpperArm;
          const at = (k: number): IAutoMovieVector3 =>
            read[k]![upper]!.worldPosition;
          const elbow: IAutoMovieVector3 =
            read[0]![
              left
                ? AutoMovieEngineBoneIndex.leftLowerArm
                : AutoMovieEngineBoneIndex.rightLowerArm
            ]!.worldPosition;
          const wrist: IAutoMovieVector3 =
            read[0]![
              left
                ? AutoMovieEngineBoneIndex.leftHand
                : AutoMovieEngineBoneIndex.rightHand
            ]!.worldPosition;
          return {
            ...frame([at(0), at(1), at(2)]),
            side,
            reach:
              HumanMountRider.ARM *
              (AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(elbow, at(0)),
              ) +
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract(wrist, elbow),
                )),
          };
        },
      );
      return (
        points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
      ): number => {
        const arms: IArc[] = [];
        for (const c of circles) {
          const point: IAutoMovieVector3 | undefined =
          c.side === "left" ? points.left : points.right;
          if (point === undefined) continue;
          const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            c.a,
            point,
          );
          arms.push({
          k:
            AutoMovieEngineVector3.dot(off, off) +
            AutoMovieEngineVector3.dot(c.b, c.b) -
            c.reach * c.reach,
          cos: 2 * AutoMovieEngineVector3.dot(off, c.b),
          sin: 2 * AutoMovieEngineVector3.dot(off, c.c),
        });
        }
        const neutral: boolean = least <= 0 && most >= 0;
        if (neutral && arms.every((arm: IArc): boolean => arm.k + arm.cos <= 0))
        return 0;
        const candidates: number[] = neutral ? [0, least, most] : [least, most];
      // The maximum of the two excesses can turn only at a stationary
      // point of an arm or where the arms tie. Include the zeros to find
      // the nearest point inside their overlap (zero excess).
        for (const arc of arms) {
          candidates.push(...zeroes(arc));
          const phase: number = Math.atan2(arc.sin, arc.cos);
          candidates.push(...within(phase), ...within(phase + Math.PI));
        }
        if (arms.length > 1) {
          const [a, b] = arms as [IArc, IArc];
          candidates.push(
            ...zeroes({ k: a.k - b.k, cos: a.cos - b.cos, sin: a.sin - b.sin }),
          );
        }
        let best: number = 0;
        let gap: number = Infinity;
        for (const angle of candidates) {
          const sin: number = Math.sin(angle);
          const cos: number = Math.cos(angle);
          let excess: number = 0;
          for (const arm of arms) {
          // An arccos root is exact only to the square root of the machine
          // epsilon near the ends of its range, so a crossing found there
          // reads a residue of that size: within it the arm reaches, or the
          // crossing nearest the posture loses to a deep lean whose excess
          // is exactly none, for a single instant.
            const rounded: number =
            Math.sqrt(Number.EPSILON) *
            (Math.abs(arm.k) + Math.abs(arm.cos) + Math.abs(arm.sin));
            excess = Math.max(
            excess,
            arm.k + arm.cos * cos + arm.sin * sin - rounded,
          );
          }
          if (
          excess < gap ||
          (excess === gap && Math.abs(angle) < Math.abs(best))
        ) {
            best = angle;
            gap = excess;
          }
        }
        if (best === least) return span[0];
        if (best === most) return span[1];
        return (best * 180) / Math.PI;
      };
    };
  }

  /*
   * Squared distance in excess of the hand's reach along the shoulder arc.
   */
  interface IArc {
    k: number;
    cos: number;
    sin: number;
  }

  /*
   * A shoulder's circle under the spine's flexion, `a + b cos θ + c sin θ`,
   * world metres, and the arm's reach, metres.
   */
  interface ICircle {
    /*
     * The circle's centre.
     */
    a: IAutoMovieVector3;

    /*
     * Its cosine radius.
     */
    b: IAutoMovieVector3;

    /*
     * Its sine radius.
     */
    c: IAutoMovieVector3;

    /*
     * The side of the arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The ratio `ARM` of the arm's length, shoulder to wrist.
     */
    reach: number;
  }

  /*
   * The circle `a + b cos θ + c sin θ` through three points at three angles:
   * per coordinate, the 3 by 3 linear system of the samples, solved by Cramer's
   * rule.
   * Parameter angles: The three angles, radians, distinct.
   * Returns: A reader of the three world-metre points, returning their circle
   * vectors with the fixed matrix rows and denominator shared.
   */
  function prepareCircle(
    angles: readonly [number, number, number],
  ): (
    points: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  ) => Omit<ICircle, "side" | "reach"> {
    const rows: [number, number, number][] = angles.map(
      (turn: number): [number, number, number] => [
        1,
        Math.cos(turn),
        Math.sin(turn),
      ],
    );
    const whole: number = AutoMovieEngineMatrix3.determinantOfRows(rows);
    // One coordinate of the three points: each column of the system replaced by it, over the fixed denominator.
    const solve = (
      points: readonly [
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
      ],
      axis: keyof IAutoMovieVector3,
    ): [number, number, number] =>
      [0, 1, 2].map(
        (column: number): number =>
          AutoMovieEngineMatrix3.determinantOfRows(
            rows.map((row: [number, number, number], i: number): number[] =>
              row.map((v: number, j: number): number =>
                j === column ? points[i]![axis] : v,
              ),
            ),
          ) / whole,
      ) as [number, number, number];
    return (
      points: readonly [
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
      ],
    ): Omit<ICircle, "side" | "reach"> => {
      const x: [number, number, number] = solve(points, "x");
      const y: [number, number, number] = solve(points, "y");
      const z: [number, number, number] = solve(points, "z");
      return {
        a: { x: x[0], y: y[0], z: z[0] },
        b: { x: x[1], y: y[1], z: z[1] },
        c: { x: x[2], y: y[2], z: z[2] },
      };
    };
  }
}
