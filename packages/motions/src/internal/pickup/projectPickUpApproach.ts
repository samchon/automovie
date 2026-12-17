import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_CLEARANCE_ROUNDS } from "../pose-clearance/HUMAN_CLEARANCE_ROUNDS";
import { ZERO } from "../reference-frames/ZERO";
import { projectPickUpContacts } from "./projectPickUpContacts";

/**
 * Project a free approach key against the simultaneous contact and reach
 * rows. Use the scalar merit for acceptance and when one plane suffices.
 * Measure each coordinate in refinement units, including the wrist angles.
 * Only a bisection probe may stop at a lower bound reaching the cutoff.
 * Admission receives the point with a proven zero spatial score, if any.
 */
export function projectPickUpApproach<T>(
  origin: IAutoMovieVector3,
  radius: number,
  swivel: number,
  coupled: boolean,
  score: (
    turn: number,
    roll: number,
    point: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    cutoff?: number,
    contacts?: Map<number, number>,
  ) => number,
  admit: (
    ...args: [...Parameters<Trial<number>>, clear?: IAutoMovieVector3]
  ) => T | undefined,
  playback?: Trial<number>,
  rotate: boolean = false,
): T | undefined {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI /
    180;
  const cap: number = radius / h;
  let position: IAutoMovieVector3 = origin;
  let turn: number = swivel;
  let roll: number = 0;
  let wrist: IAutoMovieVector3 = ZERO;
  let flanks: Flanks = [0, 0];
  let constrained: boolean = false;
  let centre = new Map<number, number>();
  const samples: Map<number, number>[] = [];
  function active(
    bend: number,
    twist: number,
    at: IAutoMovieVector3,
    hand: IAutoMovieVector3,
  ): number {
    const rows = new Map<number, number>();
    samples.push(rows);
    const fit = score(bend, twist, at, hand, undefined, rows);
    if (!constrained) return fit;
    const speed = playback!(bend, twist, at, hand, flanks);
    if (rows.size !== 0) rows.set(-5, speed);
    return Math.max(fit, speed);
  }
  function evaluate(
    [bend, twist, at, hand, via]: Parameters<Trial<number>>,
    cutoff?: number,
  ) {
    const rows = new Map<number, number>();
    const local: number = score(bend, twist, at, hand, cutoff, rows);
    if (!constrained || (cutoff !== undefined && local >= cutoff))
      return { local, excess: local, rows };
    const speed = playback!(bend, twist, at, hand, via);
    if (rows.size !== 0) rows.set(-5, speed);
    return { local, excess: Math.max(local, speed), rows };
  }
  let local: number = score(turn, roll, position, wrist, undefined, centre);
  let excess: number = local;
  for (let round: number = 0; round < HUMAN_CLEARANCE_ROUNDS; ++round) {
    if (excess === 0) {
      const result: T | undefined = admit(
        turn,
        roll,
        position,
        wrist,
        flanks,
        position,
      );
      if (result !== undefined || playback === undefined) return result;
      // TrajOpt 23335de0a682 JointVelTermInfo uses consecutive poses.
      // Add the offending interval only after the first feasible pose
      // fails playback. Keep the spatial constraints active as well.
      constrained = true;
      excess = playback(turn, roll, position, wrist, flanks);
      if (excess === 0 || excess === Infinity) return undefined;
      if (centre.size !== 0) centre.set(-5, excess);
    }
    samples.length = 0;
    const { x, y, z } = position;
    const shift: IAutoMovieVector3 = {
      x: active(turn, roll, { x: x - h, y, z }, wrist) - active(turn, roll, { x: x + h, y, z }, wrist),
      y: active(turn, roll, { x, y: y - h, z }, wrist) - active(turn, roll, { x, y: y + h, z }, wrist),
      z: active(turn, roll, { x, y, z: z - h }, wrist) - active(turn, roll, { x, y, z: z + h }, wrist),
    };
    const bend: number = coupled
      ? active(turn - angle, roll, position, wrist) - active(turn + angle, roll, position, wrist)
      : 0;
    const twist: number = coupled
      ? active(turn, roll - angle, position, wrist) - active(turn, roll + angle, position, wrist)
      : 0;
    function tilt(axis: keyof IAutoMovieVector3): number {
      return active(turn, roll, position, { ...wrist, [axis]: wrist[axis] - angle }) -
        active(turn, roll, position, { ...wrist, [axis]: wrist[axis] + angle });
    }
    const swing: IAutoMovieVector3 = rotate
      ? { x: tilt("x"), y: tilt("y"), z: tilt("z") }
      : ZERO;
    // Two independent via swivels can brake or clear an adjacent span
    // without perturbing the grip or the fitted obstruction itself.
    const [left, right] = flanks;
    // Via keys vanish at the obstruction. All four probes share the
    // same local IK and collision result, but each needs its own replay.
    function flank(via: Flanks): number {
      const speed = playback!(turn, roll, position, wrist, via);
      samples.push(new Map(centre).set(-5, speed));
      return Math.max(local, speed);
    }
    const incoming: number = constrained && coupled
      ? flank([left - angle, right]) - flank([left + angle, right])
      : 0;
    const outgoing: number = constrained && coupled
      ? flank([left, right - angle]) - flank([left, right + angle])
      : 0;
    const simultaneous = projectPickUpContacts(centre, samples, cap);
    const length: number = simultaneous === undefined
      ? Math.hypot(
          shift.x,
          shift.y,
          shift.z,
          bend,
          twist,
          swing.x,
          swing.y,
          swing.z,
          incoming,
          outgoing,
        )
      : Math.hypot(...simultaneous);
    if (!(length > 0 && length < Infinity)) return undefined;
    // Central differences span two units. Advance one additional unit
    // to cross the boundary, limiting each update to a forearm radius.
    const scale: number = Math.min(cap, simultaneous === undefined ? 1 + 2 * excess / length : length) /
      length;
    function advance(amount: number): Parameters<Trial<number>> {
      if (simultaneous !== undefined) {
        let i = 0;
        const move = (): number => simultaneous![i++]! * amount;
        const point = {
          x: x + move() * h,
          y: y + move() * h,
          z: z + move() * h,
        };
        const swivel = coupled ? turn + move() * angle : turn;
        const spin = coupled ? roll + move() * angle : roll;
        const tilt = rotate
          ? {
              x: wrist.x + move() * angle,
              y: wrist.y + move() * angle,
              z: wrist.z + move() * angle,
            }
          : wrist;
        return [
          swivel,
          spin,
          point,
          tilt,
          constrained && coupled
            ? [left + move() * angle, right + move() * angle]
            : flanks,
        ];
      }
      return [
        turn + bend * amount * angle,
        roll + twist * amount * angle,
        AutoMovieCoreVector3.addScaled(position, shift, amount * h),
        rotate
          ? AutoMovieCoreVector3.addScaled(wrist, swing, amount * angle)
          : wrist,
        constrained
          ? [
              left + incoming * amount * angle,
              right + outgoing * amount * angle,
            ]
          : flanks,
      ];
    }
    let next: Parameters<Trial<number>> = advance(scale);
    if (round + 1 === HUMAN_CLEARANCE_ROUNDS) return admit(...next);
    // The extra unit can cross a narrow gap between opposing constraints.
    // Try one Ceres-style bisection only on a non-decreasing step. Keep
    // the full step across a plateau unless the midpoint improves both.
    let residual: ReturnType<typeof evaluate> = evaluate(next);
    if (residual.excess >= excess) {
      const middle: Parameters<Trial<number>> = advance(scale / 2);
      const reduced: ReturnType<typeof evaluate> = evaluate(middle, excess);
      if (reduced.excess < excess) {
        next = middle;
        residual = reduced;
      }
    }
    [turn, roll, position, wrist, flanks] = next;
    centre = residual.rows;
    local = residual.local;
    excess = residual.excess;
  }
  return undefined;
}
type Flanks = readonly [incoming: number, outgoing: number];

type Trial<T> = (
  turn: number, roll: number, position: IAutoMovieVector3, wrist: IAutoMovieVector3, flanks: Flanks,
) => T;
