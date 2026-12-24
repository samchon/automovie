import { useCallback, useMemo, useSyncExternalStore } from "react";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";

/**
 * Read the newest report of one kind in a component, which is drawn again when
 * that kind changes and for no other report.
 */
export function useInspectorReport<T>(
  reports: IAutoMovieViewerInspectorReports,
  kind: IAutoMovieViewerInspectorReports.IKind<T>,
): T {
  // A kind written inside the component is a new object in every drawing.
  const held: IAutoMovieViewerInspectorReports.IKind<T> = useMemo(
    (): IAutoMovieViewerInspectorReports.IKind<T> => kind,
    [kind.id],
  );
  const read = useCallback((): T => reports.read(held), [reports, held]);
  return useSyncExternalStore(
    useCallback(
      (listener: () => void): (() => void) => reports.subscribe(held, listener),
      [reports, held],
    ),
    read,
    read,
  );
}
