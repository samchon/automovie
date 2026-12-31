import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import type { IShapeBound } from "./IShapeBound";
import { SHORTEST } from "./SHORTEST";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundShape } from "./boundShape";
import { followDrift } from "./followDrift";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { readSpin } from "./readSpin";
import { upperTotal } from "./upperTotal";
import { writeRoot } from "./writeRoot";

/**
 * Carry what a true flight is away from a given one through movements in the air.
 *
 * Under its weight alone a flight in steps is the true one, so both only go on with the speeds that they differ by. Under forces that
 * change, `followDrift` follows each step, cut at the seconds at which a force or the shape changes its law.
 *
 * @param ways The movements behind each other, without a touch. The pushes between them are counted.
 * @param since Second from which on both are compared, within the first movement.
 * @param before What both are apart then.
 * @param observe Read the enclosure on each span when a limit needs it.
 * @returns What they are apart at the end, and the greatest error of the root at any second as a multiple of `distance` or `angle`.
 *   `null` where nothing is proved.
 */
export function carryDrift(
  { body, mass, gravity, outside, sway, distance, angle }: Pick<
    IFlightCase,
    "body" | "mass" | "gravity" | "outside" | "sway" | "distance" | "angle"
  >,
  ways: readonly IFlightWay[],
  since: number,
  before: IDrift,
  observe?: (span: IFlightSpan) => void,
): { readonly gap: IDrift; readonly most: number } | null {
  const end: number = ways[ways.length - 1]!.end;
  if (!outside) {
    const shape: IShapeBound | null = boundShape(body, since, end);
    if (!shape) return null;
    const length: number = upperSum(end, -since);
    const last: Float64Array = new Float64Array(STATE);
    ways[ways.length - 1]!.read(end, last, "left");
    // Both ends of a parabola are rounded next to their own size and that of the way there.
    const blur: number = upperProduct(SPARE, upperTotal(
      upperHypot3(last[0]!, last[1]!, last[2]!),
      upperProduct(length, upperTotal(
        upperHypot3(last[7]!, last[8]!, last[9]!),
        upperProduct(length, upperHypot3(gravity.x, gravity.y, gravity.z)),
      )),
    ));
    const gap: IDrift = {
      ...before,
      place: upperTotal(before.place, upperProduct(length, before.speed), blur),
      turn: upperTotal(before.turn, upperProduct(length, before.turning), upperProduct(SPARE, 1)),
    };
    const place: number = upperSum(gap.place, upperProduct(shape.centre[0], gap.turn));
    return { gap, most: Math.max(upperDiv(place, distance), upperDiv(gap.turn, angle)) };
  }
  const { changes, varies } = outside.enclosure ?? outside;
  if (!changes || !varies) return null;
  const knots: readonly number[] = [...new Set([...changes.knots, ...varies.knots, ...(body.seconds ?? [])])]
    .filter((second) => second > since && second < end)
    .sort((a, b) => a - b);

  let gap: IDrift = before;
  let most: number = 0;
  let next: number = 0;
  const events = ways.length > 1 && outside.pushes.length ? prepareFlightEvents(outside) : null;
  // A centre, shore or steep rate may be in reach over a long span only. Refine the
  // enclosure of the same arc, including its accumulated drift, without flying it again.
  const carry = (way: IFlightWay, from: number, to: number, share: number): boolean => {
    const after = followDrift({ body, mass, gravity, sway }, outside, way, from, to, gap, share);
    if (!after) {
      const mid: number = from + (to - from) / 2;
      return share > SHORTEST && mid > from && mid < to &&
        carry(way, from, mid, share / 2) && carry(way, mid, to, share / 2);
    }
    observe?.({ way, from, to, apart: { place: after.place, turn: after.gap.turn, speed: after.speed, turning: after.turning } });
    most = Math.max(most, upperDiv(after.place, distance), upperDiv(after.gap.turn, angle));
    gap = after.gap;
    return true;
  };
  for (const [index, way] of ways.entries()) {
    let from: number = Math.max(way.start, since);
    while (from < way.end) {
      while (next < knots.length && knots[next]! <= from) ++next;
      const to: number = Math.min(knots[next] ?? way.end, way.end);
      if (!carry(way, from, to, 1)) return null;
      from = to;
    }
    if (index + 1 === ways.length) break;
    if (!events) continue;
    const pushes = events.pushes(way.end);
    if (pushes.length === 0) continue;
    const pushed: IDrift | null = push(way, pushes, gap);
    if (!pushed) return null;
    gap = pushed;
  }
  return { gap, most };

  /** Add by how much each push of one second can differ between both flights. */
  function push(
    way: IFlightWay,
    pushes: readonly AutoMoviePhysicsInfluencePreparing.IPush[],
    own: IDrift,
  ): IDrift | null {
    const shape: IShapeBound | null = boundShape(body, way.end, way.end);
    if (!shape) return null;
    const { light, tilt, most: thick, centre: [reach] } = shape;
    const state: Float64Array = new Float64Array(STATE);
    way.read(way.end, state, "left");
    const root: Float64Array = writeRoot(body, way.end, state, 1);
    const { turn } = own;
    // The speeds do not count for a push.
    const apart: AutoMoviePhysicsInfluencePreparing.IApart = {
      place: upperSum(own.place, upperProduct(reach, turn)), turn, speed: own.speed, turning: own.turning,
    };
    const acts: Float64Array = new Float64Array(6);
    let [speed, turning]: [number, number] = [0, 0];
    for (const one of pushes) {
      const by: AutoMoviePhysicsInfluencePreparing.IWrenchSize | undefined = (one.varies ?? one.enclosure)?.(root, apart);
      if (!by) return null;
      one.read(root, acts);
      const size: number = upperHypot3(acts[0]!, acts[1]!, acts[2]!);
      const { spin, blur } = readSpin(body, shape, way.end, state, root, acts);
      const moment: number = upperProduct(thick, upperHypot3(spin[0], spin[1], spin[2]));
      speed = upperSum(speed, upperDiv(by.force, mass));
      turning = upperTotal(
        turning,
        upperProduct(light, upperTotal(by.moment, upperProduct(reach, by.force), upperProduct(upperProduct(reach, turn), size))),
        upperProduct(upperProduct(tilt, turn), moment),
        blur,
      );
    }
    const energy: number = upperTotal(own.energy, upperProduct(rootAbove(mass), speed), upperProduct(rootAbove(thick), turning));
    return { ...own, speed: upperSum(own.speed, speed), turning: upperSum(own.turning, turning), energy };
  }
}

/** A number that is no less than the root of another one. */
function rootAbove(one: number): number {
  return upperProduct(Math.sqrt(one), 1 + Number.EPSILON);
}
