import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { handshake } from "../../../../../packages/motions/src/handling/internal/handshake";

/**
 * A declined handshake signals no clasp: one partner offers the hand and takes
 * it back unclasped, the other refuses it without reaching, and neither
 * publishes a clasp, a closure or a release or grips the other's palm, while a
 * shake on the same pair still does.
 *
 * Scenarios, two m-average performers facing each other at the handshake's
 * own gap after a 0.4 s stand, staged through `AutoMovieMotionHumanChain.pair`:
 *
 * 1. Declined (`outcome: "offer"`, which gives `a` the offer and `b` the
 *    complementary refusal): both handshakes publish `ready` and `relax` at the
 *    same film seconds, neither publishes `clasp`, `gripClosed`, `shakeEnd` or
 *    `release`, and neither declares a grip contact.
 * 2. The offering right hand travels to the meeting while the refusing one does
 *    not reach: at `ready` the refusing hand has moved less than a tenth of the
 *    offering hand's travel from where each was as the handshakes began.
 * 3. The declined take passes the take verdicts.
 * 4. A shake on the same pair publishes `clasp` and `gripClosed` at `ready` and
 *    `release` at `relax` for both, and grips the partner's palm between them.
 */
export async function test_motions_handling_handshake_declined(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const declined: AutoMovieMotionHumanPerformance = stage(body, "offer");
  const shaken: AutoMovieMotionHumanPerformance = stage(body, "shake");

  // 1. The declined pair's signals.
  const offerer: IAutoMovieScheduleEntry = handshakeOf(declined, "a");
  const refuser: IAutoMovieScheduleEntry = handshakeOf(declined, "b");
  for (const name of ["ready", "relax"])
    TestValidator.predicate(
      `both partners publish ${name} at one second`,
      nclose(cue(offerer, name)!, cue(refuser, name)!, 1e-9),
    );
  for (const entry of [offerer, refuser])
    TestValidator.equals(
      `${entry.subject} signals no clasp`,
      (entry.events ?? [])
        .map((event: IAutoMovieScheduleCue): string => event.name)
        .filter((name: string): boolean => CLASP.includes(name)),
      [],
    );
  for (const subject of ["a", "b"])
    TestValidator.equals(
      `${subject} grips no palm`,
      segmentOf(declined, subject).plan.contacts.filter(
        (contact: IAutoMovieMotionHumanContactWindow): boolean =>
          contact.kind === "grip",
      ),
      [],
    );

  // 2. Only the offering hand reaches.
  function travel(subject: string): number {
    const begun: number = segmentOf(declined, subject).start;
    return AutoMovieEngineVector3.distance(
      declined.bones(subject, begun).get("rightHand")!.worldPosition,
      declined.bones(subject, cue(offerer, "ready")!).get("rightHand")!
        .worldPosition,
    );
  }
  TestValidator.predicate(
    "the refusing hand does not reach",
    travel("b") < 0.1 * travel("a"),
  );

  // 3. The declined take is clean.
  assertTakeClean("the declined handshake", declined);

  // 4. A shake still clasps.
  for (const subject of ["a", "b"]) {
    const entry: IAutoMovieScheduleEntry = handshakeOf(shaken, subject);
    TestValidator.predicate(
      `${subject} clasps at ready and releases at relax`,
      nclose(cue(entry, "clasp")!, cue(entry, "ready")!, 1e-9) &&
        nclose(cue(entry, "gripClosed")!, cue(entry, "ready")!, 1e-9) &&
        nclose(cue(entry, "release")!, cue(entry, "relax")!, 1e-9),
    );
    TestValidator.equals(
      `${subject} grips the partner's palm`,
      segmentOf(shaken, subject)
        .plan.contacts.filter(
          (contact: IAutoMovieMotionHumanContactWindow): boolean =>
            contact.kind === "grip",
        )
        .map((contact: IAutoMovieMotionHumanContactWindow) => contact.support),
      [
        {
          kind: "person",
          subject: subject === "a" ? "b" : "a",
          region: "palmRight",
        },
      ],
    );
  }
}

/* The signals only a clasp publishes. */
const CLASP: readonly string[] = ["clasp", "gripClosed", "shakeEnd", "release"];

/* Two m-average partners at the handshake's gap, then the pair's handshake. */
function stage(
  body: IAutoMovieMotionHumanBody,
  outcome: IAutoMovieMotionHumanHandshake.Outcome,
): AutoMovieMotionHumanPerformance {
  const stance: IAutoMovieMotionHumanHandshake.IStance =
    handshake.stance(body);
  const apart: number =
    handshake.gap(body, body) +
    2 * stance.sternum;
  return new AutoMovieMotionHumanPerformance({
    seed: `handshake-${outcome}`,
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: apart },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.pair(
      AutoMovieMotionHumanChain.subject("a").stand({ hold: 0.4 }),
      AutoMovieMotionHumanChain.subject("b").stand({ hold: 0.4 }),
    ).handshake({ outcome }).node,
  });
}

/* A partner's scheduled handshake. */
function handshakeOf(
  take: AutoMovieMotionHumanPerformance,
  subject: string,
): IAutoMovieScheduleEntry {
  return take.schedule.entries.find(
    (entry: IAutoMovieScheduleEntry): boolean =>
      entry.subject === subject && entry.intent.capability === "handshake",
  )!;
}

/* A partner's placed handshake segment. */
function segmentOf(
  take: AutoMovieMotionHumanPerformance,
  subject: string,
): IAutoMovieMotionHumanSegment {
  return take
    .segments(subject)
    .find(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.name === "handshake",
    )!;
}

/* A scheduled cue's film second, if published. */
function cue(entry: IAutoMovieScheduleEntry, name: string): number | undefined {
  return entry.events?.find(
    (event: IAutoMovieScheduleCue): boolean => event.name === name,
  )?.seconds;
}
