import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * The newest diagnostic packet of a mounted scene, which only its readers
 * follow, so a playing frame's packet re-renders no other part of the page.
 */
export interface IInspectorDiagnosticFeed {
  /** The newest packet, or null before a mount's first one. */
  getSnapshot: () => IAutoMovieInspectionDiagnostics | null;

  /**
   * Call a listener after each publication until the returned function is
   * called.
   */
  subscribe: (listener: () => void) => () => void;

  /** Replace the packet, or clear it with null when the mount ends. */
  publish: (packet: IAutoMovieInspectionDiagnostics | null) => void;
}
