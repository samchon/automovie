import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/** Indexes owned by one performance, updated as declarations and actions enter it. */
export namespace HumanPerformanceIndex {
  const indexes: WeakMap<object, IIndex> = new WeakMap();

  export interface IIndex {
    readonly people: Map<string, number>;
    readonly props: Map<string, number>;
    readonly anchors: Map<
      string,
      IAutoMovieMotionHumanPerformanceState.IPlacedSubject
    >;
    readonly actions: Map<IAutoMovieMotionHumanSegment.IPerson, IActions>;
  }

  export interface IActions {
    readonly occurrences: Map<string, number>;
    readonly segments: Map<number, IAutoMovieMotionHumanSegment>;
    readonly overlays: Map<number, IAutoMovieMotionHumanSegment>;
  }

  /** Bind the owned collections to the constructed state before placement. */
  export function bind(state: IAutoMovieMotionHumanPerformanceState): IIndex {
    const index: IIndex = {
      people: new Map(),
      props: new Map(),
      anchors: new Map(),
      actions: new Map(),
    };
    indexes.set(state, index);
    return index;
  }

  /** Copies and views resolve from the collections they supply. */
  export function of(state: object): IIndex | undefined {
    return indexes.get(state);
  }

  export function place(
    state: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
    riding: boolean,
    anchor: IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined,
  ): void {
    const index: IIndex | undefined = of(state);
    if (index === undefined) return;
    let actions: IActions | undefined = index.actions.get(person);
    if (actions === undefined) {
      actions = {
        occurrences: new Map(),
        segments: new Map(),
        overlays: new Map(),
      };
      index.actions.set(person, actions);
    }
    actions.occurrences.set(
      segment.id,
      (actions.occurrences.get(segment.id) ?? 0) + 1,
    );
    const placed: IActions["segments"] = riding
      ? actions.overlays
      : actions.segments;
    if (!placed.has(segment.entry)) placed.set(segment.entry, segment);
    if (anchor !== undefined) index.anchors.set(anchor.id, anchor);
  }

  export function occurrence(
    state: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    id: string,
  ): number {
    const index: IIndex | undefined = of(state);
    if (index !== undefined)
      return index.actions.get(person)?.occurrences.get(id) ?? 0;
    let count: number = 0;
    for (const segment of person.segments) if (segment.id === id) ++count;
    for (const overlay of person.overlays) if (overlay.id === id) ++count;
    return count;
  }

}
