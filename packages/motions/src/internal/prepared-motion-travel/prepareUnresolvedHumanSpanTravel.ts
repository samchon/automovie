import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanClearance } from "../../compose/prepared/IHumanClearance";
import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanPart } from "./prepareTravelHumanPart";

/*
 * The first pair's travel bound that its room at the span's start cannot
 * cover, or null when every pair is clear (Mirtich 1996).
 */
export function prepareUnresolvedHumanSpanTravel(
  body: IAutoMovieMotionHumanBody,
  { pairs, held }: IHumanClearance,
  speeds: readonly IHumanInputSpeed[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): (span: IHumanTravelSpan, rooms: readonly number[]) => number | null {
  const parts: readonly ((span: IHumanTravelSpan) => number)[] = held.map(
    (read: boolean, part: number): ((span: IHumanTravelSpan) => number) =>
      read
        ? prepareTravelHumanPart(body, tracks, speeds, part)
        : (): number => 0,
  );
  return (span: IHumanTravelSpan, rooms: readonly number[]): number | null => {
    const travels: readonly number[] = parts.map(
      (travel: (span: IHumanTravelSpan) => number): number => travel(span),
    );
    for (const [i, { part, other }] of pairs.entries()) {
      const travel: number = travels[part]! + travels[other]!;
      if (!(travel < rooms[i]!)) return travel;
    }
    return null;
  };
}
