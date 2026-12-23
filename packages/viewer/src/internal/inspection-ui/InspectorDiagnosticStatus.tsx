import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { useSyncExternalStore, type JSX } from "react";

import type { IInspectorDiagnosticFeed } from "../inspection/IInspectorDiagnosticFeed";
import { describeInspectorDiagnostics } from "../inspection/describeInspectorDiagnostics";

/**
 * The status line of the newest diagnostic packet, or nothing when it has
 * nothing to say. It reads the feed itself, so a playing frame re-renders this
 * line and not the page.
 */
export function InspectorDiagnosticStatus(
  props: IInspectorDiagnosticStatusProps,
): JSX.Element | null {
  const message: string | null = useSyncExternalStore(
    props.feed.subscribe,
    (): string | null => {
      const packet: IAutoMovieInspectionDiagnostics | null =
        props.feed.getSnapshot();
      return packet === null ? null : describeInspectorDiagnostics(packet, props.fps);
    },
  );
  return message === null ? null : (
    <p role="status" style={{ margin: "4px 0" }}>
      {message}
    </p>
  );
}

interface IInspectorDiagnosticStatusProps {
  /** The mounted scene's newest packet. */
  feed: IInspectorDiagnosticFeed;

  /** The subject's frames per second, or null before a subject is ready. */
  fps: number | null;
}
