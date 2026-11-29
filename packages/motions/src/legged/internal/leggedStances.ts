import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCourse,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import type { leggedStrides } from "./leggedStrides";
import { leggedTable } from "./leggedTable";

/*
 * Every foot's stances from the strides, and the cues they give.
 *
 * Each stride lands each foot once: at its touchdown turn of the stride's own
 * clock, lifting a duty factor of a stride later. Before the first stride a
 * virtual stride of the same row says which feet stand at the start. From a
 * stand every foot is down at the start, and a foot whose virtual stance has
 * already ended stays down through its first stride's stance: the feet then
 * lift one by one in the gait's order, the first at the start.
 *
 * At a stop (a pause on the course, or its end) the stride clock stands still.
 * A foot in the air then finishes its swing at the gait's slowest cadence and
 * stays down until its stance's lift-off after the stop, or for good at the
 * course's end, so the animal halts square on all four feet (a halt fades in
 * and ends square, FEI Dressage Judging Manual 2024).
 */
export namespace leggedStances {
  export interface IResult<Effector extends string> {
    stances: IAutoMovieMotionLegged.IStance<Effector>[];
    instants: IAutoMovieMotionEntityPlan.IInstant[];
  }

  export interface IProps<Gait extends string, Effector extends string> {
    reading: leggedTable.IReading<Gait, Effector>;
    strides: readonly leggedStrides.IStride<Gait>[];
    course: IAutoMovieMotionCourse.IPlan;
    standing: boolean;
  }

  export function plan<Gait extends string, Effector extends string>(
    props: IProps<Gait, Effector>,
  ): IResult<Effector> | IAutoMovieMotionLegged.IFailure {
    const { reading, strides, course } = props;
    const limbs: readonly IAutoMovieGaitTable.ILimb<Effector>[] =
      reading.table.limbs;
    const first: leggedStrides.IStride<Gait> = strides[0]!;
    const start: number = first.start;
    const stops: number[] = course.instants
      .filter(
        (instant: IAutoMovieMotionCourse.IPlanInstant): boolean =>
          /^stop\d*$/.test(instant.label) &&
          course.at(instant.seconds).speed === 0,
      )
      .map(
        (instant: IAutoMovieMotionCourse.IPlanInstant): number =>
          instant.seconds,
      );

    const stances: IAutoMovieMotionLegged.IStance<Effector>[] = [];
    // Each stride's touchdown second per limb, for the pairs' cues; NaN where a foot did not land.
    const landed: number[][] = strides.map((): number[] =>
      limbs.map((): number => NaN),
    );
    for (let e: number = 0; e < limbs.length; ++e) {
      const effector: Effector = limbs[e]!.effector;
      const own: IAutoMovieMotionLegged.IStance<Effector>[] = [];
      // The virtual stance before the first stride, its lift-off summed as the
      // departure offset is (`leggedStrides`), so the first foot to move lifts
      // exactly at the start.
      const lift: number =
        first.base + (first.slots[e]!.touchdown + first.slots[e]!.duty - 1);
      const now: number = first.cycle.turns(start);
      let pending: number | null = null;
      if (lift >= now)
        own.push(stance(effector, -1, start, first.cycle.when(lift)));
      else if (props.standing) pending = start;
      else own.push(stance(effector, -1, start, start));
      // One stride past the last, on its clock, lands a foot still in the air
      // when the course stops for good.
      const last: leggedStrides.IStride<Gait> = strides[strides.length - 1]!;
      const after: leggedStrides.IStride<Gait> = {
        ...last,
        index: last.index + 1,
        base: last.base + last.span,
        span: 1,
      };
      for (const stride of [...strides, after]) {
        const slot: leggedTable.ISlot = stride.slots[e]!;
        let touchdown: number = stride.cycle.when(stride.base + slot.touchdown);
        const liftoff: number = stride.cycle.when(
          stride.base + slot.touchdown + slot.duty,
        );
        if (pending !== null) {
          // Standing at the start: this stance began then.
          own.push(stance(effector, stride.index, pending, liftoff));
          pending = null;
          continue;
        }
        const before: IAutoMovieMotionLegged.IStance<Effector> | undefined =
          own[own.length - 1];
        const stop: number | undefined = stops.find(
          (second: number): boolean =>
            before !== undefined && before.end <= second && second < touchdown,
        );
        if (stop !== undefined)
          touchdown = Math.min(
            touchdown,
            stop +
              remaining(strides, stride, slot, stop) *
                halt(reading, strides, stop),
          );
        if (touchdown === Infinity) break;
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
        if (stride !== after) landed[stride.index]![e] = touchdown;
      }
      own.forEach(
        (entry: IAutoMovieMotionLegged.IStance<Effector>, k: number): void => {
          entry.count = k + 1;
        },
      );
      stances.push(...own);
    }
    stances.sort(
      (
        a: IAutoMovieMotionLegged.IStance<Effector>,
        b: IAutoMovieMotionLegged.IStance<Effector>,
      ): number =>
        a.start - b.start ||
        limbIndex(limbs, a.effector) - limbIndex(limbs, b.effector),
    );
    return {
      stances,
      instants: cues(reading, strides, stances, landed, start),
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

  function limbIndex<Effector extends string>(
    limbs: readonly IAutoMovieGaitTable.ILimb<Effector>[],
    effector: Effector,
  ): number {
    return limbs.findIndex(
      (limb: IAutoMovieGaitTable.ILimb<Effector>): boolean =>
        limb.effector === effector,
    );
  }

  /*
   * The strides of swing a foot still had to go when the clock stopped: its
   * touchdown's place in the plan's strides less the clock's at the stop.
   */
  function remaining<Gait extends string>(
    strides: readonly leggedStrides.IStride<Gait>[],
    stride: leggedStrides.IStride<Gait>,
    slot: leggedTable.ISlot,
    stop: number,
  ): number {
    const at: leggedStrides.IStride<Gait> = during(strides, stop);
    const now: number = at.index + (at.cycle.turns(stop) - at.base) / at.span;
    return Math.max(0, stride.index + slot.touchdown / stride.span - now);
  }

  /* The slowest stride time of the gait in force at a second. */
  function halt<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    strides: readonly leggedStrides.IStride<Gait>[],
    second: number,
  ): number {
    return leggedTable.slowest(reading, during(strides, second).gait);
  }

  /* The stride in progress at a second. */
  function during<Gait extends string>(
    strides: readonly leggedStrides.IStride<Gait>[],
    second: number,
  ): leggedStrides.IStride<Gait> {
    let low: number = 0;
    let high: number = strides.length - 1;
    while (low < high) {
      const middle: number = (low + high + 1) >> 1;
      if (strides[middle]!.start <= second) low = middle;
      else high = middle - 1;
    }
    return strides[low]!;
  }

  /*
   * The plan's cues in film-second order: each touchdown and lift-off, each
   * pair landing together, and each change of gait or lead where it takes
   * effect. A foot standing at the start gives no touchdown cue.
   */
  function cues<Gait extends string, Effector extends string>(
    reading: leggedTable.IReading<Gait, Effector>,
    strides: readonly leggedStrides.IStride<Gait>[],
    stances: readonly IAutoMovieMotionLegged.IStance<Effector>[],
    landed: readonly (readonly number[])[],
    start: number,
  ): IAutoMovieMotionEntityPlan.IInstant[] {
    const limbs: readonly IAutoMovieGaitTable.ILimb<Effector>[] =
      reading.table.limbs;
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    for (const entry of stances) {
      if (entry.start > start)
        instants.push({
          name: `${entry.effector}On${entry.count}`,
          seconds: entry.start,
        });
      if (entry.end !== Infinity && entry.end > start)
        instants.push({
          name: `${entry.effector}Off${entry.count}`,
          seconds: entry.end,
        });
    }
    const counts: Map<string, number> = new Map();
    for (const stride of strides) {
      for (const pair of leggedTable.pairs(reading, stride.slots)) {
        const second: number =
          landed[stride.index]![limbIndex(limbs, pair.fore)]!;
        if (Number.isNaN(second) || second <= start) continue;
        const name: string = `${pair.side}${pair.type === "diagonal" ? "Diagonal" : "Lateral"}On`;
        const count: number = (counts.get(name) ?? 0) + 1;
        counts.set(name, count);
        instants.push({ name: `${name}${count}`, seconds: second });
      }
      const before: leggedStrides.IStride<Gait> | undefined =
        strides[stride.index - 1];
      if (before === undefined) continue;
      if (before.gait !== stride.gait)
        instants.push({
          name: `gait:${before.gait}-${stride.gait}`,
          seconds: stride.start,
        });
      else if (before.lead !== stride.lead)
        instants.push({
          name: `lead:${before.lead}-${stride.lead}`,
          seconds: stride.start,
        });
    }
    return instants.sort(
      (
        a: IAutoMovieMotionEntityPlan.IInstant,
        b: IAutoMovieMotionEntityPlan.IInstant,
      ): number => a.seconds - b.seconds,
    );
  }
}
