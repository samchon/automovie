import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { clearsWindow } from "./clearsWindow";
import { driveBall } from "./driveBall";
import { holdsLimits } from "./holdsLimits";
import { upperTotal } from "./upperTotal";

/**
 * Enclose one tie release in free flight. The centre of mass is the root.
 *
 * Up to the first possible release the attached law alone applies. From there until the limit is certainly
 * exceeded, either law can act. Bound both against each stored arc. Gravity cancels in their difference.
 * Every other tie must remain attached for either law throughout that window.
 */
export function boundRelease(
  given: IFlightCase,
  attached: IFlightCase["outside"],
  free: IFlightCase["outside"],
  statement: number,
  spans: readonly IFlightSpan[],
  next: IFlightWay,
  before: IDrift,
): { readonly gap: IDrift; readonly until: number; readonly grip: null; readonly most: number } | null {
  if (!attached || !spans.length || !next.pace) return null;
  const limits = attached.limits.filter((limit) => limit.type === "parts");
  const breaking = limits.filter((limit) => limit.statement === statement);
  if (breaking.length !== 1) return null;
  const bound = breaking[0]!.bound;
  if (!bound?.range) return null;
  const { range, knots } = bound;
  const state: Float64Array = new Float64Array(STATE);
  const others = limits.filter((limit) => limit.statement !== statement);
  const remaining = free?.limits.filter((limit) => limit.type === "parts") ?? [];
  const { start: second } = next;
  const shape: Float64Array = new Float64Array(15);
  given.body.read(second, shape);
  const inertia: number = (shape[6]! + shape[7]! + shape[8]!) / 3;
  if (inertia <= 0) return null;
  let earliest: number = second;
  let index: number = 0;
  // A knot can change the limit discontinuously. Include both sides in the search.
  for (; index < spans.length; ++index) {
    const { way, from, to, apart } = spans[index]!;
    if (!way.pace || !holdsLimits(others, spans[index]!)) return null;
    const marks: number[] = [from, ...knots.filter((knot) => knot > from && knot < to), to];
    for (let k: number = 1; k < marks.length; ++k) {
      let low: number = marks[k - 1]!;
      let high: number = marks[k]!;
      const holds = (a: number, b: number): boolean => {
        way.read(a, state, "right");
        return range(a, b, state, way.pace!(a, b), apart)[1] <= 0;
      };
      if (holds(low, high)) continue;
      for (let round: number = 0; round < TRIES; ++round) {
        const mid: number = low + (high - low) / 2;
        if (mid <= low || mid >= high) break;
        if (holds(low, mid)) low = mid;
        else high = mid;
      }
      earliest = low;
      break;
    }
    if (earliest < second) break;
  }
  const without = { mass: given.mass, gravity: { x: 0, y: 0, z: 0 } };
  const { x, y, z } = given.gravity;
  const advancePart = (
    way: IFlightWay, from: number, to: number, initial: AutoMoviePhysicsInfluencePreparing.IApart,
  ): AutoMoviePhysicsInfluencePreparing.IApart | null => {
    if (to <= from) return initial;
    if (!way.pace || !way.pull) return null;
    for (const reader of [attached, free])
      if (reader?.pushes.some(({ second: at }) => at >= from && at <= to)) return null;
    const drives: IFlightDrive[] = [];
    for (const reader of [attached, free]) {
      const drive: IFlightDrive | null = driveBall(without, inertia, reader, way, from, to);
      if (!drive) return null;
      drives.push(drive);
    }
    const length: number = upperSum(to, -from);
    const [a, b, c] = way.pull;
    const pull: number = upperSum(upperHypot3(a - x, b - y, c - z), upperProduct(SPARE, upperHypot3(x, y, z)));
    const pace: AutoMoviePhysicsInfluencePreparing.IPace = way.pace(from, to);
    let { speed, turning } = initial;
    for (let round: number = 0; round < TRIES; ++round) {
      const apart = {
        place: upperTotal(initial.place, upperProduct(length, speed), upperProduct(SPARE, upperProduct(length, pace.speed))),
        turn: upperTotal(initial.turn, upperProduct(length, turning), upperProduct(length * length, pace.twist)),
        speed, turning,
      };
      let v: number = 0;
      let w: number = 0;
      for (const drive of drives) {
        const by = drive.vary(apart);
        v = Math.max(v, upperTotal(pull, drive.pulling.terms[0]!, by.pull));
        w = Math.max(w, upperTotal(pace.twist, drive.twisting.terms[0]!, drive.twisting.rest, by.twist));
      }
      const gained: number = upperSum(initial.speed, upperProduct(length, v));
      const spun: number = upperSum(initial.turning, upperProduct(length, w));
      if (gained === Infinity || spun === Infinity) return null;
      if (gained <= speed && spun <= turning) {
        way.read(from, state, "right");
        if (!clearsWindow(given, state, from, from, to, upperSum(apart.place, upperProduct(length, pace.speed)))) return null;
        const span = { way, from, to, apart };
        return holdsLimits(others, span) && holdsLimits(remaining, span) ? apart : null;
      }
      speed = Math.max(speed, upperProduct(WIDER, gained));
      turning = Math.max(turning, upperProduct(WIDER, spun));
    }
    return null;
  };
  // The other law may change inside a stored arc. Both drives need a
  // single piece, including when the nominal release was early or late.
  const cuts = [...new Set([attached, free].flatMap((reader) => {
    if (!reader) return [];
    const { changes, varies } = reader.enclosure ?? reader;
    return [...reader.jumps, ...(changes?.knots ?? []), ...(varies?.knots ?? [])];
  }).filter((at) => at > earliest && at < next.end))].sort((a, b) => a - b);
  const advance = (
    way: IFlightWay, from: number, to: number, initial: AutoMoviePhysicsInfluencePreparing.IApart,
  ): AutoMoviePhysicsInfluencePreparing.IApart | null => {
    let error = initial;
    for (const at of cuts) {
      if (at >= to) break;
      if (at <= from) continue;
      const part = advancePart(way, from, at, error);
      if (!part) return null;
      error = part;
      from = at;
    }
    return advancePart(way, from, to, error);
  };
  let error: AutoMoviePhysicsInfluencePreparing.IApart = spans[index]?.apart ?? before;
  for (; index < spans.length; ++index) {
    const { way, from, to } = spans[index]!;
    const after = advance(way, Math.max(earliest, from), to, error);
    if (!after) return null;
    error = after;
  }
  let width: number = Math.max(upperSum(second, -earliest), SPARE * Math.max(Math.abs(second), next.end - second));
  for (let round: number = 0; round < TRIES; ++round) {
    const until: number = Math.min(next.end, upperSum(second, width));
    if (until <= second) return null;
    const after = advance(next, second, until, error);
    if (!after) return null;
    const most: number = Math.max(upperDiv(after.place, given.distance), upperDiv(after.turn, given.angle));
    next.read(until, state, "left");
    const least: number = range(until, until, state, next.pace(second, until), after)[0];
    if (least > 0 && least < Infinity)
      return { until, gap: { ...after, energy: Infinity }, grip: null, most };
    if (until === next.end) return null;
    width *= 2;
  }
  return null;
}
