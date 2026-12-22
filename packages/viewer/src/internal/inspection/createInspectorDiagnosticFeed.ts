import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IInspectorDiagnosticFeed } from "./IInspectorDiagnosticFeed";

/** Create an empty diagnostic feed for one inspector page. */
export function createInspectorDiagnosticFeed(): IInspectorDiagnosticFeed {
  const listeners: Set<() => void> = new Set();
  let newest: IAutoMovieInspectionDiagnostics | null = null;
  return {
    getSnapshot: (): IAutoMovieInspectionDiagnostics | null => newest,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
    publish: (packet: IAutoMovieInspectionDiagnostics | null): void => {
      if (packet === newest) return;
      newest = packet;
      for (const listener of listeners) listener();
    },
  };
}
