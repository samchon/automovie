import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { readSliding } from "../impact/readSliding";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightGrip } from "./IFlightGrip";
import type { IFlightHops } from "./IFlightHops";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import type { IMiss } from "./IMiss";
import { IDLE } from "./IDLE";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { boundFace } from "./boundFace";
import { boundHops } from "./boundHops";
import { boundMiss } from "./boundMiss";
import { boundSlip } from "./boundSlip";
import { driveCarrier } from "./driveCarrier";
import { holdsLimits } from "./holdsLimits";
import { preparePatch } from "./preparePatch";
import { joinsCarrier } from "./joinsCarrier";
import { readCarrierPull } from "./readCarrierPull";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { upperTotal } from "./upperTotal";

/**
 * Bound how far a ball that slides and rolls along one flat face is away from the way that dry friction gives.
 *
 * On a face that turns nowhere the movement splits into three parts that act on each other by the load alone. With the
 * share `i = I / (m r²)` of the inertia, the pull `a` of weight and forces, the change `m` of the turning by the forces and the way
 * `-r n` from the centre to the touch they are
 *
 * - the slip of the lowest point, against which friction acts, `s' = a + m x (-r n) - μ (1 + 1 / i) (-a · n) s / |s|`,
 * - `q = v - s i / (1 + i)`, which friction does not change, so `q' = a / (1 + i) - (m x (-r n)) i / (1 + i)`. Once the ball rolls, the push at the
 *   lever `b` ahead of the touch takes `b / (r (1 + i)) (-a · n)` along `q` from it,
 * - the spin about the normal, which the friction of the disk under the ball brakes at one rate until it is gone.
 *
 * Dry friction only brings two slips, two rolls and two spins nearer to each other. So the error of each part is the sum of what its steps
 * miss of its law, which `boundSlip` bounds, and of how far the forces differ between both. A ball that slides in one flight and rolls in the
 * other obeys the same laws in both, as long as a face that is too steep to hold it is met by a slip above its error alone. The push ahead of
 * the touch then begins in one of them earlier, by the error of the slip over the least rate at which friction ends it.
 *
 * A ball that comes from a touch may still hop a little, while the given one lies. `boundHops` bounds that.
 *
 * @param given The case with the steps of the flight.
 * @param outside What acts beside the weight along the run.
 * @param solid Number of the solid.
 * @param run The movements along it behind each other.
 * @param since Second from which on both are compared, within the first movement.
 * @param before What both are apart then.
 * @param grip The same by parts right behind a touch that ended the slip of both, else `null`.
 * @returns What they are apart at the end, and the greatest error of the root at any second, as a multiple of `distance` or `angle`.
 *   `null` where the solid turns or changes piece, its face may end, the load may vanish or the forces have no bound.
 */
export function boundGlide(
  given: IFlightCase,
  outside: IFlightCase["outside"],
  solid: number,
  run: readonly IFlightWay[],
  since: number,
  before: IDrift,
  grip: IFlightGrip | null,
): { readonly gap: IDrift; readonly most: number } | null {
  const { body, mass, solids, ball: radius, distance, angle } = given;
  if (radius === null) return null;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid]!;
  const { response, rolling } = other;
  const [start, end]: readonly [number, number] = [run[0]!.start, run[run.length - 1]!.end];
  if (response === null || response === "sticks") return null;
  const carrier = readCarrierPull(given, other, start, end);
  if (!carrier) {
    // Split only established contact. A hop can span a change of load and needs
    // a common bound on both pieces before the same separation would be valid.
    if (response.restitution !== 0 || grip) return null;
    const cuts = listFrameSeconds(other.place, start, end).filter((at, i, all) =>
      at > start && at < end && at !== all[i - 1]);
    if (!cuts.length) return null;
    let gap = before, most = 0, index = 0;
    for (const stop of [...cuts, end]) {
      const first = index;
      while (index < run.length && run[index]!.end <= stop) ++index;
      if (first === index || run[index - 1]!.end !== stop || (stop < end && !joinsCarrier(other.place, stop))) return null;
      const part = boundGlide(given, outside, solid, run.slice(first, index), Math.max(since, run[first]!.start), gap, null);
      if (!part) return null;
      gap = part.gap;
      most = Math.max(most, part.most);
    }
    return { gap, most };
  }
  const { gain, jerk } = carrier;
  const changing: boolean = outside !== null || jerk !== null;
  const { restitution } = response;
  const ties = outside?.limits.filter(({ type }) => type === "parts");
  const spans: AutoMoviePhysicsInfluencePreparing.IApart[] = [];
  const shape: Float64Array = new Float64Array(15);
  body.read(since, shape);

  const [state, next]: readonly [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  run[0]!.read(since, state, "right");
  const { normal, gap }: IFlightTouch = readGap(given, state, solid, since);
  const against: readonly number[] = readPassing(other, since, state);
  /** Speed of the solid at the start of the run. */
  const gained = (second: number, axis: number): number =>
    (second - start) * (gain[axis]! + (second - start) * (jerk?.[axis] ?? 0) / 2);
  const carried: readonly number[] = against.map((one, axis) => state[7 + axis]! - one - gained(since, axis));
  const relative = (own: Float64Array, second: number): readonly number[] =>
    carried.map((one, axis) => own[7 + axis]! - one - gained(second, axis));
  /** Speed against it along the normal. */
  const leaves: number = AutoMovieGeometryVectorsOperations.dot(against, normal);
  const idle: number = (IDLE * distance) / (end - since);
  // What closes at the begin gives one more push, which belongs to no step.
  if (gap === Infinity || leaves < -idle) return null;

  const inertia: number = (shape[6]! + shape[7]! + shape[8]!) / 3;
  const share: number = inertia / (mass * radius * radius);
  /** Share of a slip that a friction leaves in the speed of the centre. */
  const kept: number = share / (1 + share);
  const flat = (one: ArrayLike<number>): readonly number[] => {
    const over: number = AutoMovieGeometryVectorsOperations.dot(one, normal);
    return [0, 1, 2].map((axis) => one[axis]! - over * normal[axis]!);
  };
  /** Speed that a turning gives to the lowest point. */
  const lowest = (turning: ArrayLike<number>): readonly number[] => AutoMovieGeometryVectorsOperations.cross(
    [turning[0]!, turning[1]!, turning[2]!],
    [-radius * normal[0], -radius * normal[1], -radius * normal[2]],
  );
  const slipOf = (own: Float64Array, second: number): readonly number[] => {
    const spin: readonly number[] = lowest(own.subarray(10, 13));
    return flat(relative(own, second).map((one, axis) => one + spin[axis]!));
  };
  const sliding: number = readSliding(response);
  /** Friction on the slip, and what slows a roll, for each unit of the pull into the face. */
  const [lean, slows]: readonly [number, number] = [sliding * (1 + 1 / share), rolling / (radius * (1 + share))];
  const patch = preparePatch(response, radius);

  /** The movements with what drives the ball along them. */
  const steps: IGlideStep[] = [];
  for (const way of run) {
    const [from, to]: readonly [number, number] = [Math.max(way.start, since), way.end];
    if (from >= to) continue;
    const drive: IFlightDrive | null = driveCarrier(carrier, start, inertia, outside, way, from, to);
    if (!drive || outside?.pushes.some(({ second }) => second === to)) return null;
    const { pulls, twists, pulling, twisting } = drive;
    const levers: readonly (readonly number[])[] = twists.map(lowest);
    const change: AutoMoviePhysicsInfluencePreparing.IChange = join(pulling, 1, twisting, radius);
    steps.push({
      way, from, to, drive, levers, change,
      pressed: pulls.map((pull) => -AutoMovieGeometryVectorsOperations.dot(pull, normal)),
      draws: pulls.map((pull, side) => flat(pull).map((one, axis) => one + levers[side]![axis]!)),
      wanders: upperTotal(upperProduct(to - from, change.terms[1]!), change.rest, change.rest),
    });
  }
  /** Errors of the slip and of the speed along the normal at the begin. */
  const [began, lift]: readonly [number, number] = grip
    ? [grip.slip, grip.lift]
    : [upperSum(before.speed, upperProduct(radius, before.turning)), before.speed];
  const hops: IGlideHops | null = leaves > idle || (restitution > 0 && lift > 0) ? settle() : LIES;
  if (!hops) return null;
  /** Second from which on the true ball lies. */
  const lies: number = hops === LIES ? since : upperSum(since, hops.lasts);

  /** Metres between both along the normal. The true way lies on the face, and the given one within its first gap of that. */
  const beside: number = upperSum(Math.abs(gap), Math.max(distance, hops.rises));
  /** Greatest errors of the place and of the attitude, and those of the slip, of what friction leaves and of the spin. */
  let place: number = upperSum(before.place, upperProduct(kept, hops.way));
  let turn: number = upperSum(before.turn, upperDiv(hops.way, (1 + share) * radius * (1 - SPARE)));
  let slipped: number = upperSum(began, hops.slipped);
  // A ball that hops is slowed by no push ahead of the touch.
  let rolled: number = upperSum(
    grip?.speed ?? upperSum(before.speed, upperProduct(kept, began)),
    hops === LIES ? 0 : upperProduct(slows, upperSum(upperProduct(steps[0]!.drive.pulling.terms[0]!, hops.lasts), hops.speed)),
  );
  let spun: number = grip?.spin ?? before.turning;
  /** Whether the given ball rolls. */
  let isRolling: boolean = false;
  /** Greatest change of the slip by all that depends on the normal, metres per second squared. */
  let hardest: number = 0;
  for (const [index, { way, from, to, drive, levers, change, pressed, draws, wanders }] of steps.entries()) {
    const length: number = to - from;
    way.read(from, state, "right");
    way.read(to, next, "left");
    if (index === 0 && leaves > idle) {
      // The given ball lies down over this step.
      if (Math.abs(AutoMovieGeometryVectorsOperations.dot(relative(next, to), normal)) > idle) return null;
      for (let axis: number = 0; axis < 3; ++axis) state[7 + axis]! -= leaves * normal[axis]!;
    }
    const { twists, pulling, twisting } = drive;
    const braking = (press: number, side?: "lower" | "upper"): number => {
      const load: number = mass * press;
      return ((2 / 3) * sliding * load * patch(load, side)) / inertia;
    };
    const brake: number = braking(pressed[0]!);
    const rubs: readonly number[] = pressed.map((one) => lean * one);
    const [own, last]: readonly [readonly number[], readonly number[]] = [slipOf(state, from), slipOf(next, to)];
    const first: readonly number[] = index === 0 ? own.map((one, axis) => one + hops.raise[axis]!) : own;
    const slides: boolean = AutoMovieGeometryVectorsOperations.norm(first) > idle;
    const rolls: boolean = rolling > 0 && !slides && AutoMovieGeometryVectorsOperations.norm(last) <= idle;

    const sizes: number = upperTotal(
      upperHypot3(state[7]!, state[8]!, state[9]!), upperHypot3(next[7]!, next[8]!, next[9]!),
      upperProduct(radius, upperTotal(upperHypot3(state[10]!, state[11]!, state[12]!), upperHypot3(next[10]!, next[11]!, next[12]!))),
    );
    const rounded: number = upperProduct(2 * SPARE, sizes);
    // Slip and roll use the chord between relative endpoint speeds. The carrier's
    // quadratic speed differs by at most |jerk| h²/8. An eased shift adds its own rate.
    const bow: number = jerk ? upperSum(
      upperProduct(upperHypot3(...jerk), upperProduct(length, length)) / 8,
      way.extraSpeed?.(0) ?? 0,
    ) : 0;
    /** What friction leaves of the speed against the solid, and what changes it. */
    const [roll, later]: readonly (readonly number[])[] = [[state, own, from] as const, [next, last, to] as const].map(([one, slip, at]) =>
      flat(relative(one, at)).map((speed, axis) => speed - kept * slip[axis]!));
    const [begins, ends]: readonly (readonly number[])[] = drive.pulls.map((pull, side) =>
      flat(pull).map((one, axis) => one / (1 + share) - kept * levers[side]![axis]!));
    const eased: AutoMoviePhysicsInfluencePreparing.IChange = join(pulling, 1 / (1 + share), twisting, kept * radius);
    const through: IMiss = boundMiss({
      length, gained: later!.map((one, axis) => one - roll![axis]!), begins: begins!, ends: ends!, change: eased, blur: rounded,
    });
    const [spin, left]: readonly [number, number] = [AutoMovieGeometryVectorsOperations.dot(state.subarray(10, 13), normal), AutoMovieGeometryVectorsOperations.dot(next.subarray(10, 13), normal)];
    // The law brakes it evenly, and ends that in between where the step goes evenly to 0.
    const braked: number = Math.sign(spin) * Math.max(0, Math.abs(spin) - length * brake);
    const ended: number = brake > 0 && braked === 0 ? Math.abs(spin) : 0;
    const about: IMiss = boundMiss({
      length,
      gained: [left - braked, 0, 0],
      begins: [AutoMovieGeometryVectorsOperations.dot(twists[0], normal), 0, 0],
      ends: [AutoMovieGeometryVectorsOperations.dot(twists[1], normal), 0, 0],
      change: twisting,
      blur: rounded / radius,
    });
    // An arc leaves the turning that it states where the axis turns, by at most this over the whole step.
    const [x, y, z]: readonly number[] = AutoMovieGeometryVectorsOperations.cross(
      [state[10]!, state[11]!, state[12]!],
      [next[10]! - state[10]!, next[11]! - state[11]!, next[12]! - state[12]!],
    );
    const astray: number = (length * length * upperHypot3(x!, y!, z!)) / 12;

    /** Speeds that the true ball has beside one that lies, along the normal and by its slip. */
    const [hopping, skids]: readonly [number, number] = from < lies ? [hops.speed, hops.slip] : [0, 0];
    /** Widths of the errors that are assumed over the step. They hold when what follows from them is no greater. */
    let widths: readonly [number, number, number] = [
      upperProduct(WIDER, slipped), upperProduct(WIDER, upperSum(rolled, through.most)), upperProduct(WIDER, upperSum(spun, about.most)),
    ];
    let found: IGlided | null = null;
    for (let round: number = 0; !found && round < TRIES; ++round) {
      const apart = {
        place: upperTotal(place, beside, upperProduct(length, upperSum(speedOf(widths[0], widths[1]), bow))),
        turn: upperTotal(turn, upperProduct(length, turningOf(...widths)), astray),
        speed: upperTotal(speedOf(upperSum(widths[0], skids), widths[1]), hopping, bow),
        turning: turningOf(upperSum(widths[0], skids), widths[1], widths[2]),
      };
      const { pull, twist }: ReturnType<IFlightDrive["vary"]> = drive.vary(apart);
      const lever: number = upperProduct(radius, twist);
      // The friction follows the load.
      const [strays, slack]: readonly [number, number] = [upperSum(pull, lever), upperProduct(lean, pull)];
      // What was taken for the hops has to hold.
      if (from < lies && strays > hops.strays) return null;
      if (lowerSum(Math.min(pressed[0]!, pressed[1]!), -upperSum(wanders, pull)) <= 0) return null;
      const slip: ReturnType<typeof boundSlip> = boundSlip({
        first, last, length, draws: draws[0]!, rubs: rubs[0]!, idle, before: slipped,
        forces: changing ? { draws: draws[1]!, rubs: rubs[1]!, change, lean, strays, slack } : undefined,
      });
      /** Least rate at which friction ends a slip. */
      const ending: number = lowerSum(
        rubs[0]! * (1 - SPARE),
        -upperTotal(upperProduct(lean, wanders), slack, upperHypot3(draws[0]![0]!, draws[0]![1]!, draws[0]![2]!), wanders, strays),
      );
      // Only a slip above its error slides in both flights where nothing holds it.
      const isEither: boolean = slip.most >= slip.room;
      if (slip.most === Infinity || (ending < 0 && isEither)) return null;
      /** Seconds by which one of both rolls longer in this step than the other. */
      let earlier: number = 0;
      if (rolling > 0 && slides && isEither) earlier = upperDiv(slip.most, ending);
      else if (rolling > 0 && !slides && !isRolling) earlier = upperDiv(slipped, ending);
      const loses: number = upperTotal(
        upperProduct(length, upperSum(pull / (1 + share), upperProduct(kept, lever))),
        upperProduct(upperProduct(slows, upperTotal(pulling.terms[0]!, pull)), earlier),
      );
      const slowed: ReturnType<typeof boundSlip> | null = rolls
        ? boundSlip({
          first: roll!, last: later!, length, draws: begins!, rubs: slows * pressed[0]!, idle, before: rolled,
          forces: changing
            ? {
              draws: ends!, rubs: slows * pressed[1]!, change: eased, lean: slows,
              strays: upperSum(pull / (1 + share), upperProduct(kept, lever)), slack: upperProduct(slows, pull),
            }
            : undefined,
        })
        : null;
      if (slowed?.most === Infinity) return null;
      // Pressure and area are nondecreasing with depth, including at a pressure plateau.
      // Thus both measured and elastic patch radii are nondecreasing with load. Compare the true spin
      // with constant braking down to zero. Dry friction cannot increase the difference, even at a stop.
      // Landing impulses act at the lowest point and cannot change spin about the normal.
      // In flight the brake is absent. Charge its full rate until the last possible landing.
      const airborne: number = from < lies ? upperSum(Math.min(lies, to), -from) : 0;
      let spins: number = upperSum(upperProduct(length, twist), upperProduct(airborne, brake));
      if ((changing || response.pressed) && brake > 0) {
        const loadError: number = upperSum(wanders, pull);
        const low: number = braking(lowerSum(pressed[0]!, -loadError) * (1 - SPARE), "lower") * (1 - SPARE);
        const high: number = braking(upperSum(pressed[0]!, loadError) * (1 + SPARE), "upper") * (1 + SPARE);
        const change: number = Math.max(upperSum(brake, -low), upperSum(high, -brake));
        spins = upperTotal(spins, upperProduct(length, upperTotal(change, twisting.terms[0]!, twisting.rest)),
          Math.abs(left - braked));
      }
      const reached: readonly [number, number, number] = [
        slip.most,
        slowed ? upperSum(slowed.most, loses) : upperTotal(rolled, through.most, loses),
        upperTotal(spun, about.most, spins),
      ];
      if (!outside || reached.every((one, part) => one <= widths[part]!)) {
        if (ties?.length) spans.push(apart);
        widths = reached;
        found = {
          slipped: slip.last,
          way: slip.way,
          rolled: slowed ? upperSum(slowed.last, loses) : upperTotal(rolled, through.last, loses),
          spun: upperTotal(spun, about.last, spins),
          pull,
          twist,
        };
      } else widths = [
        Math.max(widths[0], upperProduct(WIDER, reached[0])),
        Math.max(widths[1], upperProduct(WIDER, reached[1])),
        Math.max(widths[2], upperProduct(WIDER, reached[2])),
      ];
    }
    if (!found) return null;
    place = upperTotal(place, upperProduct(length, upperSum(widths[1], bow)), upperProduct(kept, found.way));
    turn = upperTotal(
      turn, upperProduct(length, upperSum(turningOf(0, widths[1], widths[2]), ended)), upperDiv(found.way, (1 + share) * radius * (1 - SPARE)), astray,
    );
    ({ slipped, rolled, spun } = found);
    isRolling ||= !slides;
    hardest = Math.max(hardest, upperTotal(
      upperProduct(1 + lean + slows, upperSum(pulling.terms[0]!, found.pull)),
      upperProduct(radius, upperTotal(twisting.terms[0]!, twisting.rest, found.twist)),
    ));
  }
  // Slip and roll move the centre in the tangent plane. A residual hop is perpendicular to it.
  const wide: number = upperHypot3(place, beside, 0);
  const tilt: number = boundFace(given, solid, run, normal, carried, gain, jerk, wide);
  if (tilt === Infinity) return null;
  // A normal that is off by so much changes what goes along the face and the friction by no more than this.
  const seconds: number = upperSum(end, -since);
  const strays: number = upperProduct(upperProduct(hardest, tilt), seconds);
  const spins: number = upperDiv(2 * strays, radius);
  // What was multiplied without rounding up stays within the margin.
  const shifted: number = upperSum(wide, upperProduct(strays, seconds) / 2) * (1 + SPARE);
  const turned: number = upperSum(turn, upperProduct(spins, seconds)) * (1 + SPARE);
  if (ties?.length) {
    for (const [index, { way, from, to }] of steps.entries()) {
      const width = spans[index]!;
      const apart = {
        place: shifted, turn: turned,
        speed: upperTotal(width.speed, strays, index === 0 ? Math.max(0, leaves) : 0),
        turning: upperSum(width.turning, spins),
      };
      if (!holdsLimits(ties, { way, from, to, apart })) return null;
    }
  }
  /** The true ball may still hop at the end. */
  const [hopping, skids]: readonly [number, number] = end < lies ? [hops.speed, hops.slip] : [0, 0];
  return {
    gap: {
      place: shifted,
      turn: turned,
      speed: upperTotal(speedOf(upperSum(slipped, skids), rolled), hopping, strays) * (1 + SPARE),
      turning: upperSum(turningOf(upperSum(slipped, skids), rolled, spun), spins) * (1 + SPARE),
      energy: Infinity,
    },
    most: Math.max(upperDiv(shifted, distance), upperDiv(turned, angle)),
  };

  /** Speed of the centre that belongs to errors of the slip and of what friction leaves. */
  function speedOf(slip: number, roll: number): number {
    return upperSum(roll, upperProduct(kept, slip));
  }
  /** Turning that belongs to errors of all three parts. */
  function turningOf(slip: number, roll: number, own: number): number {
    return upperHypot3(upperDiv(upperSum(roll, slip / (1 + share)), radius!), own, 0);
  }

  /**
   * Bound what the hops leave out, with how far the forces of both flights may differ by then.
   *
   * How far apart both are in these seconds is only assumed here, as twice what follows without that difference. Each step checks it.
   */
  function settle(): IGlideHops | null {
    const { way: { end: down }, draws, pressed } = steps[0]!;
    const read = (until: number, strays: number, loads: number): IFlightHops | null => {
      let [least, greatest, wanders]: [number, number, number] = [pressed[0]!, pressed[0]!, 0];
      for (const step of steps) {
        if (step.from > until) break;
        for (const side of [0, 1]) {
          least = Math.min(least, lowerSum(step.pressed[side]!, -upperSum(step.wanders, loads)));
          greatest = Math.max(greatest, upperTotal(step.pressed[side]!, step.wanders, loads));
          const apart: readonly number[] = step.draws[side]!.map((one, axis) => one - draws[0]![axis]!);
          wanders = Math.max(wanders, upperTotal(AutoMovieGeometryVectorsOperations.norm(apart), step.wanders, strays));
        }
      }
      return boundHops({
        leaves: Math.max(0, leaves), astray: lift, restitution,
        slip: slipOf(state, since), slipped: began, combined: grip?.combined ?? false,
        idle, loads: [least, greatest], draws: draws[0]!, wanders, lean, step: down - since,
      });
    };
    const alone: IFlightHops | null = read(since, 0, 0);
    if (!alone) return null;
    const until: number = upperSum(since, 2 * alone.lasts);
    const missed: number = upperSum(began, grip?.speed ?? before.speed);
    const apart: AutoMoviePhysicsInfluencePreparing.IApart = {
      place: 2 * upperTotal(before.place, Math.abs(gap), distance, alone.rises, alone.way, upperProduct(alone.lasts, missed)),
      turn: 2 * upperTotal(before.turn, upperDiv(alone.way, radius!), upperProduct(alone.lasts, upperDiv(missed, radius!))),
      speed: 2 * upperTotal(2 * missed, alone.speed, alone.slip, alone.slipped),
      turning: 2 * upperDiv(upperTotal(2 * missed, alone.slip, alone.slipped), radius!),
    };
    let [strays, loads]: [number, number] = [0, 0];
    for (const { from, drive } of steps) {
      if (from > until) break;
      const { pull, twist }: ReturnType<IFlightDrive["vary"]> = drive.vary(apart);
      [strays, loads] = [Math.max(strays, upperSum(pull, upperProduct(radius!, twist))), Math.max(loads, pull)];
    }
    const found: IFlightHops | null = read(until, strays, loads);
    return found && found.lasts <= 2 * alone.lasts ? { ...found, strays } : null;
  }
}

/** What the hops leave out, as long as the pulls on both slips differ by no more than `strays`, metres per second squared. */
interface IGlideHops extends IFlightHops {
  readonly strays: number;
}

/** A ball that lies from the begin on. */
const LIES: IGlideHops = { lasts: 0, rises: 0, speed: 0, slip: 0, way: 0, raise: [0, 0, 0], slipped: 0, strays: Infinity };

/** One movement along the face, with what drives the ball along it. */
interface IGlideStep {
  readonly way: IFlightWay;
  readonly from: number;
  readonly to: number;
  readonly drive: IFlightDrive;

  /** At both ends, what the change of the turning gives to the slip, metres per second squared. */
  readonly levers: readonly (readonly number[])[];

  /** At both ends, the pull into the face and what the slip gains but for friction, metres per second squared. */
  readonly pressed: readonly number[];
  readonly draws: readonly (readonly number[])[];

  /** How the latter changes in between, and by how much at most. */
  readonly change: AutoMoviePhysicsInfluencePreparing.IChange;
  readonly wanders: number;
}

/** Errors at the end of a step, the metres that the one of the slip gives in it, and how far the forces differ. */
interface IGlided {
  readonly slipped: number;
  readonly way: number;
  readonly rolled: number;
  readonly spun: number;
  readonly pull: number;
  readonly twist: number;
}

/** Bound the change of a sum of two vectors, each with a factor. */
function join(
  one: AutoMoviePhysicsInfluencePreparing.IChange,
  by: number,
  other: AutoMoviePhysicsInfluencePreparing.IChange,
  times: number,
): AutoMoviePhysicsInfluencePreparing.IChange {
  return {
    terms: one.terms.map((term, order) => upperSum(upperProduct(by, term), upperProduct(times, other.terms[order] ?? Infinity))),
    rest: upperSum(upperProduct(by, one.rest), upperProduct(times, other.rest)),
  };
}
