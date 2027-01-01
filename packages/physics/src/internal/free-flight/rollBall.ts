import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactContact } from "../impact/IImpactContact";
import { prepareContact } from "../impact/prepareContact";
import { readSliding } from "../impact/readSliding";
import { solveTouch } from "../impact/solveTouch";
import { spanTouch } from "../impact/spanTouch";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundDepth } from "./boundDepth";
import { findSurfaceChange } from "./findSurfaceChange";
import { goesEvenly } from "./goesEvenly";
import { goesOnLine } from "./goesOnLine";
import { keepsFace } from "./keepsFace";
import { keepsForces } from "./keepsForces";
import { prepareArc } from "./prepareArc";
import { preparePatch } from "./preparePatch";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { readPull } from "./readPull";
import { rollOnLevel } from "./rollOnLevel";
import { staysOnSurface } from "./staysOnSurface";
import { tellStiff } from "./tellStiff";
import { writeRoot } from "./writeRoot";

/** Share of a step below which its end counts as that of the whole one. */
const WHOLE: number = 1 / 1024;

/** Share of the least step by which the first two tries lie beside an aim. Below a half, both are near enough for the cut. */
const ASIDE: number = 3 / 8;

/**
 * Move a ball for one step on a solid that bears it.
 *
 * The surface first ends what would press the ball into it. Friction against its slip turns the ball until the slip
 * is gone. From then on it rolls, and the push that lies ahead of the touch slows it until it rests. Within a
 * step each of these is one constant rate, so the step ends exactly where the kind changes, and on an even floor the
 * whole way is the known formula.
 *
 * Surface and direction are read anew in each step. So a slope, a round ground, an edge and a floor that moves are no
 * other cases, and a ball that is too fast for a crest flies off it.
 *
 * Over a round ground the push turns with the normal, so it acts along the mean of the normals at both ends. That turns
 * the speed and keeps its size, and the weight counts along the way in the middle of the step. At an edge between
 * two faces that rise towards each other the push is that of the second face, which takes the speed into it.
 *
 * A step that would go over an edge or off the surface ends just before that, within `WHOLE` of its length. So the
 * weight counts along the face on which the ball is, and the ball leaves where it is pressed no more.
 * A ridge or a slot that lies between the ends of a step ends it in the same way.
 *
 * Friction acts against the slip in the middle of the step, and the push ahead of the touch against the roll there. So the error of
 * a slip or a roll that turns falls with the square of the step.
 *
 * What slides or spins has the friction of a touch in motion. What keeps a roll has that of one at
 * rest, because the lowest point of a ball that rolls stands still. The push ahead of the touch counts once it rolls.
 *
 * A step is `exact` only where shorter ones are proved to give the same way: under forces that stay, on one flat face that turns
 * nowhere, with a friction that keeps its size and its direction, and with a turning about one axis. In all other cases whoever
 * takes the step has to estimate it.
 *
 * @param still Speed that counts as none, metres per second.
 * @param stood Normal and gap at the begin of the step, or `null` when they are not known.
 * @returns `null` when the ball leaves the surface.
 * @reference [pooltool](https://github.com/ekiefl/pooltool): the kinds of movement of a ball and their order
 */
export function rollBall(
  given: IFlightCase,
  solid: number,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
  patches: Map<number, (press: number) => number>,
  stood: Pick<IFlightTouch, "normal" | "gap" | "lower"> | null,
): IRolled | null {
  const { report, body, mass, solids, outside, distance, near } = given;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid];
  // Keep a change of support acceleration between steps. It can change both the
  // normal force and the instant at which sliding ends.
  const { times, repeats } = other.place;
  const { piece, pass: cycle, outside: held } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", repeats?.count);
  const knot = held ? times[0]! : AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, cycle);
  if (knot > start && knot < end) end = knot;
  const response = other.response as AutoMoviePhysicsImpact.IResponse;
  const radius: number = given.ball!;
  const sliding: number = readSliding(response);
  const shape: Float64Array = new Float64Array(15);
  body.read(start, shape);
  const inertia: number = (shape[6] + shape[7] + shape[8]) / 3;
  if (
    end - start > PICTURE &&
    shape[0] === 0 &&
    shape[1] === 0 &&
    shape[2] === 0
  ) {
    const level = rollOnLevel(
      given,
      solid,
      state,
      start,
      end,
      still,
      inertia,
      sliding,
    );
    if (level) return { kind: level.kind, way: level.way, stood: level.touch, exact: true, depth: 0, departs: level.departs };
  }
  const cached = patches.get(solid);
  const wide = cached ?? preparePatch(response, radius);
  if (!cached) patches.set(solid, wide);
  const frame: Float64Array = new Float64Array(FRAME);
  const begin: NonNullable<typeof stood> = stood ?? readGap(given, writeRoot(body, start, state, 1), solid, start);
  const first: ArrayLike<number> = begin.normal;

  /** Speed of the lowest point against the solid, and that of the solid there. */
  function pass(
    own: Float64Array,
    second: number,
    normal: readonly number[],
  ): { readonly slip: readonly number[]; readonly speed: readonly number[] } {
    const arm: readonly number[] = normal.map((one) => -radius * one);
    const spin: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(own.subarray(10, 13), arm);
    const at: Float64Array = own.slice();
    for (let axis: number = 0; axis < 3; ++axis) {
      at[axis] += arm[axis];
      at[7 + axis] += spin[axis];
    }
    const slip: readonly number[] = readPassing(other, second, at);
    return { slip, speed: slip.map((one, axis) => at[7 + axis] - one) };
  }

  /** Follow the forces alone over a step, and read how the surface bears the ball at its end. `null` when it does not. */
  function press(most: number): IPressed | null {
    if (!(start + most > start)) return null;
    const { length, pull, twist, stiffError } = readPull(given, state, start, most);
    const to: number = end - start - length < WHOLE * length
      ? end
      : start + length;
    const free: Float64Array = new Float64Array(STATE);
    const fall: IFlightWay = prepareArc({ state, start, end: to, pull, twist });
    fall.read(to, free);
    const touch: IFlightTouch = readGap(given, writeRoot(body, to, free, 1), solid, to);
    if (touch.gap === Infinity) return null;
    const after = pass(free, to, touch.normal);
    const closing: number = AutoMovieGeometryVectorsOperations.dot(after.slip, touch.normal);
    if (closing >= 0) return null;
    const change: readonly number[] = touch.normal.map((one, axis) => one - first[axis]!);
    const turns: boolean = AutoMovieGeometryVectorsOperations.dot(change, change) > Number.EPSILON;
    return {
      length, to, pull, stiffError, free, touch, after, closing, change, turns,
      even: !turns || bendsEvenly(fall, to, change),
    };
  }

  /**
   * Whether the normal turns over the whole step, as in a bowl, and not at one edge.
   *
   * Half of an even turn is done in the middle, and none or all of one at an edge. The limits lie half way between.
   */
  function bendsEvenly(fall: IFlightWay, to: number, change: readonly number[]): boolean {
    const middle: number = start + (to - start) / 2;
    const own: Float64Array = new Float64Array(STATE);
    fall.read(middle, own);
    const { gap, normal } = readGap(given, writeRoot(body, middle, own, 1), solid, middle);
    if (gap === Infinity) return false;
    const share: number = AutoMovieGeometryVectorsOperations.dot(normal.map((one, axis) => one - first[axis]!), change) / AutoMovieGeometryVectorsOperations.dot(change, change);
    return share > 1 / 4 && share < 3 / 4;
  }

  /** Take a step where the ball stays on the surface between its ends and, when that is asked, one surface bears it evenly. */
  function admit(pressed: IPressed | null, evenly: boolean): IJudged | null {
    if (!pressed || (evenly && !pressed.even)) return null;
    const roll: IRoll | null = attempt(pressed, null);
    const judged: IJudged | null = roll && judge(roll);
    return judged?.verdict === "leaves" ? null : judged;
  }

  /** Tell with a step whether it is proved that the ball stays on the surface between its ends. */
  function judge(roll: IRoll): IJudged {
    return { ...roll, verdict: staysOnSurface(given, solid, roll.way) };
  }

  /**
   * Tell what stays open of the step that is taken. Those that were only tried tell nothing.
   *
   * The shortest step is taken also where the ball is not proved to stay on the surface, so that it goes on. That is an error.
   */
  function tell({ way, verdict, rates, stiffError }: IJudged): void {
    tellStiff(report, start, way.end - start, stiffError);
    if (verdict === "leaves" && report.once(`unproved surface ${solid}`))
      report.tell(
        "undecided",
        [solid, start],
        "a step along a surface that is proved to keep to it within what counts as met",
        `Behind second ${start} the ball may go into a ridge of solid ${solid}, or over a slot in it, by more than what counts as met. Shorter steps than ${way.end - start} s are not tried.`,
        "Let the ball go more slowly, make the surface smoother, or allow a greater error.",
      );
    // A ball that rests goes over nothing.
    if (verdict === "open" && rates !== "still" && report.once(`open surface ${solid}`))
      report.tell(
        "undecided",
        [solid, start],
        "a surface that is proved to bear the ball between the ends of a step",
        `Behind second ${start} it is not proved that solid ${solid} has no ridge and no slot between the places at which it was read.`,
        "State the height of the ground more finely, give the solid a movement whose turning is known, or allow a greater error.",
        [],
        "warning",
      );
  }

  /**
   * Find the longest step up to `most` in which one surface bears the ball evenly.
   *
   * It ends before an edge, a ridge or a slot and before the ball leaves, so that none is moved by a part of a step.
   *
   * With an edge at the begin no step is even. A ball that runs into it faster than the forces drive it in a whole step
   * strikes it, and takes the push of that place in the shortest step, because the normal of a sharp edge turns as the ball
   * goes on. One that lies between two faces is pressed to both in turns, and takes the longest step in which it stays on them.
   *
   * On triangles `findSurfaceChange` tells near which second the step ends. Each step that is tried is checked by itself, so an
   * aim that misses costs tries and changes no result. The shortest one is checked too once it is taken.
   *
   * @returns `null` when the ball leaves at the begin.
   */
  function bear(most: number): IJudged | null {
    const whole: IPressed | null = press(most);
    const even: IJudged | null = admit(whole, true);
    if (even?.verdict === "stays") return even;
    // A step that rounding leaves without a length would never get the ball any further.
    const least: number = start + WHOLE * most > start ? WHOLE * most : most;
    const shortest: IPressed | null = least === most ? whole : press(least);
    // Without a surface bound, matching endpoints can hide a strike at the start. Keep the short
    // reading of the normal for that strike even when the longer step would only warn.
    const strikes: boolean = !!shortest && !shortest.even &&
      -AutoMovieGeometryVectorsOperations.dot(pass(state, start, shortest.touch.normal).slip, shortest.touch.normal) > most * AutoMovieGeometryVectorsOperations.norm(shortest.pull);
    if (even && !strikes) return even;
    const last: IRoll | null = attempt(shortest, null);
    if (!shortest || !last) return null;
    /** The steps that were admitted, each longer than those before it. */
    const held: IJudged[] = [];
    const isEdge: boolean = !shortest.even;
    if (isEdge) {
      if (strikes || !whole) return judge(last);
      const longest: IJudged | null = admit(whole, false);
      if (longest) return longest;
    }
    let [low, high]: [number, number] = [least, most];
    const seek = (length: number): void => {
      if (!(low < length && length < high)) return;
      const tried: IJudged | null = admit(press(length), !isEdge);
      if (tried) {
        held.push(tried);
        low = length;
      } else high = length;
    };
    // On a face the next one tells where the step ends. What is sought lies between two tries around that, which move
    // apart until it does.
    const aim: number | null = isEdge
      ? null
      : findSurfaceChange(given, solid, state, start, start + most, first, shortest.pull);
    if (aim !== null)
      for (let wide: number = ASIDE * least; wide > 0 && wide < most && (low === least || high === most); wide *= 4) {
        seek(aim - wide);
        seek(aim + wide);
      }
    while (high - low > least) {
      const middle: number = low + (high - low) / 2;
      if (!(low < middle && middle < high)) break;
      seek(middle);
    }
    return held[held.length - 1] ?? judge(last);
  }

  type Stop = "slip" | "roll" | "spin" | null;
  interface ITried {
    readonly length: number;
    readonly stops: Stop;
    readonly roll: IRoll | null;
  }
  const tried: ITried[] = [];
  /** @param stops Whether the slip or the roll ends with this step. */
  function attempt(
    pressed: IPressed | null,
    stops: Stop,
  ): IRoll | null {
    if (!pressed) return null;
    // Different bracket probes can shorten to the same force step. The
    // start, surface and initial state are fixed for this call. A forced
    // stop changes the equations and can only follow an ordinary step.
    for (const entry of tried)
      if (entry.length === pressed.length && entry.stops === stops) return entry.roll;
    given.work?.debit("attempts");
    if (tried.length || stops !== null) given.work?.debit("renewals");
    const roll = solve(pressed, stops);
    tried.push({ length: pressed.length, stops, roll });
    return roll;
  }

  function solve(pressed: IPressed, stops: Stop): IRoll | null {
    const { length, to, pull, stiffError, free, touch, after, closing, change, turns, even } = pressed;
    const { gap, normal } = touch;
    const [nVec, t1Vec, t2Vec] = spanTouch({
      x: normal[0],
      y: normal[1],
      z: normal[2],
    });
    const n: readonly [number, number, number] = [nVec.x, nVec.y, nVec.z];
    const t1: readonly [number, number, number] = [t1Vec.x, t1Vec.y, t1Vec.z];
    const t2: readonly [number, number, number] = [t2Vec.x, t2Vec.y, t2Vec.z];
    const flat = (one: ArrayLike<number>): readonly number[] => {
      const over: number = AutoMovieGeometryVectorsOperations.dot(one, n);
      return [0, 1, 2].map((axis) => one[axis] - over * n[axis]);
    };
    const before = pass(state, start, n);
    const slip: number[] = [...after.slip];
    const load: number = -mass * closing;
    readMoveFrame(other, to, frame, 0);
    const turned: number = AutoMovieGeometryVectorsOperations.dot(frame.subarray(15, 18), n);

    // A push along the mean of both normals ends the closing too, and adds this speed along the surface.
    const goes: readonly number[] = before.speed.map((one, axis) => state[7 + axis]! - one);
    const lean: number = 1 + AutoMovieGeometryVectorsOperations.dot(first, n);
    if (turns && lean > 1 && (even || AutoMovieGeometryVectorsOperations.dot(goes, change) > 0))
      for (let axis: number = 0; axis < 3; ++axis) {
        const along: number = -closing * ((first[axis]! + n[axis]!) / lean - n[axis]!);
        free[7 + axis]! += along;
        slip[axis]! += along;
      }

    // Friction ends the slip, or takes from it what it can, via the shared impact contact solver.
    const s1: number = AutoMovieGeometryVectorsOperations.dot(slip, t1);
    const s2: number = AutoMovieGeometryVectorsOperations.dot(slip, t2);
    const pace: number = Math.sqrt(s1 * s1 + s2 * s2);
    const slid: boolean = AutoMovieGeometryVectorsOperations.norm(flat(before.slip)) > still;
    const tangential: number = 1 / mass + (radius * radius) / inertia;
    const needed: number = pace / tangential;
    const coeff: number = slid ? sliding : response.friction;
    const slides: boolean = needed > coeff * load && stops !== "slip";
    if (
      slid &&
      !slides &&
      stops === null &&
      needed < (1 -
      WHOLE) * sliding * load
    )
      return attempt(press((length * needed) / (sliding * load)), "slip");
    const block: Float64Array = Float64Array.of(
      1 / mass,
      0,
      0,
      0,
      tangential,
      0,
      0,
      0,
      tangential,
    );
    const contact: IImpactContact = prepareContact(0, block, 0, {
      friction: stops === "slip" ? Infinity : coeff,
      restitution: 0,
      stated: response.stated,
    });
    const [pn, end1, end2] = solveTouch(contact, [closing, s1, s2], 0, null);
    let [pt1, pt2]: [number, number] = [end1, end2];
    if (slid && slides) {
      // Friction turns with the slip. That of the middle of the step leaves an error of its cube.
      const middle: readonly number[] | null = readMiddle(
        flat(before.slip),
        [0, 1, 2].map((axis) => (s1 + tangential * end1) * t1[axis] + (s2 + tangential * end2) * t2[axis]),
      );
      if (middle) {
        const push: number = Math.sqrt(end1 * end1 + end2 * end2);
        [pt1, pt2] = [-push * AutoMovieGeometryVectorsOperations.dot(middle, t1), -push * AutoMovieGeometryVectorsOperations.dot(middle, t2)];
      }
    }
    const speed: number[] = [0, 1, 2].map(
      (axis) => free[7 + axis] + (pn * n[axis] + pt1 * t1[axis] + pt2 * t2[axis]) / mass,
    );
    let spin: readonly number[] = flat(free.subarray(10, 13)).map(
      (one, axis) => one + (radius * (pt2 * t1[axis] - pt1 * t2[axis])) / inertia,
    );

    // The push ahead of the touch slows the roll. Slower than it takes in a step the ball rests.
    let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "slides";
    let stands: boolean = false;
    // Friction keeps its direction where the forces change the slip only along itself. A touch that lets go has the friction of
    // one at rest for the length of one step.
    let isSteady: boolean = slid
      ? sliding === 0 || goesOnLine(flat(before.slip), slip.map((one, axis) => one - closing * n[axis]!))
      : !slides || sliding === response.friction;
    if (!slides) {
      const went: readonly number[] = flat(goes);
      const began: number = AutoMovieGeometryVectorsOperations.norm(went);
      const roll: readonly number[] = flat(
        speed.map((one, axis) => one - after.speed[axis]),
      );
      const fast: number = AutoMovieGeometryVectorsOperations.norm(roll);
      // As long as the ball slips in the step it does not roll yet.
      const loss: number = slid ? 0 : (pn * other.rolling) / radius /
        (mass + inertia / (radius * radius));
      stands = stops === "roll" || fast <= loss;
      if (
        stands &&
          !slid &&
          began > still &&
          stops === null &&
          began < (1 -
          WHOLE) * (began - fast +
          loss)
      )
        return attempt(press((length * began) / (began - fast + loss)), "roll");
      if (!slid) kind = stands && began <= still ? "rests" : "rolls";
      // The push ahead of the touch acts against the roll, and turns with it.
      isSteady &&= loss === 0 || began <= still || goesOnLine(went, roll);
      const share: number = stands ? 0 : 1 - loss / fast;
      const middle: readonly number[] | null = stands || loss === 0 || began <= still
        ? null
        : readMiddle(went, roll.map((one) => share * one));
      const kept: readonly number[] = roll.map((one, axis) => (middle ? one - loss * middle[axis]! : share * one));
      for (let axis: number = 0; axis < 3; ++axis)
        speed[axis] += kept[axis] - roll[axis];
      spin = AutoMovieGeometryVectorsOperations.cross(n, kept).map((one) => one / radius);
    }

    // A touch with a known firmness is a disk, whose friction brakes a spin about the normal.
    const about: number = AutoMovieGeometryVectorsOperations.dot(free.subarray(10, 13), n) - turned;
    const brake: number = ((2 /
      3) *
      sliding *
      pn *
      wide(pn / length)) /
      inertia;
    if (kind === "rests" && Math.abs(about) * radius > still) {
      kind = "spins";
      if (stops === null && Math.abs(about) < (1 - WHOLE) * brake)
        return attempt(press((length * Math.abs(about)) / brake), "spin");
    }
    // A spin that ends while the ball goes on leaves its brake for a part of the step only.
    isSteady &&= stops === "spin" || Math.abs(about) * radius <= still || Math.abs(about) >= (1 - WHOLE) * brake;
    const left: number = stops === "spin"
      ? 0
      : Math.sign(about) * Math.max(0, Math.abs(about) - brake);
    const last: Float64Array = Float64Array.of(
      ...speed,
      ...spin.map((one, axis) => one + (turned + left) * n[axis]),
    );
    // An arc gives the attitude of a turning about one axis only, forwards or back.
    const [turning, later]: readonly [readonly number[], readonly number[]] = [[...state.subarray(10, 13)], [...last.subarray(3, 6)]];
    // Removing normal speed over this step changes the impulse per second as the step changes.
    // A small hop can be below the distance tolerance without being an
    // exact rest. Allow only rounding of the projection in the formula.
    isSteady &&= Math.abs(AutoMovieGeometryVectorsOperations.dot(goes, first)) <=
      SPARE * AutoMovieGeometryVectorsOperations.norm(goes);
    isSteady &&= goesOnLine(turning, later) || goesOnLine(turning, later.map((one) => -one));

    // Where nothing changes any more one step holds all that is left.
    if (
      stands && (kind === "rests" ||
        (kind === "spins" &&
        brake === 0)) && !outside && Math.abs(gap) <= near && AutoMovieGeometryVectorsOperations.norm(state.subarray(7, 10)) === 0
      && standsWithin(other, start, end)
    )
      return {
        kind,
        stood: touch,
        stiffError,
        drawn: AutoMovieGeometryVectorsOperations.norm(pull),
        rates: "still",
        way: prepareArc({ state, start, end, pull: [0, 0, 0], twist: [0, 0, 0] }),
      };
    const seconds: number = to - start;
    // The speeds at both ends give the way. What it still misses of the surface is laid under it.
    const reached: readonly number[] = [0, 1, 2].map(
      (axis) => state[axis] + (seconds * (state[7 + axis] + last[axis])) / 2 - free[axis],
    );
    const miss: number = -(gap + AutoMovieGeometryVectorsOperations.dot(reached, n));
    const rate = (at: number): readonly [number, number, number] => [0, 1, 2].map(
      (axis) => (last[at + axis] - state[7 + at + axis]) / seconds,
    ) as unknown as readonly [number, number, number];
    return {
      kind,
      // The end is laid on the plane of the touch.
      stood: { normal, gap: 0 },
      stiffError,
      drawn: AutoMovieGeometryVectorsOperations.norm(pull),
      rates: isSteady && !turns && goesEvenly(other, start, to) ? "even" : "mean",
      way: prepareArc({
        state,
        start,
        end: to,
        pull: rate(0),
        twist: rate(3),
        shift: [miss * n[0], miss * n[1], miss * n[2]],
      }),
    };
  }
  const taken: IJudged | null = bear(Math.min((given.fineness ?? 1) * PICTURE, end - start));
  if (!taken) return null;
  tell(taken);
  const { kind, way, stood: next, verdict, rates, drawn } = taken;
  // Over the whole flight, which lasts `distance / still`, a normal that is off by this angle moves the ball by `distance`.
  const slope: number = (2 * still * still) / (distance * drawn);
  const exact: boolean = rates === "still" ||
    (rates === "even" && verdict !== "leaves" && keepsForces(given, way) && keepsFace(given, solid, way, next.normal, slope));
  return {
    kind,
    way,
    stood: next,
    exact,
    // Along triangles the depth is part of the verdict.
    depth: exact || given.surfaces(solid) !== null ? 0 : boundDepth(given, solid, way, begin, next.normal),
  };
}

/**
 * Give the unit direction of a speed in the middle of a step, or `null` where that of its end counts.
 *
 * On a line both are the same, and a speed that turns back has no direction in between.
 */
function readMiddle(first: readonly number[], last: readonly number[]): readonly number[] | null {
  if (AutoMovieGeometryVectorsOperations.dot(first, last) <= 0 || goesOnLine(first, last)) return null;
  const both: readonly number[] = first.map((one, axis) => one + last[axis]!);
  const size: number = AutoMovieGeometryVectorsOperations.norm(both);
  return both.map((one) => one / size);
}

/** Where the forces alone lead over a step, pressed to the surface at its end. */
interface IPressed {
  readonly length: number;
  readonly to: number;

  /** What the forces alone give, metres per second squared. */
  readonly pull: readonly number[];

  /** Metres that a force which changes too much leaves open, else 0. */
  readonly stiffError: number;

  /** The state at the end, before the surface answers. */
  readonly free: Float64Array;
  readonly touch: IFlightTouch;

  /** Speed of the lowest point against the solid at the end, and that of the solid there. */
  readonly after: { readonly slip: readonly number[]; readonly speed: readonly number[] };

  /** Speed along the normal at the end, below 0. */
  readonly closing: number;

  /** By what the normal changes over the step, and whether that is more than rounding. */
  readonly change: readonly number[];
  readonly turns: boolean;

  /** Whether it turns over the whole step, or not at all. */
  readonly even: boolean;
}

/** One step of a ball on a surface, as it is given. */
interface IRolled {
  readonly way: IFlightWay;
  readonly kind: AutoMoviePhysicsFlight.IStretch["kind"];

  /** The support ends at the end of this way if nothing interrupts it first. */
  readonly departs?: boolean | undefined;

  /** Whether shorter steps are proved to give the same way. */
  readonly exact: boolean;

  /** Metres by which it may cut into a convex solid at most, 0 for a step that is exact and for triangles. Infinity where nothing bounds it. */
  readonly depth: number;

  /** How it lies at the end of the step. */
  readonly stood: Pick<IFlightTouch, "normal" | "gap" | "lower">;
}

/** One step that is tried. */
interface IRoll extends Pick<IPressed, "stiffError">, Pick<IRolled, "way" | "kind" | "stood"> {
  /**
   * Whether the ball rests up to the end, or each of its rates is one `even` constant whatever the length of the step, as long as the
   * forces and the normal stay. Else it goes on with their `mean`.
   */
  readonly rates: "still" | "even" | "mean";

  /** Size of what the forces alone give, metres per second squared. */
  readonly drawn: number;
}

/** One that is compared with the triangles between its ends. */
interface IJudged extends IRoll {
  readonly verdict: ReturnType<typeof staysOnSurface>;
}
