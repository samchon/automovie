import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { leggedTable } from "./leggedTable";

/*
 * The strides of a legged plan: each stride's gait and lead, the gait's stride
 * clock it runs on, and each foot's touchdown and duty in it.
 *
 * A stride runs on its gait's own clock (`AutoMovieEngineMotionCycle
 * .fromDistance` over the trajectory's speed profile), from one turn of that clock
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
 * gaits' own values (Hildebrand 1965, 1977). Swings are timed in seconds, each
 * gait's turns read at its own clock's period at the boundary, since the two
 * gaits' strides differ in length. A cue's change of gait takes
 * effect at the cue's start: the stride whose end lies within half a stride of
 * it ends there instead, which fixes `σ`, and only the copies are chosen. A
 * change of lead alone keeps the stride: it swaps every foot at once, in the
 * suspension the stride boundary falls in.
 */
export namespace leggedStrides {
  export interface IStride<Gait extends string> {
    index: number;
    start: number;
    end: number;
    gait: Gait;
    lead: IAutoMovieMotionLegged.Lead;
    cycle: IAutoMovieMotionCycle.IPlannedDistance;
    /* The clock's turns at the stride's start. */
    base: number;
    /*
     * The clock's turns the stride lasts: 1, or 1 + σ before a change, or what
     * it turned before a pause it halts in.
     */
    span: number;
    slots: leggedTable.ISlot[];
    settled: number;
    speed: number;
    /*
     * Whether the stride starts from a square stand: the plan's start from a
     * stand, or a departure after a pause, where every foot is down.
     */
    departs: boolean;
  }

  export interface IProps<Gait extends string, Effector extends string> {
    reading: leggedTable.IReading<Gait, Effector>;
    trajectory: IAutoMovieMotionTrajectory.IPlan;
    profile: IAutoMovieSpeedProfile.IProfile;
    cues: readonly IAutoMovieMotionLegged.ICue<Gait>[];
    direct: number;
    dissociating: number;
    lead: (distance: number) => IAutoMovieMotionLegged.Lead;
    /* Whether the trajectory departs from a stand, all four feet down. */
    standing: boolean;
  }

  /* A stride count no trajectory reaches: a guard against a clock that never advances. */
  export const LIMIT: number = 100_000;

  export function plan<Gait extends string, Effector extends string>(
    props: IProps<Gait, Effector>,
  ): IStride<Gait>[] | IAutoMovieMotionLeggedFailure {
    const { reading, trajectory, profile } = props;
    const order: readonly Gait[] = reading.table.order;
    const cueStarts: number[] = props.cues.map(
      (cue: IAutoMovieMotionLegged.ICue<Gait>): number => cue.start,
    );
    // The cues that have started by a time, a cue that ends where another
    // starts passed over by the strict bound, as Godot's Animation::_find does
    // (scene/resources/animation.cpp).
    const cuesBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        cueStarts.length,
        (index: number): number => cueStarts[index]!,
      );
    const called: (speed: number, from: number) => number =
      leggedTable.prepareCalled(reading);
    // Every gait a stride can take: the table's order, then the backward gait
    // and the cues' gaits that lie outside it. Each cue's and the backward
    // gait's place in this list is found once, where the cues and the table
    // enter.
    const gaits: Gait[] = [...order];
    for (const gait of [
      ...(reading.table.backward === undefined ? [] : [reading.table.backward]),
      ...props.cues.map(
        (cue: IAutoMovieMotionLegged.ICue<Gait>): Gait => cue.gait,
      ),
    ])
      if (!gaits.includes(gait)) gaits.push(gait);
    const cuePlaces: number[] = props.cues.map(
      (cue: IAutoMovieMotionLegged.ICue<Gait>): number =>
        gaits.indexOf(cue.gait),
    );
    const backwardPlace: number =
      reading.table.backward === undefined
        ? -1
        : gaits.indexOf(reading.table.backward);
    // Each gait's stride clock, departure and footfall row for each lead,
    // prepared once.
    const readers: IReaders[] = [];
    for (const gait of gaits) {
      const duties: ReturnType<typeof leggedTable.prepareDuties> =
        leggedTable.prepareDuties(reading, gait);
      if (typeof duties !== "function") return duties;
      readers.push({
        clock: clock(gait),
        departure: prepareDeparture(reading, gait),
        rows: {
          left: leggedTable.prepareRow(reading, gait, "left", duties),
          right: leggedTable.prepareRow(reading, gait, "right", duties),
        },
        leaded: leggedTable.leaded(reading, gait),
        admit: prepareAdmit(reading, gait),
      });
    }
    function clock(gait: Gait): IAutoMovieMotionCycle.IPlannedDistance {
      return AutoMovieEngineMotionCycle.prepareFromDistance({
        name: gait,
        profile,
        strides: leggedTable.strides(reading, gait),
      });
    }
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();

    // The departures after the trajectory's pauses, where a stride ends and the
    // next starts from a square stand.
    const departures: number[] = trajectory.instants
      .filter((instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
        /^depart\d+$/.test(instant.label),
      )
      .map(
        (instant: IAutoMovieMotionTrajectory.IPlanInstant): number =>
          instant.time,
      );
    const departuresBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        departures.length,
        (index: number): number => departures[index]!,
      );
    const strides: IStride<Gait>[] = [];
    let departing: boolean = props.standing;
    // Whether the stride before ended at a cue's start, its shift then fixed.
    let cued: boolean = false;
    // The place in the order of the gait the speed last called for.
    let automatic: number = 0;
    let blend: IBlend | undefined;
    let t: number = profile.start;
    for (let n: number = 0; n < LIMIT; ++n) {
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
      let nextCue: number = cuesBy(t);
      const window: IAutoMovieMotionLegged.ICue<Gait> | undefined =
        props.cues[nextCue - 1];
      const cue: number =
        window !== undefined && t < window.end ? nextCue - 1 : -1;
      // A backed stretch takes the table's backward gait; the law admits a
      // reversed leg only for a table that names one.
      const backward: Gait | undefined = state.reverse
        ? reading.table.backward!
        : undefined;
      if (
        backward !== undefined &&
        cue >= 0 &&
        props.cues[cue]!.gait !== backward
      )
        return {
          success: false,
          axis: `cues[${cue}].gait`,
          value: props.cues[cue]!.gait,
          feasible: null,
          reason: `the trajectory backs here, where the table's backward gait, ${backward}, is taken`,
          fix: "end the cue before the backed leg, or command the backward gait there",
        };
      const place: number =
        backward !== undefined
          ? backwardPlace
          : cue >= 0
            ? cuePlaces[cue]!
            : called(state.speed, automatic);
      const gait: Gait = gaits[place]!;
      const prepared: IReaders = readers[place]!;
      // A gait of the table's order is the one the speed calls from next.
      if (place < order.length) automatic = place;
      const lead: IAutoMovieMotionLegged.Lead = prepared.leaded
        ? (props.cues[cue]?.lead ?? props.lead(state.distance))
        : "left";
      const refused: IAutoMovieMotionLeggedFailure | null = prepared.admit(
        state,
        cue,
      );
      if (refused !== null) return refused;

      const previous: IStride<Gait> | undefined = strides[n - 1];
      const cycle: IAutoMovieMotionCycle.IPlannedDistance = prepared.clock;
      const row: (speed: number) => leggedTable.ISlot[] = prepared.rows[lead];
      let target: leggedTable.ISlot[] = row(state.speed);
      let speed: number = state.speed;
      // A departure starts its gait fresh from the square stand.
      if (departing) blend = undefined;
      else if (
        previous !== undefined &&
        (previous.gait !== gait || previous.lead !== lead)
      ) {
        const changed: boolean = previous.gait !== gait;
        // Seconds per turn of each gait's clock at the boundary: a swing
        // across the change is timed in seconds, not in either clock's turns.
        const before: number = previous.cycle.period(t);
        const after: number = cycle.period(t);
        const periods: IPeriods =
          Number.isFinite(before) && Number.isFinite(after)
            ? { from: before, to: after }
            : { from: 1, to: 1 };
        const chosen: IShift = shift(
          previous.slots,
          target,
          changed,
          cued ? previous.span - 1 : undefined,
          periods,
        );
        if (!cued && chosen.sigma !== 0) {
          // The stride before is lengthened or shortened to end at the change.
          const lengthened: number = 1 + chosen.sigma;
          const ended: number = previous.cycle.when(previous.base + lengthened);
          strides[n - 1] = { ...previous, span: lengthened, end: ended };
          // The trajectory ends inside the lengthened stride: the change never comes.
          if (ended === Infinity) return strides;
          t = ended;
          nextCue = cuesBy(t);
          speed = trajectory.at(t).speed;
          target = row(speed);
        }
        blend = {
          start: n,
          strides: !changed
            ? 0
            : leggedTable.leaded(reading, previous.gait) === prepared.leaded
              ? props.direct
              : props.dissociating,
          // Each foot's next touchdown under the old gait, in turns of the new
          // gait's clock from the new stride's start.
          from: previous.slots.map(
            (slot: leggedTable.ISlot): leggedTable.ISlot => ({
              touchdown:
                ((slot.touchdown - chosen.sigma) * periods.from) / periods.to,
              duty: slot.duty,
            }),
          ),
          to: chosen.touchdowns,
        };
      }
      const settled: number =
        blend === undefined || blend.strides === 0
          ? 1
          : share(Math.min(1, (n - blend.start + 1) / blend.strides));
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

      const base: number =
        cycle.turns(t) -
        (departing ? prepared.departure(slots) : 0);
      const departs: boolean = departing;
      let end: number = cycle.when(base + 1);
      let span: number = 1;
      // A cue that changes the gait takes effect at its own second: the stride
      // whose end lies within half a stride of the cue's start ends there, so
      // animals of any size given the same cue change gait together.
      const command: IAutoMovieMotionLegged.ICue<Gait> | undefined =
        props.cues[nextCue];
      cued = false;
      if (
        command !== undefined &&
        command.gait !== gait &&
        end !== Infinity &&
        trajectory.at(command.start).speed > 0
      ) {
        const at: number = cycle.turns(command.start) - base;
        if (at >= 0.5 && at < 1.5) {
          end = command.start;
          span = at;
          cued = true;
        }
      }
      // A stride the trajectory halts in ends where the trajectory departs again.
      const nextDeparture: number | undefined = departures[departuresBy(t)];
      const pause: number | undefined =
        nextDeparture !== undefined && nextDeparture <= end
          ? nextDeparture
          : undefined;
      departing = pause !== undefined;
      if (pause !== undefined) {
        end = pause;
        span = cycle.turns(pause) - base;
        cued = false;
      }
      strides.push({
        index: n,
        start: t,
        end,
        gait,
        lead,
        cycle,
        base,
        span,
        slots,
        settled,
        speed,
        departs,
      });
      if (end === Infinity) return strides;
      t = end;
    }
    return {
      success: false,
      axis: "trajectory",
      value: trajectory.end,
      feasible: null,
      reason: `the trajectory takes more than ${LIMIT} strides`,
      fix: "plan a shorter trajectory or a faster one",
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
  function prepareDeparture<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    gait: Gait,
  ): (slots: readonly leggedTable.ISlot[]) => number {
    if (!reading.quadruped)
      return (slots: readonly leggedTable.ISlot[]): number =>
        slots.reduce(
          (earliest: number, slot: leggedTable.ISlot): number =>
            Math.min(earliest, slot.touchdown + slot.duty - 1),
          Infinity,
        );
    const limbs: readonly { pair: string }[] = reading.table.limbs;
    // The hinds of a leaded gait, whose earliest touchdown moves first, or
    // the reference fore of a symmetrical one.
    const hinds: number[] = [];
    limbs.forEach((limb: { pair: string }, e: number): void => {
      if (limb.pair === "hind") hinds.push(e);
    });
    const leaded: boolean = leggedTable.leaded(reading, gait);
    const fore: number = limbs.findIndex(
      (limb: { pair: string }): boolean => limb.pair === "fore",
    );
    return (slots: readonly leggedTable.ISlot[]): number => {
      let first: number = fore;
      if (leaded) {
        first = -1;
        for (const e of hinds)
          if (first < 0 || slots[e]!.touchdown < slots[first]!.touchdown)
            first = e;
      }
      return slots[first]!.touchdown + slots[first]!.duty - 1;
    };
  }

  /* A gait's stride clock, departure and footfall row for each lead. */
  interface IReaders {
    clock: IAutoMovieMotionCycle.IPlannedDistance;
    departure: (slots: readonly leggedTable.ISlot[]) => number;
    rows: Record<
      IAutoMovieMotionLegged.Lead,
      (speed: number) => leggedTable.ISlot[]
    >;
    /* Whether the gait is leaded. */
    leaded: boolean;
    /* The gait's admission of a stride's state. */
    admit: (
      state: IAutoMovieMotionTrajectory.IState,
      cue: number,
    ) => IAutoMovieMotionLeggedFailure | null;
  }

  /* A change in progress: the feet's old places and their new touchdowns. */
  interface IBlend {
    start: number;
    strides: number;
    from: leggedTable.ISlot[];
    to: number[];
  }

  /* Seconds per turn of the old and the new gait's clocks at a boundary. */
  interface IPeriods {
    from: number;
    to: number;
  }

  /* The chosen stride shift and each foot's new touchdown. */
  interface IShift {
    sigma: number;
    touchdowns: number[];
  }

  /*
   * A gait the stride can take at its speed: a speed above the gait's rows is
   * refused, and one below them only while the trajectory speeds up from or slows
   * to a stop, or in the slowest ordered gait or the backward gait, whose
   * stride keeps its length at a slow walk or a slow rein-back.
   */
  function prepareAdmit<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    gait: Gait,
  ): (
    state: IAutoMovieMotionTrajectory.IState,
    cue: number,
  ) => IAutoMovieMotionLeggedFailure | null {
    const range: IAutoMovieMotionLegged.IRange = leggedTable.range(
      reading,
      gait,
    );
    // The slowest ordered gait and the backward gait keep their stride length
    // at a slow speed.
    const slow: boolean =
      gait === reading.table.order[0] || gait === reading.table.backward;
    return (
      state: IAutoMovieMotionTrajectory.IState,
      cue: number,
    ): IAutoMovieMotionLeggedFailure | null => {
      const above: boolean = state.speed > range.maximum! * (1 + 1e-9);
      const below: boolean =
        state.speed < range.minimum! && state.acceleration === 0 && !slow;
      if (!above && !below) return null;
      return {
        success: false,
        axis: cue >= 0 ? `cues[${cue}].gait` : "trajectory.speed",
        value: cue >= 0 ? gait : state.speed,
        feasible: range,
        reason: `the ${gait} covers ${range.minimum} to ${range.maximum} m/s at this body, and the trajectory moves at ${state.speed} m/s`,
        fix:
          cue >= 0
            ? "command a gait whose range holds the trajectory's speed there, or change the trajectory's speed"
            : "slow the trajectory to the table's fastest gait",
      };
    };
  }

  /*
   * The stride shift `σ` and each foot's new touchdown copy across a change:
   * the shift nearest zero within half a stride that keeps every foot's swing
   * across the change between the two gaits' steady swings, or else the one
   * that strays least from them. A change of lead alone keeps `σ` at 0, and a
   * change a cue times keeps the `forced` shift that ends the old stride at the
   * cue's start, choosing only the touchdown copies.
   */
  function shift(
    from: readonly leggedTable.ISlot[],
    to: readonly leggedTable.ISlot[],
    changed: boolean,
    forced: number | undefined,
    periods: IPeriods,
  ): IShift {
    // The swing across the change for a shift and a new touchdown copy,
    // seconds: from the old lift-off, `touchdown + duty` turns of the old
    // clock into the old stride, to the new touchdown, `touchdown` turns of
    // the new clock after the boundary at `1 + sigma` old turns.
    function swing(e: number, sigma: number, touchdown: number): number {
      return (
        touchdown * periods.to -
        (from[e]!.touchdown + from[e]!.duty - 1 - sigma) * periods.from
      );
    }
    // Each gait's steady swing, seconds: its stride less its stance.
    function steady(e: number): [number, number] {
      return [
        (1 - from[e]!.duty) * periods.from,
        (1 - to[e]!.duty) * periods.to,
      ];
    }
    function stray(e: number, sigma: number, touchdown: number): number {
      const [a, b]: [number, number] = steady(e);
      const value: number = swing(e, sigma, touchdown);
      return Math.max(0, Math.min(a, b) - value, value - Math.max(a, b));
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
    const candidates: number[] = [forced ?? 0];
    if (changed && forced === undefined)
      from.forEach((_: leggedTable.ISlot, e: number): void => {
        for (const whole of [-1, 0, 1]) {
          // The swing grows by one old period per turn of shift.
          const natural: number = swing(e, 0, to[e]!.touchdown + whole);
          for (const bound of steady(e)) {
            const sigma: number = (bound - natural) / periods.from;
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
