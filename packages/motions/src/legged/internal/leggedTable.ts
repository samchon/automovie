import {
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
} from "@automovie/interface";

/*
 * Reading a species gait table at one body: its speeds and stride times scaled
 * to the body's height, each gait's stride-length rows for the stride clock,
 * its duty factors at a speed, its footfall row for a lead, which of its feet
 * land together, and the gait a speed calls for.
 *
 * A table states stride time by speed, the measure gait studies report; the
 * stride clock reads stride length, `L = v T`, at the same rows, interpolated
 * linearly in speed between them (`AutoMovieEngineMotionCycle.fromDistance`).
 */
export namespace leggedTable {
  /* A table read at one body. */
  export interface IReading<Gait extends string, Effector extends string> {
    table: IAutoMovieGaitTable<Gait, Effector, string>;
    pairs: readonly string[];
    quadruped: boolean;
    /* The speed and time scale, `sqrt(withers / reference)`, or 1 for an absolute table. */
    scale: number;
    tempo: number;
    hip: number;
    mass: number | undefined;
  }

  export function read<Gait extends string, Effector extends string>(
    props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
  ): IReading<Gait, Effector> {
    let tempo: number = props.body.tempo ?? 0;
    if (props.body.tempo === undefined && props.seed !== undefined) {
      const seed: string = AutoMovieEngineRandom.deriveSeed(
        props.seed,
        "legged",
        "tempo",
      );
      tempo = 2 * AutoMovieEngineRandom.createRandom(seed).float(0) - 1;
    }
    const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
      props.table.limbs;
    const pairs: readonly string[] = [
      ...new Set(limbs.map((limb): string => limb.pair)),
    ];
    const quadruped: boolean =
      limbs.length === 4 &&
      (["fore", "hind"] as const).every((pair: "fore" | "hind"): boolean =>
        (["left", "right"] as const).every((side: "left" | "right"): boolean =>
          limbs.some(
            (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
              limb.pair === pair && limb.side === side,
          ),
        ),
      );
    return {
      table: props.table,
      pairs: quadruped ? ["fore", "hind"] : pairs,
      quadruped,
      scale: scale(props.table, props.body.withers),
      tempo,
      hip: props.body.hip,
      mass: props.body.mass,
    };
  }

  /* One foot's place in a stride: its touchdown share in (0, 1] and its duty factor. */
  export interface ISlot {
    touchdown: number;
    duty: number;
  }

  /*
   * A pair of a fore and a hind whose touchdowns differ by less than this many
   * strides lands together, and the two feet of a pair whose touchdowns are
   * within this many strides of half a stride apart are evenly spaced. Every
   * measured table sits far from the boundary: the camel, deer and ox walks'
   * fore pairs are within 0.011 of half a stride and their diagonal and lateral
   * neighbours more than 0.1 apart, while the horse's canter and gallop leads
   * are at least 0.23 from half and its trot's diagonals coincide exactly.
   */
  export const TOGETHER: number = 0.1;

  export function gait<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): IAutoMovieGaitTable.IGait<Effector, string> {
    // Callers admit gait names against the table before reading.
    return reading.table.gaits[name]!;
  }

  /* A gait's inclusive speed range at the body. */
  export function range<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): IAutoMovieMotionLegged.IRange {
    const rows: readonly IAutoMovieGaitTable.IRow<string>[] =
      gait(reading, name).rows;
    return {
      type: "range",
      minimum: rows[0]!.speed * reading.scale,
      maximum: rows[rows.length - 1]!.speed * reading.scale,
      unit: "m/s",
    };
  }

  /*
   * A gait's stride-length rows at the body: each row's speed and stride time
   * scaled by the body's height, the stride time moved through its spread by
   * the body's tempo, and their product the stride length.
   */
  export function strides<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): IAutoMovieMotionCycle.IStride[] {
    return gait(reading, name).rows.map(
      (row: IAutoMovieGaitTable.IRow<string>): IAutoMovieMotionCycle.IStride => {
        const speed: number = row.speed * reading.scale;
        const time: number =
          (row.stride + reading.tempo * row.deviation) * reading.scale;
        return { speed, length: speed * time };
      },
    );
  }

  /* A gait's slowest stride time at the body, seconds: the cadence a halting foot finishes its swing at. */
  export function slowest<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): number {
    const row: IAutoMovieGaitTable.IRow<string> = gait(reading, name).rows[0]!;
    return (row.stride + reading.tempo * row.deviation) * reading.scale;
  }

  /*
   * A gait's duty factors by named pair: each row's stance over its
   * stride time, interpolated linearly at the equivalent reference speed and
   * held beyond the first and last rows. Duty factors are ratios, unchanged by
   * the height scaling and taken before tempo, as the table's spread describes
   * stride time alone.
   */
  export function prepareDuties<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): IDuties | IAutoMovieMotionLeggedFailure {
    const rows: readonly IAutoMovieGaitTable.IRow<string>[] =
      gait(reading, name).rows;
    const points: IDutyPoint[] = [];
    for (let index: number = 0; index < rows.length; ++index) {
      const row: IAutoMovieGaitTable.IRow<string> = rows[index]!;
      const duties: number[] = [];
      for (const pair of reading.pairs) {
        const stance: number | undefined =
          row.stances !== undefined && Object.hasOwn(row.stances, pair)
            ? row.stances[pair]
            : undefined;
        if (stance !== undefined && !(stance > 0 && stance < row.stride))
          return {
            success: false,
            axis: `table.gaits.${name}.rows[${index}].stances.${pair}`,
            value: stance,
            feasible: {
              type: "range",
              minimum: 0,
              maximum: row.stride,
              unit: "s",
            },
            reason: "a stance leaves positive time for both contact and swing",
            fix: `give a contact duration above 0 and below ${row.stride} seconds`,
          };
        duties.push(
          (stance ?? (pair === "hind" ? row.hindStance : undefined) ?? row.stance) /
            row.stride,
        );
      }
      // TOWR d6c6787 (gait_generator.h) keeps durations by end effector.
      points.push({ speed: row.speed, duties });
    }
    // The first row pair whose upper row a speed does not pass; the last pair
    // when it passes them all.
    const pairAt: (at: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        points.length - 2,
        (index: number): number => points[index + 1]!.speed,
      );
    return (speed: number): readonly number[] => {
      const at: number = speed / reading.scale;
      const k: number = pairAt(at);
      const low = points[k]!;
      const high = points[Math.min(k + 1, points.length - 1)]!;
      const ratio: number =
        high === low
          ? 0
          : Math.min(
              1,
              Math.max(0, (at - low.speed) / (high.speed - low.speed)),
            );
      return low.duties.map(
        (duty: number, i: number): number =>
          (1 - ratio) * duty + ratio * high.duties[i]!,
      );
    };
  }

  /*
   * Whether a gait is leaded: Hildebrand's asymmetrical gait, whose fore or
   * hind pair does not land half a stride apart.
   */
  export function leaded<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
  ): boolean {
    if (!reading.quadruped) return false;
    const phases: Readonly<Record<Effector, number>> = gait(
      reading,
      name,
    ).phases;
    return (["fore", "hind"] as const).some(
      (pair: "fore" | "hind"): boolean => {
        const left: IAutoMovieGaitTable.ILimb<Effector, string> = limb(
          reading,
          pair,
          "left",
        );
        const right: IAutoMovieGaitTable.ILimb<Effector, string> = limb(
          reading,
          pair,
          "right",
        );
        const apart: number = wrap(
          phases[right.effector] - phases[left.effector],
        );
        return Math.abs(apart - 0.5) > TOGETHER;
      },
    );
  }

  /*
   * A gait's footfall row for a lead at a speed, in the table's limb order:
   * each foot's touchdown share, 0 mapped to 1 so a stride ends with its
   * reference foot's touchdown, and its duty factor. A right lead mirrors a
   * leaded gait's left-lead phases limb for limb, so its leading fore lands at
   * the stride's end as the left lead's does; a gait without a lead reads its
   * phases as given.
   */
  export function prepareRow<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    name: Gait,
    lead: IAutoMovieMotionLegged.Lead,
    duties: IDuties,
  ): (speed: number) => ISlot[] {
    const phases: Readonly<Record<Effector, number>> = gait(
      reading,
      name,
    ).phases;
    const mirrored: boolean = lead === "right" && leaded(reading, name);
    // Each foot's touchdown and the pair whose duty it takes, in the table's
    // limb order.
    const feet: { touchdown: number; pair: number }[] =
      reading.table.limbs.map(
        (
          entry: IAutoMovieGaitTable.ILimb<Effector, string>,
        ): { touchdown: number; pair: number } => {
          const source: Effector = mirrored
            ? limb(
                reading,
                entry.pair,
                entry.side === "left" ? "right" : "left",
              ).effector
            : entry.effector;
          const phase: number = wrap(phases[source]);
          return {
            touchdown: phase === 0 ? 1 : phase,
            pair: reading.pairs.indexOf(entry.pair),
          };
        },
      );
    return (speed: number): ISlot[] => {
      const duty: readonly number[] = duties(speed);
      return feet.map(
        (foot: { touchdown: number; pair: number }): ISlot => ({
          touchdown: foot.touchdown,
          duty: duty[foot.pair]!,
        }),
      );
    };
  }

  /*
   * The diagonal and lateral pairs of a footfall row: a fore and a hind whose
   * touchdowns differ by less than `TOGETHER` of a stride.
   */
  export function pairs<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    slots: readonly ISlot[],
  ): { fore: number; pair: IAutoMovieMotionLegged.IPair<Effector> }[] {
    const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
      reading.table.limbs;
    // Each pair with the table's index of its fore limb.
    const found: {
      fore: number;
      pair: IAutoMovieMotionLegged.IPair<Effector>;
    }[] = [];
    limbs.forEach(
      (fore: IAutoMovieGaitTable.ILimb<Effector, string>, i: number): void => {
        if (fore.pair !== "fore") return;
        limbs.forEach(
          (hind: IAutoMovieGaitTable.ILimb<Effector, string>, j: number): void => {
            if (hind.pair !== "hind") return;
            const apart: number = wrap(
              slots[j]!.touchdown - slots[i]!.touchdown,
            );
            if (Math.min(apart, 1 - apart) >= TOGETHER) return;
            found.push({
              fore: i,
              pair: {
                type: fore.side === hind.side ? "lateral" : "diagonal",
                side: fore.side,
                fore: fore.effector,
                hind: hind.effector,
              },
            });
          },
        );
      },
    );
    return found;
  }

  /*
   * The speed at which a gait is changed into from the one below it in the
   * table's order, by its rule: on the Froude number of the hip height, a
   * reference animal's speed scaled by the mass ratio, a stated speed scaled
   * with the table, or the middle of the two gaits' common range.
   */
  export function point<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    low: Gait,
    high: Gait,
  ): number {
    const rule: IAutoMovieGaitTable.IChange = gait(reading, high).change!;
    if (rule.type === "froude")
      return Math.sqrt(
        rule.froude * AutoMovieEngineGravity.STANDARD * reading.hip,
      );
    if (rule.type === "mass")
      return rule.speed * (reading.mass! / rule.mass) ** rule.exponent;
    if (rule.type === "speed") return rule.speed * reading.scale;
    const a: IAutoMovieMotionLegged.IRange = range(reading, low);
    const b: IAutoMovieMotionLegged.IRange = range(reading, high);
    return (
      (Math.max(a.minimum!, b.minimum!) + Math.min(a.maximum!, b.maximum!)) / 2
    );
  }

  /*
   * The ordered gait a speed calls for from the gait in force: up past a change
   * point by the table's hysteresis (inclusive for a stated speed, strict for
   * the other rules), down below it by as much, so a speed hovering at a
   * boundary keeps its gait.
   */
  export function prepareCalled<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
  ): (speed: number, from: number) => number {
    const order: readonly Gait[] = reading.table.order;
    const gap: number = reading.table.hysteresis * reading.scale;
    // Each change point and whether its boundary is inclusive, from the gait
    // at that place of the order to the one above it.
    const changes: { point: number; inclusive: boolean }[] = order
      .slice(1)
      .map((higher: Gait, k: number): { point: number; inclusive: boolean } => ({
        point: point(reading, order[k]!, higher),
        inclusive: gait(reading, higher).change!.type === "speed",
      }));
    // The gait in force and the one called for are places of the order.
    return (speed: number, from: number): number => {
      let k: number = Math.max(0, from);
      while (k < order.length - 1) {
        const boundary: number = changes[k]!.point + gap;
        if (changes[k]!.inclusive ? speed < boundary : speed <= boundary) break;
        k++;
      }
      while (k > 0 && speed < changes[k - 1]!.point - gap) k--;
      return k;
    };
  }

  /* A ratio of a stride reduced to [0, 1). */
  export function wrap(ratio: number): number {
    return ratio - Math.floor(ratio);
  }

  function scale(
    table: Pick<IAutoMovieGaitTable, "scaling" | "reference">,
    withers: number,
  ): number {
    return table.scaling === "absolute"
      ? 1
      : Math.sqrt(withers / table.reference);
  }

  type IDuties = (speed: number) => readonly number[];

  interface IDutyPoint {
    speed: number;
    duties: readonly number[];
  }

  /*
   * The limb of a pair and side. The table admits one fore and one hind on
   * each side.
   */
  function limb<Gait extends string, Effector extends string>(
    reading: IReading<Gait, Effector>,
    pair: string,
    side: "left" | "right",
  ): IAutoMovieGaitTable.ILimb<Effector, string> {
    return reading.table.limbs.find(
      (entry: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
        entry.pair === pair && entry.side === side,
    )!;
  }
}
