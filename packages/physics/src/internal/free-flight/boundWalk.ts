import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightGrip } from "./IFlightGrip";
import type { IFlightPart } from "./IFlightPart";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlown } from "./IFlown";
import { PROVED } from "./PROVED";
import { boundCrossing } from "./boundCrossing";
import { boundDrift } from "./boundDrift";
import { boundGlide } from "./boundGlide";
import { boundPassing } from "./boundPassing";
import { boundReflections } from "./boundReflections";
import { boundRound } from "./boundRound";
import { boundStop } from "./boundStop";
import { carryDrift } from "./carryDrift";
import { holdsLimits } from "./holdsLimits";
import { joinRelease } from "./joinRelease";
import { pointAllowance } from "./pointAllowance";
import { releaseCount } from "./releaseCount";

/**
 * Bound how far a walk in steps is away from the one that its laws give.
 *
 * Up to the first movement that depends on its length the walk is the law itself. From there on one error is carried through all that
 * the body does: through the air by `carryDrift`, along one flat face by `boundGlide`, through solids that slow it by `boundPassing`,
 * and over each touch, entry and exit by `boundCrossing`. A body that sticks to a solid keeps its place against it, and so does the
 * true one, so the distance between both stays.
 *
 * The error must fit inside every gap separated from a touch by a clear step or another event.
 * Within a single approach this still assumes no additional touch of the same solid.
 *
 * @param given The case with the steps of the walk.
 * @returns The greatest error of the root at any second, as a multiple of `distance` or `angle`. Infinity where nothing is proved,
 *   and also as soon as the error is above the share of what counts as met that a proof may take.
 */
export function boundWalk(
  given: IFlightCase,
  flown: Pick<IFlown, "ways" | "marks" | "first" | "missed" | "until"> & Partial<Pick<IFlown, "touches" | "stopped" | "incoming">>,
): number {
  if (flown.stopped && flown.first >= 0 && flown.incoming)
    return boundStop(given, flown.ways, flown.marks, flown.incoming, flown.stopped, flown.until);
  const prefix: IFlightSpan[] | undefined = (given.ball || !given.meets.length) && given.equal && given.outside &&
    given.outside.limits.length > 0 && releaseCount(given.outside.limits.length) > 0 &&
    flown.marks[flown.first]?.outside === given.outside && flown.marks[flown.marks.length - 1]?.outside !== given.outside
    ? [] : undefined;
  const direct = compareWalk(given, flown, prefix);
  if (direct !== Infinity) return direct;
  if (!prefix) return flown.touches && flown.stopped === null && flown.touches.length > 1
    ? boundReflections(given, { ...flown, touches: flown.touches, stopped: null }) : Infinity;
  const together = joinRelease(flown);
  if (!together) return Infinity;
  const joined = { ...flown, marks: together.marks };
  let required = Infinity;
  const common = compareWalk(given, joined, prefix, together, (from) => { required = from; });
  if (required === Infinity) return common;
  // The last incoming step may be just a few clock ticks. Reprove
  // the overlapping spans under both laws, including the extra drift.
  // If the enlarged window still reaches the prefix, leave it unknown.
  const overlap = prefix.findIndex((span) => span.to > required);
  if (overlap < 0 || overlap + 1 >= prefix.length) return Infinity;
  prefix.length = overlap + 1;
  return compareWalk(given, joined, prefix, together);
}

/** Compare the stored laws, or a common enclosure with an independent release witness. */
function compareWalk(
  given: IFlightCase,
  { ways, marks, first, missed }: Pick<IFlown, "ways" | "marks" | "first" | "missed">,
  prefix: IFlightSpan[] | undefined,
  together?: NonNullable<ReturnType<typeof joinRelease>>,
  earlierStart?: (from: number) => void,
): number {
  if (first < 0) return 0;
  const { body, ball, equal, distance, angle, near } = given;
  if (first >= ways.length || marks.length !== ways.length) return Infinity;
  // A free body of any shape may pass close to a solid. Check the drift of its farthest point.
  if (ball === null && given.meets.length > 0) {
    if (missed === 0 || given.outside?.limits.some(({ type }) => type === "parts") ||
        marks.some(({ support, ride, passed, event }) => support >= 0 || ride >= 0 || passed.length > 0 || event !== null))
      return Infinity;
    const drift: number = boundDrift(given, ways);
    return missed === undefined || upperProduct(drift, pointAllowance(given)) < missed ? drift : Infinity;
  }
  if (!equal) return Infinity;
  const [begin, end]: readonly [number, number] = [ways[first]!.start, ways[ways.length - 1]!.end];
  const shape: Float64Array = new Float64Array(15);
  body.read(begin, shape);
  if (!body.stands(begin, end) || shape[0] !== 0 || shape[1] !== 0 || shape[2] !== 0) return Infinity;

  let gap: IDrift = { place: 0, turn: 0, speed: 0, turning: 0, energy: 0 };
  let most: number = 0;
  let since: number = begin;
  let at: number = first;
  /** Whether the error is still within what a proof may take. */
  const admits = (error: number): boolean => {
    most = Math.max(most, error);
    return most * distance <= PROVED * near && (missed === undefined || upperProduct(most, distance) < missed);
  };
  if (together && prefix?.length) {
    // Retain the original free-flight proof while the tie certainly holds.
    // Leave the last span to the common enclosure. The contact window
    // must begin at or after this prefix, as checked by boundCrossing.
    const ties = given.outside!.limits.filter(({ type }) => type === "parts");
    for (let i = 0; i + 1 < prefix.length; ++i) {
      const span = prefix[i]!;
      if (!holdsLimits(ties, span)) break;
      const { apart } = span;
      if (!admits(Math.max(upperDiv(apart.place, distance), upperDiv(apart.turn, angle)))) return Infinity;
      gap = { ...apart, energy: Infinity };
      since = span.to;
    }
  }
  let ahead: readonly IFlightPart[] = [];
  let spans: IFlightSpan[] = [];
  let parted = false;
  while (at < ways.length) {
    // All movements up to the next event obey one law.
    let last: number = at + 1;
    while (last < ways.length && marks[last]!.event === null) ++last;
    const parts: readonly IFlightPart[] = ways.slice(at, last).map((way, index) => ({ way, mark: marks[at + index]! }));
    let grip: IFlightGrip | null = null;
    let supported: number | undefined;
    if (at > first) {
      const crossed: ReturnType<typeof boundCrossing> = boundCrossing(given, ahead, parts, since, gap, spans,
        ahead[0]?.way === ways[first] && since > begin ? earlierStart : undefined);
      if (!crossed || !admits(crossed.most)) return Infinity;
      ({ gap, grip, until: since } = crossed);
      supported = crossed.supported;
      // The outgoing velocity can break the tie even if the load falls
      // below its limit again before the last second of the flight.
      if (together && !parted && parts[0]!.mark.support < 0) {
        const outgoing = parts.find(({ way }) => way.end >= since);
        if (outgoing) parted = together.released(outgoing.way, since, gap);
      }
    }
    // The event may take longer than the first of them. The last one stays, so that both can end there.
    const left: readonly IFlightPart[] = parts.filter(({ way }, index) => way.end > since || index + 1 === parts.length);
    const run: IFlown["ways"] = left.map(({ way }) => way);
    const { support, ride, passed, sway } = parts[0]!.mark;
    const outside = parted ? together!.free : parts[0]!.mark.outside;
    // Compare the whole motion to the same convex solid even when the stored
    // flight leaves it. No second event may intervene in this continuation.
    const event = marks[last]?.event;
    const departs = event?.type === "departure" && event.solid === support &&
      marks.slice(last).every((mark, index) =>
        (index === 0 || !mark.event) && mark.support < 0 && mark.ride < 0 &&
        !mark.passed.length && mark.outside === outside && !mark.sway?.some((one) => one !== 0));
    if (departs) last = ways.length;
    const release: boolean = marks[last]?.event?.type === "release";
    const ties = outside?.limits.filter(({ type }) => type === "parts");
    // The surface bounds check attached limits until a release could change the reaction.
    if (ties?.length && (ride >= 0 || ((support >= 0 || passed.length > 0) && release))) return Infinity;
    let attached: boolean = true;
    // The final free run has no later contact window that could replace
    // its last arcs. Keep a transient overload there even if the load
    // falls back below the threshold before the end of the walk.
    const witness = together && !parted && last === ways.length ? together : undefined;
    const check = (span: IFlightSpan): void => {
      if (witness) {
        if (!parted && span.to < end) parted = witness.released(span.way, span.to, span.apart);
        return;
      }
      if (!together && at === first) prefix?.push(span);
      if (release) {
        spans.push(span);
        return;
      }
      if (attached) attached = holdsLimits(ties!, span);
    };
    spans = [];
    const after: ReturnType<typeof boundGlide> = ride >= 0
      ? { gap, most: Math.max(upperDiv(gap.place, distance), upperDiv(gap.turn, angle)) }
      : support >= 0
        ? passed.length > 0 ? null : (departs ? null : boundGlide(given, outside, support, run, since, gap, grip)) ??
          ((at !== first && supported === undefined) || sway?.some((one) => one !== 0) ? null :
            boundRound(given, support, departs ? ways.slice(at, last) : run,
              supported ?? since, outside, supported === undefined ? undefined : gap))
        : passed.length > 0
          ? boundPassing(given, left, since, gap)
          : carryDrift({ ...given, outside, sway }, run, since, gap,
            ties?.length || witness ? check : undefined);
    if (!attached || !after || !admits(after.most)) return Infinity;
    ({ gap } = after);
    [ahead, at] = [parts, last];
  }
  return !together || parted || together.released(ways[ways.length - 1]!, end, gap) ? most : Infinity;
}
