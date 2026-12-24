/** Nested freezes of one transport, from the first to the last release. */
export interface IViewerTransportHold {
  /** Freezes not released yet. */
  count: number;

  /** Whether the transport plays once every freeze is released. */
  playing: boolean;

  /** Whether every release so far asked to resume. */
  resume: boolean;
}
