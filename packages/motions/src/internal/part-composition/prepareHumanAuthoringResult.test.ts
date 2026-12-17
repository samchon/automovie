import { requireMotionValue } from "../test/motions/requireMotionValue";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanAuthoringResult } from "./prepareHumanAuthoringResult";

/** A part with nothing of its own, every list empty. */
const EMPTY: IAutoMovieMotionHumanPreparedPart = {
  tracks: [],
  inputs: [],
  events: [],
  contacts: [],
  claims: [],
  defaults: [],
  variations: [],
  holds: [],
  wears: [],
  mounts: [],
  drives: [],
  launches: [],
  cues: [],
  weapons: [],
  limits: [],
  forces: [],
  flights: 0,
};

/** The act's props over a one-second clock that names the given events. */
function props(
  base: IAutoMovieMotionHumanPreparedPart,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  events: readonly IAutoMovieMotionEvent[],
): Parameters<typeof prepareHumanAuthoringResult>[1] {
  return {
    base,
    parts,
    phases: { end: 1, events: (): IAutoMovieMotionEvent[] => [...events], uses: [] },
  };
}

describe("prepareHumanAuthoring", () => {
  test("lists the phase events, then the base's unnamed ones, then the parts'", () => {
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanAuthoringResult(
      { subject: "a" },
      props(
        {
          ...EMPTY,
          events: [
            { name: "contact", time: 0.4 },
            { name: "settle", time: 0.9 },
          ],
        },
        [{ ...EMPTY, events: [{ name: "contact", time: 0.6 }] }],
        [{ name: "contact", time: 0.5 }],
      ),
    ));
    // A phase event shadows the base's event of its name; a part's stays.
    assert.deepEqual(prepared.events, [
      { name: "contact", time: 0.5 },
      { name: "settle", time: 0.9 },
      { name: "contact", time: 0.6 },
    ]);
  });

  test("reports a part's event once where the clock names it at the same second", () => {
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanAuthoringResult(
      { subject: "a" },
      props(
        EMPTY,
        [
          { ...EMPTY, events: [{ name: "gripClosed", time: 0.5 }, { name: "gripOpen", time: 0.8 }] },
          { ...EMPTY, events: [{ name: "gripOpen", time: 0.8 }, { name: "gripClosed", time: 0.7 }] },
        ],
        [{ name: "gripClosed", time: 0.5 }],
      ),
    ));
    // The clock's grip and the hand's closure are one instant; the second
    // hand's release at the same second is that release, and a closure at
    // another second is another event.
    assert.deepEqual(prepared.events, [
      { name: "gripClosed", time: 0.5 },
      { name: "gripOpen", time: 0.8 },
      { name: "gripClosed", time: 0.7 },
    ]);
  });

  test("joins the parts once, reading each part's cues once", () => {
    // A second join of the added parts alone would read their cues twice.
    let reads: number = 0;
    const counted = (
      cues: readonly IAutoMovieMotionHumanAuthoring.ICue[],
    ): IAutoMovieMotionHumanPreparedPart => ({
      ...EMPTY,
      get cues(): readonly IAutoMovieMotionHumanAuthoring.ICue[] {
        ++reads;
        return cues;
      },
    });
    requireMotionValue(prepareHumanAuthoringResult(
      { subject: "a" },
      props(counted([]), [counted([]), counted([]), counted([])], []),
    ));
    assert.equal(reads, 4);
  });
});
