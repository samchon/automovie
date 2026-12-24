import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { useSyncExternalStore, type JSX } from "react";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { describeInspectorDiagnostics } from "../inspection/describeInspectorDiagnostics";

/**
 * The status line of the newest diagnostic packet, or nothing when it has
 * nothing to say. It follows the packet's words, so a playing frame that says
 * the same draws nothing again.
 */
export function InspectorDiagnosticStatus(
  props: IInspectorDiagnosticStatusProps,
): JSX.Element | null {
  function read(): string | null {
    const packet: IAutoMovieInspectionDiagnostics | null = props.reports.read(
      INSPECTOR_REPORTS.diagnostics,
    );
    return packet === null
      ? null
      : describeInspectorDiagnostics(packet, props.fps);
  }
  const message: string | null = useSyncExternalStore(
    (listener: () => void): (() => void) =>
      props.reports.subscribe(INSPECTOR_REPORTS.diagnostics, listener),
    read,
    read,
  );
  return message === null ? null : <p role="status">{message}</p>;
}

interface IInspectorDiagnosticStatusProps {
  /** The subject's reports. */
  reports: IAutoMovieViewerInspectorReports;

  /** The subject's frames per second, or null before a subject is ready. */
  fps: number | null;
}
