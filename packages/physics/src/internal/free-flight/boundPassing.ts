import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { IDLE } from "./IDLE";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightPart } from "./IFlightPart";
import type { IMiss } from "./IMiss";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { boundMiss } from "./boundMiss";
import { boundSlip } from "./boundSlip";
import { driveCarrier } from "./driveCarrier";
import { holdsLimits } from "./holdsLimits";
import { readCarrierPull } from "./readCarrierPull";
import { readPassing } from "./readPassing";
import { upperTotal } from "./upperTotal";

/**
 * Bound how far a ball that goes through solids is away from the way that their resistances give.
 *
 * Each solid pushes against the speed `u` of the centre through it with its whole resistance. For solids that translate together the
 * law is `u' = a - c u / |u|` with the sum `c` of what they take, and a body at rest stays as long as `c` is no less than the pull `a`.
 * That is the law of a slip with dry friction, so two such speeds never go away from each other by the resistance, and `boundSlip`
 * bounds the error.
 *
 * The turning goes on until the body is held. One that is held a little earlier or later turns by that time its turning more or less.
 *
 * @param given The case with the steps of the flight, of a ball about its root with one inertia.
 * @param run The movements within the same solids behind each other, with what holds for each.
 * @param since Second from which on both are compared, within the first movement.
 * @param before What both are apart then.
 * @returns What they are apart at the end, and the greatest error of the root at any second, as a multiple of `distance` or `angle`.
 *   `null` where nothing is proved: where a solid turns, or goes at another speed than the others, where the axis of the turning is
 *   itself turned, where forces beside the weight have no bound, where they may outweigh the hold, and where they loosen it later.
 */
export function boundPassing(
  given: IFlightCase,
  run: readonly IFlightPart[],
  since: number,
  before: IDrift,
): { readonly gap: IDrift; readonly most: number } | null {
  const { body, mass, solids, distance, angle } = given;
  const { outside, passed, sway } = run[0]!.mark;
  const ties = outside?.limits.filter(({ type }) => type === "parts");
  const end: number = run[run.length - 1]!.way.end;
  if (sway?.some((one) => one !== 0)) return null;
  if (passed.length === 0) return null;
  const carrier = readCarrierPull(given, solids[passed[0]!]!, since, end);
  if (!carrier) return null;
  for (let index: number = 1; index < passed.length; ++index) {
    const other = readCarrierPull(given, solids[passed[index]!]!, since, end);
    if (!other || other.gain.some((one, axis) => one !== carrier.gain[axis] ||
        other.jerk?.[axis] !== carrier.jerk?.[axis])) return null;
  }
  const [state, next]: readonly [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  run[0]!.way.read(since, state, "right");
  const speeds: readonly (readonly number[])[] = passed.map((solid) =>
    readPassing(solids[solid]!, since, state).map((one, axis) => state[7 + axis]! - one));
  const carried: readonly number[] = speeds[0]!;
  if (speeds.some((one) => one.some((speed, axis) => speed !== carried[axis]))) return null;
  const rubs: number = passed.reduce((sum, solid) => sum + solids[solid]!.resists! / mass, 0);
  const shape: Float64Array = new Float64Array(15);
  body.read(since, shape);
  const inertia: number = (shape[6]! + shape[7]! + shape[8]!) / 3;
  const idle: number = (IDLE * distance) / (end - since);
  const through = (own: Float64Array, second: number): readonly number[] =>
    carried.map((one, axis) => own[7 + axis]! - one -
      (second - since) * (carrier.gain[axis]! + (second - since) * (carrier.jerk?.[axis] ?? 0) / 2));

  let { place, turn, speed: slipped, turning: spun }: IDrift = before;
  let most: number = 0;
  let isHeld: boolean = false;
  let left: Float64Array | null = null;
  for (const { way, mark: { holder } } of run) {
    const from: number = Math.max(way.start, since);
    const to: number = way.end;
    if (from >= to) continue;
    if (isHeld && holder < 0) return null;
    // The instant of locking the spin is uncertain. The limit can depend on that spin.
    if (holder >= 0 && ties?.length) return null;
    const length: number = to - from;
    const drive: IFlightDrive | null = driveCarrier(carrier, since, inertia, outside, way, from, to);
    if (!drive || outside?.pushes.some(({ second }) => second === to)) return null;
    way.read(from, state, "right");
    way.read(to, next, "left");
    const { pulls, twists, pulling, twisting } = drive;
    // A held centre moves with the material. Otherwise its relative velocity is quadratic.
    const bow: number = carrier.jerk && holder < 0
      ? upperProduct(upperHypot3(...carrier.jerk), upperProduct(length, length)) / 8
      : 0;
    if (left) {
      // A hold takes the last rest of the speed at once.
      const jump: readonly number[] = [7, 8, 9].map((axis) => state[axis]! - left![axis]!);
      slipped = upperSum(slipped, upperHypot3(jump[0]!, jump[1]!, jump[2]!));
    }
    if (holder >= 0 && !isHeld) {
      const own: Float64Array = left ?? state;
      const spin: number = upperSum(upperHypot3(own[10]!, own[11]!, own[12]!), spun);
      const rest: number = lowerSum(rubs * (1 - SPARE), -pulling.terms[0]!);
      if (spin > 0) {
        if (rest <= 0) return null;
        turn = upperSum(turn, upperProduct(upperDiv(slipped, rest), spin));
      }
      [isHeld, spun] = [true, 0];
    }
    const about: IMiss = boundMiss({
      length,
      gained: [10, 11, 12].map((axis) => (isHeld ? 0 : next[axis]! - state[axis]!)),
      begins: isHeld ? NONE : twists[0],
      ends: isHeld ? NONE : twists[1],
      change: isHeld ? STAYS : twisting,
      blur: upperProduct(SPARE, upperSum(upperHypot3(state[10]!, state[11]!, state[12]!), upperHypot3(next[10]!, next[11]!, next[12]!))),
    });
    const [x, y, z]: readonly number[] = AutoMovieGeometryVectorsOperations.cross(
      [state[10]!, state[11]!, state[12]!],
      [next[10]! - state[10]!, next[11]! - state[11]!, next[12]! - state[12]!],
    );
    const astray: number = (length * length * upperHypot3(x!, y!, z!)) / 12;
    /** Widths of the errors that are assumed over the step. They hold when what follows from them is no greater. */
    let [speed, turning]: [number, number] = [upperProduct(WIDER, slipped), upperProduct(WIDER, upperSum(spun, about.most))];
    let found: { readonly slip: ReturnType<typeof boundSlip>; readonly spin: number } | null = null;
    for (let round: number = 0; !found && round < TRIES; ++round) {
      const apart = {
        place: upperSum(place, upperProduct(length, upperSum(speed, bow))),
        turn: upperTotal(turn, upperProduct(length, turning), astray),
        speed: upperSum(speed, bow),
        turning,
      };
      const { pull, twist }: ReturnType<IFlightDrive["vary"]> = drive.vary(apart);
      const slip: ReturnType<typeof boundSlip> = boundSlip({
        first: through(state, from), last: through(next, to), length, draws: pulls[0], rubs, idle, before: slipped,
        forces: outside || carrier.jerk ? { draws: pulls[1], rubs, change: pulling, lean: 0, strays: pull, slack: 0 } : undefined,
      });
      if (slip.most === Infinity) return null;
      const spin: number = isHeld ? 0 : upperProduct(length, twist);
      const spins: number = upperTotal(spun, about.most, spin);
      if (!outside || (slip.most <= speed && spins <= turning)) {
        if (ties?.length && !holdsLimits(ties, { way, from, to, apart })) return null;
        [speed, turning] = [slip.most, spins];
        found = { slip, spin };
      } else [speed, turning] = [
        Math.max(speed, upperProduct(WIDER, slip.most)),
        Math.max(turning, upperProduct(WIDER, spins)),
      ];
    }
    if (!found) return null;
    place = upperTotal(place, found.slip.way, upperProduct(length, bow));
    turn = upperTotal(turn, upperProduct(length, turning), astray);
    slipped = found.slip.last;
    spun = upperTotal(spun, about.last, found.spin);
    most = Math.max(most, upperDiv(place, distance), upperDiv(turn, angle));
    left = next.slice();
  }
  return { gap: { place, turn, speed: slipped, turning: spun, energy: Infinity }, most: most * (1 + SPARE) };
}

/** Nothing changes the turning of a body that is held. */
const NONE: readonly [number, number, number] = [0, 0, 0];
const STAYS: IFlightDrive["twisting"] = { terms: NONE, rest: 0 };
