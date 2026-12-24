import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

const WINDOWS: Readonly<Record<
  IAutoMovieMotionHumanCut.Window,
  IAutoMovieMotionHumanInterruptRow.IWindow
>> = {
  anytime: { start: 0, end: 1 },
  fromStroke: { start: "stroke", end: 1 },
  fromStrokeEnd: { start: "strokeEnd", end: 1 },
  fromRelax: { start: "relax", end: 1 },
};

/** Declare the legal transitions from one action, leaving event times to the compiler. */
export namespace AutoMovieMotionHumanCut {
  /** Scene-authored seconds for each named transition. */
  export type IBlends = Readonly<Record<IAutoMovieMotionHumanCut.Blend, number>>;

  /** Read the scene's duration for a named transition, from {@link IBlends} or the scene's own names. */
  export function blend<Blends extends Readonly<Record<string, number>>>(
    name: keyof Blends & string,
    seconds: Blends,
  ): Blends[keyof Blends & string] {
    return seconds[name];
  }

  /** Name a legal source window and the instant to enter in the next action. */
  export function row(
    props: IAutoMovieMotionHumanCut.IRow,
    seconds: IBlends,
  ): IAutoMovieMotionHumanInterruptRow {
    const { window, kind = "inertialize", entry = 0, keep, marker } = props;
    return {
      window: typeof window === "string" ? { ...WINDOWS[window] } : window,
      kind, entry,
      ...(keep === undefined ? {} : { keep }),
      ...(marker === undefined ? {} : { marker }),
      ...(props.blend === undefined ? {} : {
        blend: typeof props.blend === "number" ? props.blend : blend(props.blend, seconds),
      }),
    };
  }

  /**
   * Keep each target's windows in the order the scene gives them. The target `any`
   * holds for every action.
   *
   * @todo Waits for an interruption that is decided by the channels and contacts two
   *   actions share. Then a row says what is freed when, and names no action.
   */
  export function table(
    props: IAutoMovieMotionHumanCut.ITable,
    seconds: IBlends,
  ): IAutoMovieMotionHumanActionLaw["interrupts"] {
    const result: Record<string, IAutoMovieMotionHumanInterruptRow[]> = {};
    for (const action of props.rows) {
      const target = action.target;
      if (!Object.hasOwn(result, target))
        Object.defineProperty(result, target, { value: [], enumerable: true });
      result[target]!.push(row(action, seconds));
    }
    return result;
  }

  /** Leave and enter two cycles at the marker they share. */
  export function phase(
    props: IAutoMovieMotionHumanCut.IPhase,
  ): IAutoMovieMotionHumanCut.IRow {
    return { ...props, kind: "phase", entry: props.marker };
  }
}
