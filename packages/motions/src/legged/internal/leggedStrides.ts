import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { leggedLead } from "./leggedLead";
import { leggedTable } from "./leggedTable";

/*
 * The strides of a legged plan: each stride's gait and lead, the gait's stride
 * clock it runs on, and each foot's touchdown and duty in it.
 *
 * A stride runs on its gait's own clock (`AutoMovieEngineMotionCycle
 * .fromDistance` over the course's speed profile), from one turn of that clock
 * to the next, so the cadence changes from one stride to the next as the gait
 * does. Touchdowns are turns of the stride's clock from its start: a foot at
 * touchdown `t` lands `t` of a stride in, the reference foot at 1.
 *
 * A change of gait or lead takes effect at a stride's start. Each foot's next
 * touchdown passes from its old place to the new gait's by minimum jerk over
 * the transition's strides. Which of the new touchdown's whole-stride copies it
 * goes to, and how much the last old stride is lengthened or shortened (`σ`,
 * the same for every foot), are chosen so each foot's swing across the change
 * stays between the two gaits' steady swings, or as near them as the patterns
 * allow: a swing is the stride less the duty factor, so a change of the
 * Hildebrand phases and duties bounds the swing that crosses it by the two
 * gaits' own values (Hildebrand 1965, 1977). A change of lead alone keeps the
 * stride: it swaps every foot at once, in the suspension the stride boundary
 * falls in.
 */
export namespace leggedStrides {
  export interface IStride<Gait extends string> {
    index: number;
    start: number;
    end: number;
    gait: Gait;
    lead: IAutoMovieMotionLegged.Lead;
    cycle: IAutoMovieMotionCycle.IPlanned;
    /* The clock's turns at the stride's start. */
    base: number;
    /* The clock's turns the stride lasts: 1, or 1 + σ before a change. */
    span: number;
    slots: leggedTable.ISlot[];
    settled: number;
    speed: number;
  }

  export interface IProps<Gait extends string, Effector extends string> {
    reading: leggedTable.IReading<Gait, Effector>;
    course: IAutoMovieMotionCourse.IPlan;
    profile: IAutoMovieSpeedProfile.IProfile;
    cues: readonly IAutoMovieMotionLegged.ICue<Gait>[];
    direct: number;
    dissociating: number;
    lead: leggedLead.Reader;
    /* Whether the course departs from a stand, all four feet down. */
    standing: boolean;
  }

  /* A stride count no course reaches: a guard against a clock that never advances. */
  export const LIMIT: number = 100_000;

  export function plan<Gait extends string, Effector extends string>(
    props: IProps<Gait, Effector>,
  ): IStride<Gait>[] | IAutoMovieMotionLegged.IFailure {
    const { reading, course, profile } = props;
    const order: readonly Gait[] = reading.table.order;
    const cycles: Map<Gait, IAutoMovieMotionCycle.IPlanned> = new Map();
    function clock(gait: Gait): IAutoMovieMotionCycle.IPlanned {
      let found: IAutoMovieMotionCycle.IPlanned | undefined = cycles.get(gait);
      if (found === undefined) {
        found = AutoMovieEngineMotionCycle.fromDistance({
          name: gait,
          profile,
          strides: leggedTable.strides(reading, gait),
        });
        cycles.set(gait, found);
      }
      return found;
    }

    const strides: IStride<Gait>[] = [];
    let automatic: Gait = order[0]!;
    let blend: IBlend | undefined;
    let t: number = profile.start;
    for (let n: number = 0; n < LIMIT; ++n) {
      const state: IAutoMovieMotionCourse.IState = course.at(t);
      const cue: number = props.cues.findIndex(
        (entry: IAutoMovieMotionLegged.ICue<Gait>): boolean =>
          entry.from <= t && t < entry.to,
      );
      const gait: Gait =
        cue >= 0
          ? props.cues[cue]!.gait
          : leggedTable.called(reading, state.speed, automatic);
      if (order.includes(gait)) automatic = gait;
      const lead: IAutoMovieMotionLegged.Lead = leggedTable.leaded(
        reading,
        gait,
      )
        ? (props.cues[cue]?.lead ?? props.lead(state.distance))
        : "left";
      const refused: IAutoMovieMotionLegged.IFailure | null = admit(
        reading,
        gait,
        state,
        cue,
      );
      if (refused !== null) return refused;

      const previous: IStride<Gait> | undefined = strides[n - 1];
      let target: leggedTable.ISlot[] = leggedTable.row(
        reading,
        gait,
        lead,
        state.speed,
      );
      let speed: number = state.speed;
      if (
        previous !== undefined &&
        (previous.gait !== gait || previous.lead !== lead)
      ) {
        const changed: boolean = previous.gait !== gait;
        const chosen: IShift = shift(previous.slots, target, changed);
        if (chosen.sigma !== 0) {
          previous.span = 1 + chosen.sigma;
          previous.end = previous.cycle.when(previous.base + previous.span);
          // The course ends inside the lengthened stride: the change never comes.
          if (previous.end === Infinity) return strides;
          t = previous.end;
          speed = course.at(t).speed;
          target = leggedTable.row(reading, gait, lead, speed);
        }
        blend = {
          start: n,
          strides: !changed
            ? 0
            : leggedTable.leaded(reading, previous.gait) ===
                leggedTable.leaded(reading, gait)
              ? props.direct
              : props.dissociating,
          from: previous.slots.map(
            (slot: leggedTable.ISlot): leggedTable.ISlot => ({
              touchdown: slot.touchdown - chosen.sigma,
              duty: slot.duty,
            }),
          ),
          to: chosen.touchdowns,
        };
      }
      const settled: number =
        blend === undefined || blend.strides === 0
          ? 1
          : AutoMovieEngineMotionSampling.minimumJerkShare(
              Math.min(1, (n - blend.start + 1) / blend.strides),
            );
      const slots: leggedTable.ISlot[] = target.map(
        (slot: leggedTable.ISlot, e: number): leggedTable.ISlot =>
          blend === undefined
            ? slot
            : {
                touchdown:
                  blend.from[e]!.touchdown +
                  settled * (blend.to[e]! - blend.from[e]!.touchdown),
                duty: (1 - settled) * blend.from[e]!.duty + settled * slot.duty,
              },
      );
      if (blend !== undefined && settled === 1) {
        // The settled gait keeps the whole-stride copy its feet were moved to.
        const offsets: number[] = blend.to.map(
          (touchdown: number, e: number): number =>
            touchdown - target[e]!.touchdown,
        );
        blend = {
          start: n,
          strides: 0,
          from: slots,
          to: target.map(
            (slot: leggedTable.ISlot, e: number): number =>
              slot.touchdown + offsets[e]!,
          ),
        };
      }

      const cycle: IAutoMovieMotionCycle.IPlanned = clock(gait);
      const base: number =
        cycle.turns(t) -
        (n === 0 && props.standing ? departure(reading, gait, slots) : 0);
      const end: number = cycle.when(base + 1);
      strides.push({
        index: n,
        start: t,
        end,
        gait,
        lead,
        cycle,
        base,
        span: 1,
        slots,
        settled,
        speed,
      });
      if (end === Infinity) return strides;
      t = end;
    }
    return {
      success: false,
      axis: "course",
      value: course.duration,
      feasible: null,
      reason: `the course takes more than ${LIMIT} strides`,
      fix: "plan a shorter course or a faster one",
    };
  }

  /*
   * How far into its first stride a departure from a stand begins, in turns:
   * so far that the first foot to move lifts at the start. In a symmetrical
   * gait that foot is a fore, the reference fore when it is one, as dressage
   * horses always moved off from the halt with a forelimb (Argue and Clayton,
   * "A preliminary study of transitions between the walk and trot in dressage
   * horses", Acta Anatomica 146:179-182, 1993); in a leaded gait it is the
   * trailing hind, which lands first in the stride, as a horse starts a gallop
   * from a hindlimb (Bertram and Gutmann, "Motions of the running horse and
   * cheetah revisited", J R Soc Interface 6:549-559, 2009).
   */
  function departure<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    gait: Gait,
    slots: readonly leggedTable.ISlot[],
  ): number {
    const limbs: readonly { pair: "fore" | "hind" }[] = reading.table.limbs;
    let first: number = -1;
    if (leggedTable.leaded(reading, gait)) {
      limbs.forEach((limb: { pair: "fore" | "hind" }, e: number): void => {
        if (
          limb.pair === "hind" &&
          (first < 0 || slots[e]!.touchdown < slots[first]!.touchdown)
        )
          first = e;
      });
    } else
      first = limbs.findIndex(
        (limb: { pair: "fore" | "hind" }): boolean => limb.pair === "fore",
      );
    return slots[first]!.touchdown + slots[first]!.duty - 1;
  }

  /* A change in progress: the feet's old places and their new touchdowns. */
  interface IBlend {
    start: number;
    strides: number;
    from: leggedTable.ISlot[];
    to: number[];
  }

  /* The chosen stride shift and each foot's new touchdown. */
  interface IShift {
    sigma: number;
    touchdowns: number[];
  }

  /*
   * A gait the stride can take at its speed: a speed above the gait's rows is
   * refused, and one below them only while the course speeds up from or slows
   * to a stop, or in the slowest ordered gait, whose stride keeps its length
   * at a slow walk.
   */
  function admit<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    gait: Gait,
    state: IAutoMovieMotionCourse.IState,
    cue: number,
  ): IAutoMovieMotionLegged.IFailure | null {
    const range: IAutoMovieMotionLegged.IRange = leggedTable.range(
      reading,
      gait,
    );
    const above: boolean = state.speed > range.maximum! * (1 + 1e-9);
    const below: boolean =
      state.speed < range.minimum! &&
      state.acceleration === 0 &&
      gait !== reading.table.order[0];
    if (!above && !below) return null;
    return {
      success: false,
      axis: cue >= 0 ? `cues[${cue}].gait` : "course.speed",
      value: cue >= 0 ? gait : state.speed,
      feasible: range,
      reason: `the ${gait} covers ${range.minimum} to ${range.maximum} m/s at this body, and the course moves at ${state.speed} m/s`,
      fix:
        cue >= 0
          ? "command a gait whose range holds the course's speed there, or change the course's speed"
          : "slow the course to the table's fastest gait",
    };
  }

  /*
   * The stride shift `σ` and each foot's new touchdown copy across a change:
   * the shift nearest zero within half a stride that keeps every foot's swing
   * across the change between the two gaits' steady swings, or else the one
   * that strays least from them. A change of lead alone keeps `σ` at 0.
   */
  function shift(
    from: readonly leggedTable.ISlot[],
    to: readonly leggedTable.ISlot[],
    changed: boolean,
  ): IShift {
    // The swing across the change for a shift and a new touchdown copy.
    function swing(e: number, sigma: number, touchdown: number): number {
      return 1 + sigma + touchdown - from[e]!.touchdown - from[e]!.duty;
    }
    function stray(e: number, sigma: number, touchdown: number): number {
      const low: number = Math.min(1 - from[e]!.duty, 1 - to[e]!.duty);
      const high: number = Math.max(1 - from[e]!.duty, 1 - to[e]!.duty);
      const value: number = swing(e, sigma, touchdown);
      return Math.max(0, low - value, value - high);
    }
    function best(e: number, sigma: number): number {
      let chosen: number = to[e]!.touchdown;
      for (const whole of [-1, 1]) {
        const copy: number = to[e]!.touchdown + whole;
        const a: number = stray(e, sigma, copy);
        const b: number = stray(e, sigma, chosen);
        if (
          a < b ||
          (a === b &&
            Math.abs(copy - from[e]!.touchdown) <
              Math.abs(chosen - from[e]!.touchdown))
        )
          chosen = copy;
      }
      return chosen;
    }
    const candidates: number[] = [0];
    if (changed)
      from.forEach((slot: leggedTable.ISlot, e: number): void => {
        for (const whole of [-1, 0, 1]) {
          const natural: number = swing(e, 0, to[e]!.touchdown + whole);
          for (const bound of [1 - slot.duty, 1 - to[e]!.duty]) {
            const sigma: number = bound - natural;
            if (Math.abs(sigma) <= 0.5) candidates.push(sigma);
          }
        }
      });
    let sigma: number = 0;
    let worst: number = Infinity;
    for (const candidate of candidates) {
      const value: number = Math.max(
        ...from.map((_: leggedTable.ISlot, e: number): number =>
          stray(e, candidate, best(e, candidate)),
        ),
      );
      if (
        value < worst - 1e-12 ||
        (Math.abs(value - worst) <= 1e-12 &&
          Math.abs(candidate) < Math.abs(sigma))
      ) {
        worst = value;
        sigma = candidate;
      }
    }
    return {
      sigma,
      touchdowns: from.map((_: leggedTable.ISlot, e: number): number =>
        best(e, sigma),
      ),
    };
  }
}
