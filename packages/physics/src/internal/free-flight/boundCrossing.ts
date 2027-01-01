import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { readSliding } from "../impact/readSliding";
import { FRAME } from "../influence/FRAME";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { carryBound } from "../influence/carryBound";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightGrip } from "./IFlightGrip";
import type { IFlightMark } from "./IFlightMark";
import type { IFlightPart } from "./IFlightPart";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { boundRelease } from "./boundRelease";
import { boundTilt } from "./boundTilt";
import { clearsWindow } from "./clearsWindow";
import { driveBall } from "./driveBall";
import { goesEvenly } from "./goesEvenly";
import { holdsLimits } from "./holdsLimits";
import { prepareArc } from "./prepareArc";
import { prepareBrakeBound } from "./prepareBrakeBound";
import { readPassing } from "./readPassing";
import { upperTotal } from "./upperTotal";

/**
 * Bound what a touch, an entry or an exit makes of the error of a flight.
 *
 * The true flight is a little beside the given one, so it gets to the surface at another second, at another place and under another
 * normal. A window of `w` seconds to both sides of the second `t` that was found is assumed, with greatest accelerations before and
 * behind it. They hold when what follows from them is no greater.
 *
 * - The normal differs by at most `δ` within the reach of the error, which `boundTilt` gives on faces, round sides and edges alike.
 * - So the gap closes with the speed `c` less `δ |u| + D` at least, for the speed `u` against the solid and its error `D`. The
 *   seconds differ by no more than the error of the gap over that. Where that speed may be 0 nothing is proved, however small the gap is.
 * - The place behind the touch differs by `x - (n · x / c) J` for the error `x` before it and the jump `J` of the speed, beside terms of the
 *   second order.
 * - A solid that turns or changes its speed is followed in its own frame. Its normal turns by its turning `Ω` over the window, and the
 *   speed of the place that is met differs by `w A` for the greatest acceleration `A` of such places, and by `Ω` over the reach. Its movement
 *   has no knot in the window.
 * - In the norm `|v|² + i r² |ω|²` the touch keeps the share `ε` of the closing part. The friction is a projection onto a disk, which drives
 *   no two states apart, and its radius differs by `μ (1 + ε)` times the closing part.
 * - Where it ends the slip of both flights in any case, the projection does not depend on the closing part. Then no error along the
 *   normal gets into the speeds along the face, and those are given apart.
 *
 * The window may reach over several movements on each side, as long as they obey one law and no push lies in it.
 *
 * @param given The case with the steps of the flight, of a ball about its root with one inertia.
 * @param ahead The movements up to the event under one law, behind each other.
 * @param behind Those behind it, up to the next event. The mark of the first one states this event.
 * @param since Second from which on both flights go under the law ahead.
 * @param before What both are apart at the end of these movements.
 * @param spans Enclosures before a release.
 * @param earlierStart Request more of the incoming law when the window reaches into a retained prefix.
 * @returns The second at which both are behind the event, what they are apart then, also by parts where friction ends the slip of a ball
 *   that stays, and the greatest error up to there as a multiple of `distance` or `angle`. `null` where nothing is proved.
 */
export function boundCrossing(
  given: IFlightCase,
  ahead: readonly IFlightPart[],
  behind: readonly IFlightPart[],
  since: number,
  before: IDrift,
  spans: readonly IFlightSpan[],
  earlierStart?: (from: number) => void,
): { readonly until: number; readonly gap: IDrift; readonly grip: IFlightGrip | null; readonly most: number; readonly supported?: number | undefined } | null {
  const { body, mass, solids, ball: radius, distance, angle, gravity } = given;
  const [earlier, later]: readonly [IFlightPart, IFlightPart] = [ahead[ahead.length - 1]!, behind[0]!];
  const { event } = later.mark;
  if (!event || event.type === "open" || event.type === "departure") return null;
  // What bears or holds the ball before the event takes part in it.
  if (earlier.mark.support >= 0 || earlier.mark.ride >= 0 || earlier.mark.holder >= 0) return null;
  if (earlier.mark.sway?.some((one) => one !== 0)) return null;
  if (event.type === "release") {
    if (event.also !== undefined) return null;
    if (earlier.mark.passed.length || later.mark.passed.length || later.mark.support >= 0 || later.mark.ride >= 0) return null;
    return boundRelease(given, earlier.mark.outside, later.mark.outside, event.statement, spans, later.way, before);
  }
  if (radius === null || earlier.mark.outside !== later.mark.outside) return null;
  const { touch: { solid, normal, gap, lower = gap, upper = gap } } = event;
  const { start: second } = later.way;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid]!;
  const { response } = other;
  const { outside } = later.mark;
  const ties = outside?.limits.filter(({ type }) => type === "parts");
  const passes: boolean = event.type === "exit" || response === null;
  // A body that is held as soon as it enters has lost its speed there.
  if (passes && later.mark.holder >= 0) return null;

  const [first, last, shape]: readonly [Float64Array, Float64Array, Float64Array] =
    [new Float64Array(STATE), new Float64Array(STATE), new Float64Array(15)];
  earlier.way.read(second, first, "left");
  later.way.read(second, last, "right");
  body.read(second, shape);
  const inertia: number = (shape[6]! + shape[7]! + shape[8]!) / 3;
  const share: number = inertia / (mass * radius * radius);
  if (inertia <= 0) return null;
  const against: readonly number[] = readPassing(other, second, first);
  const parting: readonly number[] = readPassing(other, second, last);
  const across: number = AutoMovieGeometryVectorsOperations.dot(against, normal);
  const closing: number = event.type === "exit" ? across : -across;
  if (closing <= 0) return null;

  /** The norm of a speed and a turning in which friction drives no two states apart. */
  const normOf = (speed: number, turning: number): number =>
    upperHypot3(speed, upperProduct(upperProduct(Math.sqrt(share), radius), turning), 0) * (1 + SPARE);
  const spinOf = (norm: number): number => upperDiv(norm, Math.sqrt(share) * radius) * (1 + SPARE);
  const size = (one: ArrayLike<number>, at: number = 0): number => upperHypot3(one[at]!, one[at + 1]!, one[at + 2]!);
  /** What the solids take from the speed along a movement. */
  const slows = ({ passed }: IFlightMark): number =>
    passed.reduce((sum, one) => upperSum(sum, upperDiv(solids[one]!.resists!, mass)), 0);

  const jump: readonly number[] = [0, 1, 2].map((axis) => last[7 + axis]! - first[7 + axis]!);
  const lifted: number = AutoMovieGeometryVectorsOperations.dot(jump, normal);
  const pushed: number = size(jump.map((one, axis) => one - lifted * normal[axis]!));
  const [jumped, spun]: readonly [number, number] = [size(jump), size([10, 11, 12].map((axis) => last[axis]! - first[axis]!))];
  const place: number = growthOf(1 - Math.abs(lifted) / closing, pushed / closing);
  const speed: number = passes || response === null || response === "sticks"
    ? 1
    : growthOf(response.restitution, readSliding(response) * (1 + response.restitution) * Math.sqrt(1 + 1 / share));
  /** The part of a vector along the face. */
  const flat = (one: ArrayLike<number>): readonly number[] => {
    const over: number = AutoMovieGeometryVectorsOperations.dot(one, normal);
    return [0, 1, 2].map((axis) => one[axis]! - over * normal[axis]!);
  };
  /** Speed of the lowest point along the face for a speed of the centre against the solid. */
  const slipOf = (own: Float64Array, passing: readonly number[]): readonly number[] => {
    const spin: readonly number[] = AutoMovieGeometryVectorsOperations.cross(
      [own[10]! - frame[15]!, own[11]! - frame[16]!, own[12]! - frame[17]!],
      [-radius * normal[0], -radius * normal[1], -radius * normal[2]],
    );
    return flat(passing.map((one, axis) => one + spin[axis]!));
  };
  /** Friction that a surface which bears the ball from now on may give for each unit of the pull. */
  const rubs: number = later.mark.support >= 0 && response !== null && response !== "sticks" ? response.friction : 0;
  const braking = later.mark.support >= 0 && response && response !== "sticks"
    ? prepareBrakeBound(response, other.rolling, mass, radius, share) : null;
  /** Share of the closing speed with which the ball leaves again. */
  const hops: number = passes || response === null || response === "sticks" ? 0 : response.restitution;
  const frame: Float64Array = new Float64Array(FRAME);
  readMoveFrame(other, second, frame, 0);
  /** Turning of a state against the solid, radians per second. */
  const turnsBy = (own: Float64Array): number => size([0, 1, 2].map((axis) => own[10 + axis]! - frame[15 + axis]!));
  const [goes, turns, gone, turned]: readonly [number, number, number, number] =
    [size(against), turnsBy(first), size(parting), turnsBy(last)];
  /** Bound how the places of the solid near the ball move, which is `null` where its movement changes its law in between. */
  const carryAlong = (from: number, to: number): IFrameBound | null => {
    if (listFrameSeconds(other, from, to).some((knot) => knot > from && knot < to)) return null;
    const lever: number = upperSum(upperHypot3(first[0]! - frame[0]!, first[1]! - frame[1]!, first[2]! - frame[2]!), radius);
    const bound: IFrameBound = carryBound(boundMove(other, from, to), { reach: lever, speed: 0, turning: 0, acceleration: 0, twist: 0 });
    return bound.turning < Infinity && bound.twist < Infinity && bound.acceleration < Infinity ? bound : null;
  };
  const slipping: readonly number[] = slipOf(first, against);
  /** Slip that friction ends for each unit of the closing speed. */
  const holds: number = passes || response === null || response === "sticks"
    ? 0
    : readSliding(response) * (1 + response.restitution) * (1 + 1 / share) * (1 - 4 * SPARE);
  /** Only a touch with a known firmness brakes the spin about the normal. */
  const isSoft: boolean = response !== null && response !== "sticks" &&
    (response.compliance !== null || !!response.pressed);
  const next: Float64Array = new Float64Array(STATE);
  const off: number = Math.max(Math.abs(gap), Math.abs(lower), Math.abs(upper));
  const heavy: number = upperHypot3(gravity.x, gravity.y, gravity.z);

  /** The window, and the greatest changes of the speed and the turning of the true flight before and behind the event. */
  let assumed: readonly [number, number, number, number, number] = [
    upperProduct(WIDER, upperDiv(upperSum(off, before.place), closing)),
    upperProduct(WIDER, upperSum(heavy, slows(earlier.mark))), 0,
    upperProduct(WIDER, upperSum(heavy, slows(later.mark))), 0,
  ];
  for (let round: number = 0; round < TRIES; ++round) {
    const [window, pull, twist, pullBehind, twistBehind] = assumed;
    const [from, to]: readonly [number, number] = [lowerSum(second, -window), upperSum(second, window)];
    if (from < since) {
      earlierStart?.(from);
      return null;
    }
    if (outside?.pushes.some((push) => push.second >= from && push.second <= to)) return null;
    const carrier: IFrameBound | null = goesEvenly(other, from, to) ? EVEN : carryAlong(from, to);
    if (!carrier) return null;
    const [near, own]: readonly (IBend | null)[] = [bendOf(ahead, from, second), bendOf(behind, second, to)];
    if (!near || !own) return null;

    // Before the event, against the state at the second that was found.
    const away: number = upperSum(before.speed, upperProduct(window, pull));
    const turning: number = upperSum(before.turning, upperProduct(window, twist));
    /** How far the solid turns, and by how much its speed at one of its places and its turning change. */
    const [swings, gains, spins]: readonly [number, number, number] = [
      upperProduct(window, carrier.turning), upperProduct(window, carrier.acceleration), upperProduct(window, carrier.twist),
    ];
    // Where it turns, its speed differs from place to place too.
    const steady: number = lowerSum(1, -swings);
    if (steady <= 0) return null;
    const reach: number = upperDiv(upperSum(before.place, upperProduct(window, upperTotal(goes, away, gains))), steady);
    const jolt: number = upperSum(gains, upperProduct(carrier.turning, reach));
    const tilt: number = upperSum(boundTilt(given, solid, second, first, normal, reach, off), swings);
    const astray: number = upperTotal(upperProduct(tilt, goes), away, jolt);
    const least: number = lowerSum(closing * (1 - SPARE), -astray);
    if (least <= 0) return null;

    // What the event makes of both states, against the solid.
    const [stored, kept]: readonly [number, number] = [normOf(goes, turns), normOf(gone, turned)];
    const blur: number = upperProduct(SPARE, upperSum(stored, kept));
    const apart: number = normOf(upperSum(away, jolt), upperSum(turning, spins));
    /** By how much another normal changes a speed of the lowest point along the face. */
    const leans: number = 2 * upperProduct(tilt, upperSum(goes, upperProduct(radius, turns)));
    /** Whether friction ends the slip of both, whatever the errors are. What closes then changes nothing along the face. */
    const grips: boolean = holds > 0 && upperTotal(
      size(slipping) * (1 + SPARE), away, jolt, upperProduct(radius, upperSum(turning, spins)), leans, blur,
    ) <= holds * least;
    const mapped: number = upperProduct(grips ? 1 + SPARE : speed, upperSum(apart, upperProduct(tilt, upperSum(stored, apart))));
    const thrown: number = response === "sticks" ? blur : upperTotal(mapped, upperProduct(tilt, upperSum(kept, mapped)), blur);
    /** Speed along the normal at which the true ball leaves at least and at most. */
    const [low, high]: readonly [number, number] = hops > 0
      ? [lowerSum(hops * closing * (1 - SPARE), -upperProduct(hops, astray)), upperProduct(hops, upperSum(closing, astray))]
      : [0, 0];
    // One that comes back within the window is pushed again, by no more than ends its way to and from the face.
    const again: number = hops > 0 && 2 * low <= 2 * upperProduct(window, pullBehind) ? 2 * high : 0;
    if (again > 0 && later.mark.support < 0) return null;
    const [flung, whirled]: readonly [number, number] = passes
      ? [away, turning]
      : [
        upperTotal(thrown, jolt, again, upperProduct(rubs, again)),
        upperTotal(spinOf(thrown), spins, upperDiv(upperProduct(rubs, again), share * radius * (1 - SPARE))),
      ];

    // Behind the event, against the state right behind it.
    const span: number = 2 * window;
    const late: number = upperSum(flung, upperProduct(span, pullBehind));
    const lateTurning: number = upperSum(whirled, upperProduct(span, twistBehind));
    const bent: number = upperProduct(upperProduct(window, window), upperTotal(near.acceleration, own.acceleration, carrier.acceleration));
    const mistimed: number = upperSum(
      upperDiv(upperSum(off, upperProduct(tilt, before.place)), closing * (1 - SPARE)),
      upperProduct(window, upperDiv(astray, closing * (1 - SPARE))),
    );
    const moved: number = upperTotal(
      upperProduct(place, before.place), upperProduct(mistimed, jumped), upperProduct(window, away), upperProduct(span, late), bent,
    );
    const farthest: number = upperTotal(
      before.place, upperProduct(span, upperSum(away, late)), upperProduct(window, jumped), bent,
    );
    const leaned: number = upperTotal(
      before.turn, upperProduct(window, spun), upperProduct(3 * window, upperSum(turning, lateTurning)),
      upperProduct(upperProduct(span, span), upperSum(near.twist, own.twist)),
    );

    /** Greatest changes of the speed and the turning by weight and forces, along the state at the event and beside it. */
    const drives = (
      state: Float64Array,
      gapped: AutoMoviePhysicsInfluencePreparing.IApart,
    ): IDriven | null => {
      const line: IFlightWay = prepareArc({ state, start: second, end: to, pull: NONE, twist: NONE });
      const drive: IFlightDrive | null = driveBall(given, inertia, outside, line, from, to);
      if (!drive) return null;
      // The jump changes velocity at an uncertain second. Test each possible state
      // against the same limit on its own side of the impact, over the entire window.
      if (ties?.length && !holdsLimits(ties, { way: line, from, to, apart: gapped })) return null;
      const { pulls: [draws], pulling, twisting } = drive;
      const by: ReturnType<IFlightDrive["vary"]> = drive.vary(gapped);
      return {
        pull: upperSum(pulling.terms[0]!, by.pull),
        twist: upperTotal(twisting.terms[0]!, twisting.rest, by.twist),
        draws,
        strays: upperTotal(upperProduct(span, pulling.terms[1]!), pulling.rest, pulling.rest, by.pull),
      };
    };
    const prior: IDriven | null = drives(first, { place: upperSum(before.place, upperProduct(window, away)), turn: leaned, speed: away, turning });
    const after: IDriven | null = later.mark.ride >= 0
      ? { pull: carrier.acceleration, twist: carrier.twist, draws: NONE, strays: 0 }
      : drives(last, { place: upperSum(farthest, upperProduct(span, late)), turn: leaned, speed: late, turning: lateTurning });
    if (!prior || !after) return null;
    /** What a surface that bears the ball from now on may push it, over its mass. */
    const presses: number = later.mark.support >= 0 ? upperSum(after.pull, carrier.acceleration) : 0;
    const brake = braking?.(presses);
    const found: typeof assumed = [
      upperDiv(upperTotal(off, before.place, upperProduct(upperProduct(window, window), carrier.acceleration)), least),
      upperSum(prior.pull, slows(earlier.mark)),
      prior.twist,
      // It takes the part along its normal, and gives friction along itself, which also turns the ball and brakes its spin.
      upperTotal(Math.max(after.pull, presses), upperProduct(rubs, presses), brake?.speed ?? 0, slows(later.mark)),
      upperTotal(after.twist, upperDiv(upperProduct(2 * rubs, presses), share * radius * (1 - SPARE)), brake?.spin ?? 0),
    ];
    if (found.every((one, part) => one <= assumed[part]!)) {
      const travelled = upperTotal(before.place, upperProduct(window, upperSum(size(first, 7), away)),
        upperProduct(span, upperSum(size(last, 7), late)));
      if (!clearsWindow(given, first, second, from, to, travelled, solid, earlier.mark.passed)) return null;
      behind.find(({ way }) => way.end >= to)!.way.read(to, next, "left");
      /** What the given flight gains of its speed up to the end of the window. */
      const gained: readonly number[] = [7, 8, 9].map((axis) => next[axis]! - last[axis]!);
      const isFree: boolean = later.mark.support < 0 && later.mark.ride < 0 && later.mark.passed.length === 0;
      const result = {
        until: to,
        // A flat sliding impact can compare invariants at the nominal second.
        // The general speed and spin errors belong to the end of the window.
        supported: undefined as number | undefined,
        gap: {
          place: moved,
          turn: leaned,
          // In the air one pull acts on both, so only the seconds between both touches count, and what the pulls differ by.
          speed: isFree
            ? upperTotal(
              flung, upperProduct(window, size(after.draws)), upperProduct(span, after.strays), blur,
              size(gained.map((one, axis) => one - (to - second) * after.draws[axis]!)) * (1 + SPARE),
            )
            : upperSum(late, upperProduct(window, own.acceleration)),
          turning: upperSum(lateTurning, upperProduct(window, own.twist)),
          energy: Infinity,
        },
        most: Math.max(upperDiv(Math.max(farthest, moved), distance), upperDiv(leaned, angle)) * (1 + SPARE),
      };
      if (earlier.mark.passed.length > 0) return { ...result, grip: null };

      if (later.mark.support === solid && carrier === EVEN && response && response !== "sticks" &&
          given.surfaces(solid) === null &&
          (response.restitution === 0 || (low > 0 && again === 0))) {
        // Until the first loss of contact the offset of any convex solid has curvature
        // at most 1/r. The normal turns by at most travel/r after the impulse. Positive
        // load establishes contact for zero restitution. Otherwise 2 low / pullBehind
        // exceeds the window, so no second impulse has yet changed the outgoing speed.
        const fastest = upperSum(gone, late);
        const turn = upperSum(tilt, upperDiv(upperProduct(span, fastest), radius));
        const load = lowerSum(-AutoMovieGeometryVectorsOperations.dot(after.draws, normal), -upperTotal(
          after.strays, upperProduct(after.pull, turn), upperDiv(upperProduct(fastest, fastest), radius),
          upperProduct(SPARE, after.pull),
        ));
        if (load > 0) result.supported = to;
        if (response.friction === 0) return { ...result, grip: null };
      }

      // While the contact slides along d, its impulse leaves both q and s + μ(1 + 1/i) v_n d unchanged.
      // Compare these at the nominal impact time. In the time between the impacts only the difference
      // of the external accelerations contributes, since the common gravity cancels.
      if (!grips) {
        if (carrier !== EVEN || again > 0 || isSoft || other.rolling !== 0 || !response || response === "sticks" || passes)
          return { ...result, grip: null };
        const lean: number = readSliding(response) * (1 + 1 / share);
        const tangent: number = upperTotal(
          before.speed, upperProduct(window, upperSum(size(flat(prior.draws)), prior.strays)),
          upperProduct(radius, turning), leans, blur,
        );
        const leastSlip: number = lowerSum(size(slipping) * (1 - SPARE), -tangent);
        if (leastSlip <= upperProduct(lean * (1 + SPARE), upperSum(closing, astray) * (1 + hops))) return { ...result, grip: null };
        const direction: number = upperDiv(tangent, leastSlip);
        if (isFree) {
          // The normal impulse cannot turn the ball. Only the tangential impulse and the change of its lever do.
          const friction: number = readSliding(response);
          const impulse: number = upperProduct(
            friction * (1 + hops) * (1 + SPARE),
            upperSum(astray, upperProduct(upperSum(closing, astray), upperSum(direction, tilt))),
          );
          const spin: number = upperTotal(
            turning, upperDiv(upperSum(impulse, blur), share * radius * (1 - SPARE)),
            upperProduct(span, after.twist), upperProduct(window, own.twist),
          );
          const sideways: number = upperTotal(
            before.speed, upperProduct(window, upperSum(size(flat(prior.draws)), prior.strays)), impulse,
            upperProduct(tilt, upperTotal(goes, away, high)), blur,
          );
          const normalError: number = upperTotal(upperProduct(hops, astray), upperProduct(tilt, upperSum(gone, thrown)), blur);
          const movedBy: number = upperTotal(
            upperHypot3(sideways, normalError, 0), upperProduct(window, size(after.draws)), upperProduct(span, after.strays),
            size(gained.map((one, axis) => one - (to - second) * after.draws[axis]!)) * (1 + SPARE), blur,
          );
          return {
            ...result, grip: null,
            gap: { ...result.gap, speed: Math.min(result.gap.speed, movedBy), turning: Math.min(result.gap.turning, spin) },
          };
        }
        if (later.mark.support < 0) return { ...result, grip: null };
        const offset: number = upperTotal(
          size(prior.draws.map((one, axis) => one - after.draws[axis]!)), prior.strays, after.strays,
        );
        const change: number = upperProduct(window, offset);
        const velocity: number = upperTotal(before.speed, change, leans, blur);
        const spin: number = upperTotal(turning, upperProduct(window, after.twist), upperDiv(leans, radius));
        const slip: number = upperTotal(
          upperProduct(upperHypot3(1, lean, 0), velocity), upperProduct(radius, spin),
          upperProduct(lean, upperProduct(upperSum(closing, astray), direction)), blur,
        );
        return {
          ...result,
          until: second,
          grip: {
            combined: true,
            speed: upperDiv(upperSum(velocity, upperProduct(share * radius, spin)), (1 + share) * (1 - SPARE)),
            slip, spin, lift: upperTotal(upperProduct(hops, astray), upperProduct(window, after.pull), blur),
          },
        };
      }

      if (later.mark.support < 0) return { ...result, grip: null };
      /** What the slip gains in a second behind the touch, but for friction, which only takes from it. */
      const drawn: number = upperTotal(size(flat(after.draws)), after.strays, upperProduct(tilt, after.pull), upperProduct(radius, after.twist));
      const met: number = upperTotal(
        upperTotal(
          before.speed, upperProduct(window, upperTotal(size(flat(prior.draws)), prior.strays, upperProduct(tilt, prior.pull))), jolt,
        ) / (1 + share),
        upperProduct((share / (1 + share)) * radius, upperSum(turning, spins)),
        leans,
      );
      // The push ahead of the touch acts on a ball that rolls, by what presses it over the window.
      const slowed: number = upperProduct(
        other.rolling / (radius * (1 + share)), upperSum(upperProduct(span, presses), 2 * high),
      );
      const left: number = size(slipOf(next, readPassing(other, to, next)));
      const rises: number = AutoMovieGeometryVectorsOperations.dot(readPassing(other, to, next), normal);
      return {
        ...result,
        grip: {
          speed: upperTotal(met, upperProduct(span, drawn), size(flat(gained)), left, slowed, blur) * (1 + SPARE),
          slip: upperTotal(upperProduct(span, drawn), left, blur) * (1 + SPARE),
          spin: upperTotal(
            upperSum(turning, spins), upperProduct(tilt, upperTotal(size(first, 10), size(last, 10), whirled)),
            upperProduct(span, isSoft ? twistBehind : after.twist), upperProduct(window, own.twist), upperDiv(blur, radius),
          ),
          lift: upperTotal(
            Math.max(upperSum(high, -rises), upperSum(rises, -(again > 0 ? 0 : low)), 0),
            upperProduct(span, after.pull), upperProduct(tilt, upperSum(gone, thrown)), blur,
          ),
        },
      };
    }
    assumed = [
      Math.max(assumed[0], upperProduct(WIDER, found[0])),
      Math.max(assumed[1], upperProduct(WIDER, found[1])),
      Math.max(assumed[2], upperProduct(WIDER, found[2])),
      Math.max(assumed[3], upperProduct(WIDER, found[3])),
      Math.max(assumed[4], upperProduct(WIDER, found[4])),
    ];
  }
  return null;
}

/** What weight and forces do to the ball over the window. */
interface IDriven {
  /** Greatest changes of the speed and the turning. */
  readonly pull: number;
  readonly twist: number;

  /** The change of the speed at one second, and by how much it differs from that at most. */
  readonly draws: readonly number[];
  readonly strays: number;
}

/** Greatest changes of the speed and of the turning along movements. */
type IBend = Pick<AutoMoviePhysicsInfluencePreparing.IPace, "acceleration" | "twist">;

/** Bound how movements behind each other change their speed between two seconds, or `null` where they do not reach that far or are held. */
function bendOf(parts: readonly IFlightPart[], from: number, to: number): IBend | null {
  if (from < parts[0]!.way.start || to > parts[parts.length - 1]!.way.end) return null;
  let [acceleration, twist]: [number, number] = [0, 0];
  for (const { way, mark } of parts) {
    const [begin, end]: readonly [number, number] = [Math.max(way.start, from), Math.min(way.end, to)];
    if (begin >= end) continue;
    const pace: AutoMoviePhysicsInfluencePreparing.IPace | undefined = way.pace?.(begin, end);
    if (!pace || mark.holder >= 0) return null;
    [acceleration, twist] = [Math.max(acceleration, pace.acceleration), Math.max(twist, pace.twist)];
  }
  return { acceleration, twist };
}

/** Norm of the map `(x, y) -> (a x, b x + y)`, rounded up. */
function growthOf(a: number, b: number): number {
  const sum: number = a * a + b * b + 1;
  return Math.sqrt((sum + Math.sqrt(Math.max(0, sum * sum - 4 * a * a))) / 2) * (1 + SPARE);
}

/** Nothing about any axis. */
const NONE: readonly [number, number, number] = [0, 0, 0];

/** A solid that goes on evenly changes nothing against the ball. */
const EVEN: IFrameBound = { reach: 0, speed: 0, turning: 0, acceleration: 0, twist: 0 };
