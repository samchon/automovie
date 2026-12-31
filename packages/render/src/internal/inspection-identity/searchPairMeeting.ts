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
 * of a span and from how far both stray between them, and the scene is placed only
 * within that time. A placed instant without a meeting parts the span. That ends by
 * itself while the parts are apart at both ends. Parts that touch at an end have no
 * room, so the depth ends the search there.
 *
 * Where the straying of a part is unknown, the search looks where an even turn would
 * lead to a meeting. Finding none there clears nothing, so the pair ends at the limit
 * `motion-unbounded`.
 */
export function searchPairMeeting(
  pair: IMeetingPair,
  whole: IMotionSpan,
  inspection: IAutoMovieCompilerInspection,
): IOutcome {
  let isProven: boolean = true;
  const spans: IMotionSpan[] = [whole];
  for (const span of spans) {
    const begin: ICollisionMotionInstant | "budget" = pair.at(span.from);
    const end: ICollisionMotionInstant | "budget" = pair.at(span.to);
    if (begin === "budget" || end === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const first: ILayerState | undefined = begin.layers.get(pair.id);
    const last: ILayerState | undefined = end.layers.get(pair.id);
    if (first === undefined || last === undefined)
      return { kind: "limit", reason: "motion-layer-unavailable" };
    const meeting: AutoMoviePhysicsSurfaceGap.IMeeting | null = boundPairMeeting(
      pair,
      first,
      last,
      span === whole ? pair.meeting : undefined,
    );
    if (meeting === null) {
      isProven &&= pair.strays(first, last, pair.a) !== Infinity &&
        pair.strays(first, last, pair.b) !== Infinity;
      continue;
    }
    const length: number = span.to - span.from;
    const chosen: IMeetingInstant | null = findMeetingInstant(
      whole,
      span,
      span.from + meeting.from * length,
      span.from + meeting.to * length,
    );
    // Before and after the meeting the parts are proven apart, so only an end of
    // the span itself is asked.
    const isApart = (seconds: number, state: ILayerState): boolean =>
      seconds !== state.seconds || isPairApartAt(state, pair.a, pair.b);
    // A span left open is reported as not checked, never as clear.
    if (
      chosen === null ||
      (chosen.depth >= pair.depth &&
        !(isApart(chosen.from, first) && isApart(chosen.to, last)))
    )
      return { kind: "limit", reason: "motion-subdivision-limit" };
    const placed: ICollisionMotionInstant | "budget" = pair.at(chosen.seconds);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state === undefined)
      return { kind: "limit", reason: "motion-layer-unavailable" };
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
    spans.push(
      { from: span.from, to: chosen.seconds },
      { from: chosen.seconds, to: span.to },
    );
  }
  return isProven
    ? { kind: "clear" }
    : { kind: "limit", reason: "motion-unbounded" };
}
