import { useEffect, useReducer } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IInspectorHeading } from "./IInspectorHeading";
import { readInspectorHeading } from "./readInspectorHeading";

/**
 * A panel's heading, asked again when a report it read changes. Its section is
 * drawn again only when the answer is another one.
 */
export function useInspectorHeading(
  panel: IAutoMovieViewerInspectorPanel,
  context: IAutoMovieViewerInspectorPanel.IContext,
): IInspectorHeading {
  const [, draw] = useReducer((count: number): number => count + 1, 0);
  const heading: IInspectorHeading = readInspectorHeading(panel, context);
  useEffect((): (() => void) => {
    const { reports }: IAutoMovieViewerInspectorPanel.IContext = context;
    function changed(): void {
      if (!equals(readInspectorHeading(panel, context), heading)) draw();
    }
    const stops: (() => void)[] = heading.reads.map(
      ({ kind }: IInspectorHeading.IRead): (() => void) =>
        reports.subscribe(kind, changed),
    );
    // A report may have come between the drawing and this effect.
    if (
      heading.reads.some(
        ({ kind, value }: IInspectorHeading.IRead): boolean =>
          !Object.is(reports.read(kind), value),
      )
    )
      changed();
    return (): void => {
      for (const stop of stops) stop();
    };
  });
  return heading;
}

/** Whether two answers show the same section and depend on the same reports. */
function equals(a: IInspectorHeading, b: IInspectorHeading): boolean {
  return (
    a.applies === b.applies &&
    a.note === b.note &&
    a.open === b.open &&
    a.error === b.error &&
    a.reads.length === b.reads.length &&
    a.reads.every(
      ({ kind }: IInspectorHeading.IRead, index: number): boolean =>
        kind.id === b.reads[index]!.kind.id,
    )
  );
}
