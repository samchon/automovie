import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { leggedStrides } from "./leggedStrides";
import { leggedTable } from "./leggedTable";

/*
 * Every foot's stances from the strides, and the cues they give.
 *
 * Each stride lands each foot once: at its touchdown turn of the stride's own
 * clock, lifting a duty factor of a stride later. On a flying start a virtual
 * stride of the first row says which feet stand at the start.
 *
 * At a stop (a pause on the trajectory, or its end) the stride clock stands still.
 * A foot in the air then finishes its swing at the gait's slowest cadence and
 * stays down, so the animal halts square on all four feet (a halt fades in and
 * ends square, FEI Dressage Judging Manual 2024); at the trajectory's end it stays
 * down for good. A departure, from the plan's starting stand or after a pause,
 * starts its stride afresh: every foot is down, and its stance lasts until the
 * departing stride lifts it, so the feet lift one by one in the new gait's
 * order, the first at the departure. A stride the trajectory halts in lands
 * nothing after the departure.
 *
 * A trajectory that ends moving ends its stride clock with it
 * (`AutoMovieEngineMotionCycle.prepareFromDistance` reads no distance past the end),
 * though the gait goes on past the take. There each touchdown and lift-off past
 * the end is the clock's turn run on at its period at the end, so a foot in the
 * air at the end swings toward the landing its gait gives it, as a legged
 * controller predicts the next foothold from the body's velocity over the
 * remaining swing (Cheetah-Software c71c5a1,
 * user/MIT_Controller/Controllers/convexMPC/ConvexMPCLocomotion.cpp, MIT: `Pf =
 * p + R (p_hip + v swingTimeRemaining)`), and a foot down at the end keeps the
 * plant of its whole stance. Each foot's stances stop at its first touchdown
 * past the end, and the cues name no touchdown or lift-off past it.
 */
export namespace leggedStances {
  export interface IResult<Effector extends string> {
    stances: IAutoMovieMotionLegged.IStance<Effector>[];
    instants: IAutoMovieMotionEntityPlan.IInstant[];
  }

  export interface IProps<Gait extends string, Effector extends string> {
    reading: leggedTable.IReading<Gait, Effector>;
    strides: readonly leggedStrides.IStride<Gait>[];
    trajectory: IAutoMovieMotionTrajectory.IPlan;
  }

  interface IContinuation {
    turns: number;
    period: number;
  }

  export function plan<Gait extends string, Effector extends string>(
    props: IProps<Gait, Effector>,
  ): IResult<Effector> | IAutoMovieMotionLeggedFailure {
    const { reading, strides, trajectory } = props;
    const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
      reading.table.limbs;
    const first: leggedStrides.IStride<Gait> = strides[0]!;
    const start: number = first.start;
    const stops: number[] = trajectory.instants
      .filter(
        (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
          /^stop\d*$/.test(instant.label) &&
          trajectory.at(instant.time).speed === 0,
      )
      .map(
        (instant: IAutoMovieMotionTrajectory.IPlanInstant): number =>
          instant.time,
      );
    // Past the end of a trajectory that ends moving, a stride's clock runs on at
    // its period at the end; past one that stops, it never turns again.
    const finish: number = trajectory.knots[trajectory.knots.length - 1]!;
    const moving: boolean = trajectory.at(finish).speed > 0;
    const continuations: Map<IAutoMovieMotionCycle.IPlannedDistance, IContinuation> =
      new Map();
    function when(stride: leggedStrides.IStride<Gait>, turn: number): number {
      const { cycle }: leggedStrides.IStride<Gait> = stride;
      const t: number = cycle.when(turn);
      if (t !== Infinity || !moving) return t;
      let continuation: IContinuation | undefined = continuations.get(cycle);
      if (continuation === undefined) {
        continuation = {
          turns: cycle.turns(finish),
          period: cycle.periodAtEnd(),
        };
        continuations.set(cycle, continuation);
      }
      return finish + (turn - continuation.turns) * continuation.period;
    }

    const during: (t: number) => leggedStrides.IStride<Gait> =
      prepareDuring(strides);
    const remaining: ReturnType<typeof prepareRemaining<Gait>> =
      prepareRemaining(during);
    const halt: (t: number) => number = prepareHalt(reading, during);
    const stances: IAutoMovieMotionLegged.IStance<Effector>[] = [];
    // Each stride's touchdown second per limb, for the pairs' cues; NaN where a foot did not land.
    const landed: number[][] = strides.map((): number[] =>
      limbs.map((): number => NaN),
    );
    for (let e: number = 0; e < limbs.length; ++e) {
      const effector: Effector = limbs[e]!.effector;
      const own: IAutoMovieMotionLegged.IStance<Effector>[] = [];
      // A flying start: the virtual stride before the first says whether the
      // foot stands at the start, or is taken as just lifting.
      if (!first.departs) {
        const lift: number =
          first.base + (first.slots[e]!.touchdown + first.slots[e]!.duty - 1);
        own.push(
          stance(
            effector,
            -1,
            start,
            lift >= first.cycle.turns(start) ? first.cycle.when(lift) : start,
          ),
        );
      }
      // One stride past the last, on its clock, lands a foot still in the air
      // when the trajectory stops for good.
      const last: leggedStrides.IStride<Gait> = strides[strides.length - 1]!;
      const after: leggedStrides.IStride<Gait> = {
        ...last,
        index: last.index + 1,
        base: last.base + last.span,
        span: 1,
        departs: false,
      };
      for (const stride of [...strides, after]) {
        const slot: leggedTable.ISlot = stride.slots[e]!;
        let touchdown: number = when(stride, stride.base + slot.touchdown);
        const liftoff: number = when(
          stride,
          stride.base + slot.touchdown + slot.duty,
        );
        if (stride.departs) {
          // Every foot stands at a departure. Its stance lasts until this
          // stride lifts it: at its virtual stance's lift-off, summed as the
          // departure offset is (`leggedStrides`) so the first foot to move
          // lifts exactly at the departure, or, for a foot whose virtual stance
          // has already ended, through this stride's own stance.
          const lift: number = stride.base + (slot.touchdown + slot.duty - 1);
          const early: boolean = lift >= stride.cycle.turns(stride.start);
          const end: number = early ? when(stride, lift) : liftoff;
          const standing: IAutoMovieMotionLegged.IStance<Effector> | undefined =
            own[own.length - 1];
          if (standing === undefined)
            own.push(stance(effector, stride.index - 1, stride.start, end));
          else standing.end = end;
          if (!early) continue;
        }
        const before: IAutoMovieMotionLegged.IStance<Effector> | undefined =
          own[own.length - 1];
        const stop: number | undefined = stops.find(
          (t: number): boolean =>
            before !== undefined && before.end <= t && t < touchdown,
        );
        if (stop !== undefined)
          touchdown = Math.min(
            touchdown,
            stop +
              remaining(stride, slot, stop) * halt(stop),
          );
        if (touchdown === Infinity) break;
        // A stride the trajectory halts in lands nothing after it departs again,
        // but a foot finishing its swing at the halt.
        const next: leggedStrides.IStride<Gait> | undefined =
          strides[stride.index + 1];
        if (
          stop === undefined &&
          next?.departs === true &&
          next.start === stride.end &&
          touchdown > stride.end
        )
          continue;
        if (before !== undefined && touchdown < before.end)
          return {
            success: false,
            axis: "transition",
            value: stride.index,
            feasible: null,
            reason: `the ${effector} would land before it lifts in stride ${stride.index}, where the gait changes too quickly`,
            fix: "give the change of gait more strides",
          };
        // A landing at the final halt belongs to the stride it halts in.
        own.push(
          stance(
            effector,
            Math.min(stride.index, last.index),
            touchdown,
            liftoff,
          ),
        );
        // The landing past a moving end is the swing's goal, not a cue.
        if (moving && touchdown > finish) break;
        if (stride !== after) landed[stride.index]![e] = touchdown;
      }
      own.forEach(
        (entry: IAutoMovieMotionLegged.IStance<Effector>, k: number): void => {
          entry.count = k + 1;
        },
      );
      stances.push(...own);
    }
    // The stances were pushed limb by limb in the table's order, and a sort
    // keeps equal starts in that order.
    stances.sort(
      (
        a: IAutoMovieMotionLegged.IStance<Effector>,
        b: IAutoMovieMotionLegged.IStance<Effector>,
      ): number => a.start - b.start,
    );
    return {
      stances,
      instants: cues(
        reading,
        strides,
        stances,
        landed,
        start,
        moving ? finish : Infinity,
      ),
    };
  }

  function stance<Effector extends string>(
    effector: Effector,
    stride: number,
    start: number,
    end: number,
  ): IAutoMovieMotionLegged.IStance<Effector> {
    return { effector, count: 0, stride, start, end };
  }

  /*
   * The strides of swing a foot still had to go when the clock stopped: its
   * touchdown's place in the plan's strides less the clock's at the stop.
   */
  function prepareRemaining<Gait extends string>(
    during: (t: number) => leggedStrides.IStride<Gait>,
  ): (
    stride: leggedStrides.IStride<Gait>,
    slot: leggedTable.ISlot,
    stop: number,
  ) => number {
    return (
      stride: leggedStrides.IStride<Gait>,
      slot: leggedTable.ISlot,
      stop: number,
    ): number => {
      const at: leggedStrides.IStride<Gait> = during(stop);
      const now: number =
        at.index + (at.cycle.turns(stop) - at.base) / at.span;
      return Math.max(0, stride.index + slot.touchdown / stride.span - now);
    };
  }

  /* Prepare the slowest stride time of the gait in force at a time. */
  function prepareHalt<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    during: (t: number) => leggedStrides.IStride<Gait>,
  ): (t: number) => number {
    return (t: number): number => leggedTable.slowest(reading, during(t).gait);
  }

  /* Prepare the stride in progress at a time. */
  function prepareDuring<Gait extends string>(
    strides: readonly leggedStrides.IStride<Gait>[],
  ): (t: number) => leggedStrides.IStride<Gait> {
    const strideBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        strides.length,
        (index: number): number => strides[index]!.start,
      );
    return (t: number): leggedStrides.IStride<Gait> =>
      strides[Math.max(0, strideBy(t) - 1)]!;
  }

  /*
   * The plan's cues in film-second order: each touchdown and lift-off, each
   * pair landing together, and each change of gait or lead where it takes
   * effect. A foot standing at the start gives no touchdown cue, and none is
   * named past the `horizon`, the end of a trajectory that ends moving.
   */
  function cues<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    strides: readonly leggedStrides.IStride<Gait>[],
    stances: readonly IAutoMovieMotionLegged.IStance<Effector>[],
    landed: readonly (readonly number[])[],
    start: number,
    horizon: number,
  ): IAutoMovieMotionEntityPlan.IInstant[] {
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    for (const entry of stances) {
      if (entry.start > start && entry.start <= horizon)
        instants.push({
          name: `${entry.effector}On${entry.count}`,
          time: entry.start,
        });
      if (entry.end !== Infinity && entry.end > start && entry.end <= horizon)
        instants.push({
          name: `${entry.effector}Off${entry.count}`,
          time: entry.end,
        });
    }
    const counts = {
      left: { Diagonal: 0, Lateral: 0 },
      right: { Diagonal: 0, Lateral: 0 },
    };
    for (const stride of strides) {
      for (const { fore, pair } of leggedTable.pairs(reading, stride.slots)) {
        const time: number = landed[stride.index]![fore]!;
        if (Number.isNaN(time) || time <= start) continue;
        const type: "Diagonal" | "Lateral" =
          pair.type === "diagonal" ? "Diagonal" : "Lateral";
        const count: number = ++counts[pair.side][type];
        instants.push({
          name: `${pair.side}${type}On${count}`,
          time,
        });
      }
      const before: leggedStrides.IStride<Gait> | undefined =
        strides[stride.index - 1];
      if (before === undefined) continue;
      if (before.gait !== stride.gait)
        instants.push({
          name: `gait:${before.gait}-${stride.gait}`,
          time: stride.start,
        });
      else if (before.lead !== stride.lead)
        instants.push({
          name: `lead:${before.lead}-${stride.lead}`,
          time: stride.start,
        });
    }
    return instants.sort(
      (
        a: IAutoMovieMotionEntityPlan.IInstant,
        b: IAutoMovieMotionEntityPlan.IInstant,
      ): number => a.time - b.time,
    );
  }
}
