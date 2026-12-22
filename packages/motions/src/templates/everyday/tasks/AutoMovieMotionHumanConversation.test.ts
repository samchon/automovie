import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionHumanConversation,
} from "@automovie/interface";

import { AutoMovieMotionHumanConversation, AutoMovieMotionHumanLook } from "../../../index";

const habit = AutoMovieMotionHumanLook.CONVERSATION;

/** The first face target and dwell mean of each authored span. */
function faces(
  gaze: IAutoMovieMotionGazeAlternation,
): readonly { readonly subject: string; readonly mean: number; readonly target: unknown }[] {
  return gaze.spans.map((span) => {
    const dwell = span.dwells[0];
    assert.ok(dwell, "each turn opens with a face dwell");
    assert.equal(dwell.target.kind, "person");
    assert.equal(dwell.target.region, "face");
    return { subject: dwell.target.subject, mean: dwell.mean, target: dwell.target };
  });
}

describe("AutoMovieMotionHumanConversation", () => {
  test("gaze targets the partner on every turn and treats the subject as speaker or listener", () => {
    const turns: readonly IAutoMovieMotionHumanConversation.ITurn[] = [
      { speaker: "a", start: 0, end: 1 },
      { speaker: "b", start: 1.25, end: 2.5, anchor: "reply" },
      { speaker: "a", start: 2.75, end: 4 },
    ];
    const partner: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.gaze({
        subject: "a",
        partner: "b",
        habit,
        turns,
      });
    assert.equal(partner.type, "gazeAlternation");
    assert.equal(partner.subject, "a");
    assert.deepEqual(
      partner.spans.map(({ start, end, anchor }): [number, number, string | undefined] =>
        [start, end, anchor],
      ),
      [
        [0, 1, undefined],
        [1.25, 2.5, "reply"],
        [2.75, 4, undefined],
      ],
      "turn boundaries and anchors are preserved on the film clock",
    );
    const speaking: number = faces(partner)[0]!.mean;
    const listening: number = faces(partner)[1]!.mean;
    assert.ok(listening > speaking, "a listener's face dwell is longer than a speaker's");
    assert.deepEqual(
      faces(partner).map(({ subject }) => subject),
      ["b", "b", "b"],
      "every turn looks at the same partner",
    );

    const otherSubject: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.gaze({
        subject: "b",
        partner: "a",
        habit,
        turns,
      });
    assert.equal(otherSubject.subject, "b");
    assert.deepEqual(
      faces(otherSubject).map(({ subject }) => subject),
      ["a", "a", "a"],
      "the other participant looks at their partner too",
    );
    assert.ok(
      faces(otherSubject)[0]!.mean > faces(otherSubject)[1]!.mean,
      "turns swap speaker and listener roles with the subject",
    );

    const otherPartner: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.gaze({
        subject: "a",
        partner: "c",
        habit,
        turns,
      });
    assert.deepEqual(
      faces(otherPartner).map(({ subject }) => subject),
      ["c", "b", "c"],
      "the partner option changes the subject's speaking turns while listening follows the speaker",
    );
    assert.deepEqual(
      AutoMovieMotionHumanConversation.gaze({ subject: "a", partner: "b", habit, turns }),
      partner,
      "the same declaration replays identically",
    );
  });

  test("groupGaze follows the speaker to the addressee and everyone else to the speaker", () => {
    const turns: readonly IAutoMovieMotionHumanConversation.IGroupTurn[] = [
      { speaker: "a", addressee: "b", start: 0, end: 1 },
      { speaker: "a", addressee: "c", start: 1, end: 2, anchor: "redirect" },
      { speaker: "b", addressee: "a", start: 3, end: 4 },
    ];
    const speaker: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.groupGaze({ subject: "a", habit, turns });
    assert.equal(speaker.type, "gazeAlternation");
    assert.equal(speaker.subject, "a");
    assert.deepEqual(
      speaker.spans.map(({ start, end, anchor }): [number, number, string | undefined] =>
        [start, end, anchor],
      ),
      [
        [0, 1, undefined],
        [1, 2, "redirect"],
        [3, 4, undefined],
      ],
      "group spans keep their authored bounds and anchor",
    );
    const aFaces = faces(speaker);
    assert.deepEqual(
      aFaces.map(({ subject }) => subject),
      ["b", "c", "b"],
      "the speaker addresses b then c and listens to b",
    );
    assert.ok(
      aFaces[1]!.mean < aFaces[2]!.mean,
      "speaking to an addressee uses a shorter face dwell than listening",
    );

    const listener: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.groupGaze({ subject: "c", habit, turns });
    assert.deepEqual(
      faces(listener).map(({ subject }) => subject),
      ["a", "a", "b"],
      "a non-speaker follows the current speaker instead of the addressee",
    );
    assert.ok(
      faces(listener)[0]!.mean > faces(speaker)[0]!.mean,
      "the listener's dwell differs from the speaker's",
    );

    const redirected: IAutoMovieMotionGazeAlternation =
      AutoMovieMotionHumanConversation.groupGaze({
        subject: "a",
        habit,
        turns: turns.map((turn, index) =>
          index === 1 ? { ...turn, addressee: "d" } : turn,
        ),
      });
    assert.equal(
      faces(redirected)[1]!.subject,
      "d",
      "changing an addressee changes the speaker's target for that span",
    );
    assert.deepEqual(
      AutoMovieMotionHumanConversation.groupGaze({ subject: "a", habit, turns }),
      speaker,
      "the same group turns replay identically",
    );
  });
});
