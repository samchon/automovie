import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanTime } from "../../internal/frame-composition/prepareReadHumanTime";

/*
 * Whether one placed action may be cut into the next: the interrupt row that
 * legalises the cut, read from the two motions' cancel tables.
 */
export namespace HumanSegmentCut {
  /*
   * The interrupt row that legalises entering an action at a second, or
   * undefined when nothing is interrupted.
   * Parameter subject: The person, for messages.
   * Parameter previous: The person's previous action.
   * Parameter before: Its schedule entry.
   * Parameter name: The action entered.
   * Parameter start: The entry second.
   * Parameter accepts: The entered action's own table of what may be cut into it.
   * Returns: The row, or undefined for a first action, a gap or a natural end.
   * When the previous action is cut outside every legal window,
   * listing them.
   */
  export function row(
    props: IEntered,
  ): IAutoMovieMotionHumanInterruptRow | undefined {
    const { subject, previous, before, name }: IEntered = props;
    if (previous === undefined || before === undefined) return undefined;
    const cut: ICut | undefined = find(previous, before, props);
    if (cut === undefined || cut.row !== undefined) return cut?.row;
    const { rows, share } = cut;
    const legal: string =
      rows.length === 0
        ? "none declared"
        : rows
            .map(
              (r: IAutoMovieMotionHumanInterruptRow): string => {
                const marker: string = r.kind === "phase" && r.marker !== undefined
                  ? `: ${r.marker}`
                  : "";
                return `[${r.window.start}, ${r.window.end}] (${r.kind}${marker})`;
              },
            )
            .join(", ");
    const next: string[] = Object.keys(previous.motion.interrupts);
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      performer: subject,
      axis: "cut",
      value: share,
      feasible: {
        kind: "alternatives",
        values: rows.map(
          (r: IAutoMovieMotionHumanInterruptRow): string =>
            `[${r.window.start}, ${r.window.end}]`,
        ),
      },
      reason: `${previous.name} cannot be cut into ${name} at share ${share.toFixed(3)} of itself; its legal windows into ${name}: ${legal}`,
      fix:
        rows.length === 0
          ? `let ${previous.name} end before ${name}, or cut it into an action it declares a window for (${next.join(", ") || "none"})`
          : `cut ${previous.name} inside one of those windows (a share or an event name of it), on its marker when the row names one, or let it end`,
    });
  }

  /*
   * The interrupt row that legalises entering an action at a second, as `row`
   * reads it, without refusing a cut outside every window. An alignment trial
   * reads it (`HumanPerformancePlace.place`): the trial only measures the time
   * to the synced instant, and the cut is checked once, where the action is
   * placed at the start the alignment settles on. Godot's state machine
   * (7c97c297, `scene/animation/animation_node_state_machine.cpp`) checks a
   * transition's switch mode only at the switch it takes
   * (`_can_transition_to_next`), and its look-ahead reads the next state's
   * remaining length in a test-only pass that applies nothing
   * (`_transition_to_next_recursive`).
   * Parameter props: The entry.
   * Returns: The row, or undefined for a first action, a gap, a natural end
   * or a cut no window legalises.
   */
  export function provisional(
    props: IEntered,
  ): IAutoMovieMotionHumanInterruptRow | undefined {
    const { previous, before }: IEntered = props;
    return previous === undefined || before === undefined
      ? undefined
      : find(previous, before, props)?.row;
  }

  /* The target's entry in local seconds, at its earliest matching phase event. */
  export function entry(
    motion: Pick<IAutoMovieMotionHumanPrepared, "events" | "end">,
    cut: IAutoMovieMotionHumanInterruptRow,
  ): number {
    const marker: string | undefined =
      cut.kind === "phase" ? cut.marker : undefined;
    if (marker === undefined) return prepareReadHumanTime(motion)(cut.entry);
    let first: IAutoMovieMotionEvent | undefined;
    for (const event of motion.events)
      if (
        matches(event.name, marker) &&
        (first === undefined || event.time < first.time)
      )
        first = event;
    if (first === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "cut",
        axis: "event",
        value: marker,
        feasible: {
          kind: "alternatives",
          values: motion.events.map(({ name }: IAutoMovieMotionEvent): string => name),
        },
        reason: `the target action publishes no phase marker ${marker}`,
        fix: "use a marker published by both actions",
      });
    return first.time;
  }

  /*
   * An entry to admit: the person, their previous action and its schedule entry,
   * the action entered, its second and the cuts it accepts.
   */
  export interface IEntered {
    subject: string;
    previous: IPrevious | undefined;
    before: IBefore | undefined;
    name: AutoMovieMotionHumanActionKey;
    start: number;
    accepts: IAutoMovieMotionHumanPreparedCuts;
    family: AutoMovieMotionHumanActionKey;
  }

  /*
   * What a cut reads of the action it leaves.
   */
  export type IPrevious = Pick<
    IAutoMovieMotionHumanSegment,
    "name" | "offset" | "end" | "motion"
  >;

  /*
   * What `row` reads of the previous action's schedule entry: its cut and end.
   */
  export type IBefore = Pick<IAutoMovieScheduleEntry, "cut" | "end">;
}

/*
 * A cut of the previous action: the share of it at the cut, the rows that
 * may legalise it and the row that does, if any.
 */
interface ICut {
  share: number;
  rows: readonly IAutoMovieMotionHumanInterruptRow[];
  row: IAutoMovieMotionHumanInterruptRow | undefined;
}

/*
 * The cut entering an action at a second makes of the previous action, or
 * undefined when it makes none (a gap or a natural end).
 */
function find(
  previous: HumanSegmentCut.IPrevious,
  before: HumanSegmentCut.IBefore,
  props: HumanSegmentCut.IEntered,
): ICut | undefined {
  const { name, start, accepts, family }: HumanSegmentCut.IEntered = props;
  // An action aligned to an instant may start while the previous one still
  // runs; that ends the previous one there, which is a cut like any other.
  const into: boolean = start < previous.end - 1e-9;
  if (
    !into &&
    (before.cut === undefined || Math.abs(before.end - start) > 1e-9)
  )
    return undefined;
  const time: number = (into ? start : previous.end) - previous.offset;
  const share: number = time / previous.motion.end;
  // The source's row for this action, then what the entered action accepts
  // from this source, then either side's rule for every action. A row of
  // an action is read under its own name first and its family's after.
  const rows: readonly IAutoMovieMotionHumanInterruptRow[] =
    previous.motion.interrupts[name] ??
    previous.motion.interrupts[family] ??
    accepts[previous.name] ??
    accepts[previous.motion.family ?? previous.name] ??
    previous.motion.interrupts.any ??
    accepts.any ??
    [];
  const second: ReturnType<typeof prepareReadHumanTime> =
    prepareReadHumanTime(previous.motion);
  const tolerance: number = 1e-9 * previous.motion.end;
  const row: IAutoMovieMotionHumanInterruptRow | undefined = rows.find(
    (r: IAutoMovieMotionHumanInterruptRow): boolean => {
      const a: number = second(r.window.start);
      const b: number = second(r.window.end);
      if (time < a - tolerance || time > b + tolerance) return false;
      const marker: string | undefined =
        r.kind === "phase" ? r.marker : undefined;
      return (
        marker === undefined ||
        previous.motion.events.some(
          (event: IAutoMovieMotionEvent): boolean =>
            Math.abs(event.time - time) <= tolerance && matches(event.name, marker),
        )
      );
    },
  );
  return { share, rows, row };
}

/* A phase marker is exact or followed only by its published occurrence number. */
function matches(name: string, marker: string): boolean {
  return (
    name === marker ||
    (name.startsWith(marker) && /^\d+$/.test(name.slice(marker.length)))
  );
}
