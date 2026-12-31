import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { PROVED } from "./PROVED";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundDrift } from "./boundDrift";
import { boundTilt } from "./boundTilt";
import { clearsWindow } from "./clearsWindow";
import { fallFreely } from "./fallFreely";
import { holdsLimits } from "./holdsLimits";
import { placeMove } from "./placeMove";
import { readGap } from "./readGap";
import { upperTotal } from "./upperTotal";

/**
 * Enclose the first touch handed to a coupled solver. Continue the free
 * arc mathematically to a negative gap. No response after contact enters
 * either the flight or the comparison. The contact can be earlier only
 * within the window whose travel is charged against the point and normal.
 */
export function boundStop(
  given: IFlightCase,
  ways: IFlown["ways"],
  marks: IFlown["marks"],
  incoming: IFlightWay,
  { second, solid, point, normal }: NonNullable<IFlown["stopped"]>,
  until: number = incoming.end,
): number {
  const { outside, body, time, ball, distance, angle, near, close } = given;
  if (!outside || !time || !ball || !body.firm || !incoming.pace ||
      !ways.length || marks.length !== ways.length || ways[ways.length - 1]!.start !== incoming.start ||
      marks.some((m) => m.support >= 0 || m.ride >= 0 || m.passed.length || m.event || m.outside !== outside))
    return Infinity;
  const shape = new Float64Array(15);
  body.read(incoming.start, shape);
  if (shape[0] || shape[1] || shape[2]) return Infinity;
  let { speed, turning } = incoming.pace(incoming.start, incoming.end);
  const width = Math.min(time / 2, near / (8 * speed), close / (8 * turning),
    (second - ways[0]!.start) / 2, (until - second) / 2);
  const early = second - width, late = second + width;
  if (!(early < second && late > second && late <= until && early >= ways[0]!.start)) return Infinity;
  if (outside.pushes.some((push) => push.second >= early && push.second <= late)) return Infinity;
  const dt = Math.max(upperSum(second, -early), upperSum(late, -second));
  if (dt > time) return Infinity;
  const other = given.solids[solid]!;
  if (listFrameSeconds(other, early, late).some((knot) => knot > early)) return Infinity;
  const carrier = boundMove(other, early, late);
  if (carrier.speed === Infinity || carrier.turning === Infinity) return Infinity;
  const arcs = ways.slice(0, -1);
  const state = new Float64Array(STATE);
  arcs.push({ ...incoming, end: Math.min(late, incoming.end) });
  if (late > incoming.end) {
    // A numerical step end is no physical barrier. Extend only the
    // unconstrained comparison, without adding findings to the walk.
    incoming.read(incoming.end, state);
    const trial = { ...given, sway: marks[0]!.sway, report: given.report.open() };
    for (const way of fallFreely(trial, state, incoming.end, late)) arcs.push(way);
  }
  for (let i = arcs.length - 1; i >= 0 && arcs[i]!.end > early; --i) {
    const way = arcs[i]!;
    if (!way.pace) return Infinity;
    if (way.start === incoming.start) continue;
    const pace = way.pace(Math.max(early, way.start), way.end);
    speed = Math.max(speed, pace.speed);
    turning = Math.max(turning, pace.turning);
  }
  const ties = outside.limits.filter(({ type }) => type === "parts");
  let attached = true;
  const drift = boundDrift({ ...given, sway: marks[0]!.sway }, arcs, ties.length ? (span) => {
    if (attached) attached = holdsLimits(ties, span);
  } : undefined);
  if (!attached || !(drift * distance <= PROVED * near)) return Infinity;
  const error = upperProduct(drift, distance);
  arcs[arcs.length - 1]!.read(late, state);
  const after = readGap(given, state, solid, late);
  if (!((after.upper ?? after.gap) < -error)) return Infinity;
  incoming.read(second, state);
  const reach = upperSum(error, upperProduct(speed, dt));
  if (!clearsWindow(given, state, second, early, late, reach, solid)) return Infinity;
  const at = readGap(given, state, solid, second);
  const gap = Math.max(Math.abs(at.lower ?? at.gap), Math.abs(at.upper ?? at.gap));
  // In the solid's frame, rotation moves the reference centre by at
  // most its lever times the angle. Rotate the normal back as well.
  const swing = upperProduct(carrier.turning, dt);
  let relative = upperSum(reach, upperProduct(carrier.speed, dt));
  if (swing > 0) {
    const origin = new Float64Array(7);
    placeMove(other, second, origin, 0);
    const lever = upperSum(
      upperHypot3(state[0]! - origin[0]!, state[1]! - origin[1]!, state[2]! - origin[2]!),
      upperProduct(SPARE, upperSum(carrier.reach, upperHypot3(state[0]!, state[1]!, state[2]!))),
    );
    relative = upperSum(relative, upperProduct(swing, lever));
  }
  const tilt = upperSum(swing, boundTilt(given, solid, second, state, [normal.x, normal.y, normal.z], relative, gap));
  const offset = upperHypot3(
    state[0]! - point.x - ball * normal.x,
    state[1]! - point.y - ball * normal.y,
    state[2]! - point.z - ball * normal.z,
  );
  const blur = upperProduct(8 * SPARE, upperSum(ball, upperHypot3(state[0]!, state[1]!, state[2]!)));
  const place = upperTotal(reach, upperProduct(ball, tilt), offset, blur);
  const turn = upperSum(upperProduct(drift, angle), upperProduct(turning, dt));
  const rotation = Math.max(turn, upperProduct(Math.PI / 2, tilt));
  if (!(place <= PROVED * near && rotation <= PROVED * close)) return Infinity;
  // Cover the whole preceding approach, including earlier near misses
  // of this same solid. Subdivision only tightens the swept intervals.
  for (const way of arcs) {
    if (way.start >= early) break;
    const end = Math.min(way.end, early);
    if (!way.pace || !clear(way, way.start, end, way.pace(way.start, end).speed, 0)) return Infinity;
  }
  return Math.max(drift, upperDiv(place, distance), upperDiv(rotation, angle));

  function clear(way: IFlightWay, from: number, to: number, speed: number, depth: number): boolean {
    const mid = from + (to - from) / 2;
    way.read(mid, state);
    const half = Math.max(upperSum(mid, -from), upperSum(to, -mid));
    if (clearsWindow(given, state, mid, from, to, upperSum(error, upperProduct(speed, half)))) return true;
    // Once even the midpoint fails, no subdivision with this drift can help.
    return depth < MAX_DEPTH && mid > from && mid < to && clearsWindow(given, state, mid, mid, mid, error) &&
      clear(way, from, mid, speed, depth + 1) && clear(way, mid, to, speed, depth + 1);
  }
}

/** At most 16 bisections per branch. An inconclusive interval keeps the warning. */
const MAX_DEPTH: number = 16;
