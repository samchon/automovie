import type { IAutoMovieCompilerInspection } from "@automovie/interface";
import type { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { IAtOutcome } from "./IAtOutcome";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { IMeetingInstant } from "./IMeetingInstant";
import type { IMeetingPair } from "./IMeetingPair";
import type { IMotionSpan } from "./IMotionSpan";
import type { IOutcome } from "./IOutcome";
import { boundPairMeeting } from "./boundPairMeeting";
import { findMeetingInstant } from "./findMeetingInstant";
import { isPairApartAt } from "./isPairApartAt";
import { witnessAt } from "./witnessAt";

/**
 * Seek the meeting of a pair at placed instants until a witness, clearance or a
 * limit.
 *
 * Physics bounds the time in which the pair can meet from its places at the ends
 * of a span alone, and the scene is placed only within that time. A placed
 * instant without a meeting parts the span, for the drawn motion may differ from
 * the straight way between two places. That ends by itself while the parts are
 * apart at both ends. Parts that touch at an end have no room, so the depth ends
 * the search there.
 */
export function searchPairMeeting(
  pair: IMeetingPair,
  whole: IMotionSpan,
  inspection: IAutoMovieCompilerInspection,
): IOutcome {
  const spans: IMotionSpan[] = [whole];
  for (const span of spans) {
    const begin: ICollisionMotionInstant | "budget" = pair.at(span.from);
    const end: ICollisionMotionInstant | "budget" = pair.at(span.to);
    if (begin === "budget" || end === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const meeting: AutoMoviePhysicsSurfaceGap.IMeeting | null = boundPairMeeting(
      pair,
      begin,
      end,
      span === whole ? pair.meeting : undefined,
    );
    if (meeting === null) continue;
    const length: number = span.to - span.from;
    const chosen: IMeetingInstant | null = findMeetingInstant(
      whole,
      span,
      span.from + meeting.from * length,
      span.from + meeting.to * length,
    );
    // Before and after the meeting the parts are proven apart, so only an end of
    // the span itself is asked.
    const isApart = (seconds: number, instant: ICollisionMotionInstant): boolean => {
      const state: ILayerState | undefined = instant.layers.get(pair.id);
      return (
        seconds !== instant.seconds ||
        (state !== undefined && isPairApartAt(state, pair.a, pair.b))
      );
    };
    // A span left open is reported as not checked, never as clear.
    if (
      chosen === null ||
      (chosen.depth >= pair.depth &&
        !(isApart(chosen.from, begin) && isApart(chosen.to, end)))
    )
      return { kind: "limit", reason: "motion-subdivision-limit" };
    const placed: ICollisionMotionInstant | "budget" = pair.at(chosen.seconds);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state !== undefined) {
      pair.pose(state);
      const found: IAtOutcome = witnessAt(
        state,
        pair.a,
        pair.b,
        pair.budget,
        pair.exact,
        inspection,
      );
      if (found.kind === "limit") return found;
      if (found.kind === "witness")
        return { ...found, seconds: chosen.seconds, from: chosen.from, to: chosen.to };
    }
    spans.push(
      { from: span.from, to: chosen.seconds },
      { from: chosen.seconds, to: span.to },
    );
  }
  return { kind: "clear" };
}
