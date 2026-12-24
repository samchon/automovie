import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import { addInspectorInterval } from "./addInspectorInterval";

/**
 * Remember that a finding was seen at a sample.
 *
 * A finding that was also seen at the sample before it, in one uninterrupted
 * review, was seen as one incident from there to here, so another playback that
 * paints other moments of it finds it known.
 *
 * @param seen Where each finding was seen, updated in place.
 * @param key The finding's identity.
 * @param time The sample's time.
 * @param from The linked earlier sample that showed the finding too, or
 *   undefined.
 * @returns Whether the sample was known, continues a known incident or starts a
 *   new one.
 */
export function rememberInspectorFinding(
  seen: Map<string, IInspectorDiagnosticLog.ISeen>,
  key: string,
  time: IAutoMovieInspectionDiagnostics.ITime,
  from: IAutoMovieInspectionDiagnostics.ITime | undefined,
): "known" | "extended" | "new" {
  let own: IInspectorDiagnosticLog.ISeen | undefined = seen.get(key);
  if (own === undefined) {
    own = { frames: [], seconds: [] };
    seen.set(key, own);
  }
  if (time.outputFrame === undefined) {
    const start: number =
      from === undefined || from.outputFrame !== undefined
        ? time.filmTime
        : from.filmTime;
    return addInspectorInterval(
      own.seconds,
      Math.min(start, time.filmTime),
      Math.max(start, time.filmTime),
      0,
    );
  }
  const start: number = from?.outputFrame ?? time.outputFrame;
  return addInspectorInterval(
    own.frames,
    Math.min(start, time.outputFrame),
    Math.max(start, time.outputFrame),
    1,
  );
}
