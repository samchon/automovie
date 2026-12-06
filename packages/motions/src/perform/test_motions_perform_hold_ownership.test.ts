import type {
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Public prop custody follows a same-hand takeover and the cut that removes it.
 *
 * Scenarios:
 *
 * 1. An overlay enters at 2 s and closes its grip at 2.75 s. Its cut at
 *    exactly 3 s keeps the renewed hold. A cut at 2.875 s removes it, so the
 *    grip leaves the cup at the cut. A cut at 2.5 s restores the old hold.
 * 2. Entering a carrier action late clips takeover to its placed entry at
 *    2.75 s, even though its authored grip starts at 2.5 s.
 * 3. A grip on another object refuses the hand still holding the cup.
 *
 * An authored overlay has no skipped entry share, and a cut cannot precede
 * the placed entry. Exercising rollback of an overlay with a 2 s local
 * origin and 2.75 s entry at a 2.5 s cut would require a public custody edit
 * that accepts that placed span and cut time and exposes the restored owner.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names placed entry, grip closure, renewal, cut boundaries, and the occupied-hand refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Places fixed motions through public chains and reads each named prop's possession intervals. It also attempts a conflicting grip through the same public placement boundary.
 * @evidence contracts/development/testing.md#independent-expectations An overlay of length 2 s placed at 2 s takes the existing hold at share 0.375, or 2.75 s, and renews it at share 0.5, or 3 s. Its other hold starts at 3.75 s outside every cut. Entering a carrier at share 0.375 of its 2 s duration at 2.75 s clips its share 0.25 grip from 2.5 s to entry, so possession has no gap and ends at the cut when renewal is removed.
 */
export async function test_motions_perform_hold_ownership(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const props: IAutoMovieMotionHumanProp[] = ["cup", "spoon", "book"].map(
    (subject: string, index: number): IAutoMovieMotionHumanProp =>
      AutoMovieMotionHumanObject.prop(
        subject,
        { affordances: [] },
        { type: "floor", at: { x: index * 0.2, y: 0, z: 0.5 }, yaw: 0 },
      ),
  );
  const hold: IAutoMovieMotionHumanPlaying = {
    name: "hold",
    anchor: "cup-holder",
    params: {},
    template: (): IAutoMovieMotionHumanPrepared => ({
      ...motion(5),
      holds: [{ side: "left", prop: "cup", start: 0 }],
      interrupts: {
        adjust: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0.375,
          },
        ],
      },
    }),
  };
  const carrier: AutoMovieMotionHumanChain =
    AutoMovieMotionHumanChain.subject("actor").play(hold);
  function stage(
    chain: AutoMovieMotionHumanChain,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "hold-ownership",
      performers: [actor],
      props,
      composition: chain.node,
      cues: {
        clock: [
          { name: "overlayEntry", time: 2 },
          { name: "carrierEntry", time: 2.75 },
        ],
      },
    });
  }

  for (const [cut, expected] of [
    [3, Infinity],
    [2.875, 2.875],
    [2.5, Infinity],
  ] as const) {
    const display: AutoMovieMotionHumanPerformance = stage(
      carrier.over((overlay) =>
        overlay
          .play(adjust("cup", 0.375))
          .until({ type: "share", ratio: (cut - 2) / 2 })
          .sync({ of: "clock", event: "overlayEntry" }),
      ),
    );
    expectHold(display, `overlay cut at ${cut} s`, expected);
  }

  const clipped: AutoMovieMotionHumanPerformance = stage(
    carrier
      .play(adjust("cup", 0.25))
      .until({ type: "share", ratio: 0.1 })
      .sync({ of: "clock", event: "carrierEntry" }),
  );
  expectHold(clipped, "takeover clipped to the carrier entry", 2.875);

  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => stage(carrier.play(adjust("book", 0.25))),
  );
  TestValidator.equals(
    "the held hand refuses another object",
    [error?.kind, error?.axis, error?.value, error?.feasible],
    ["affordance", "hand", "left", { kind: "alternatives", values: ["right"] }],
  );
}

/** Give the placement owner contact and hold data without an arm solve. */
function adjust(prop: string, start: number): IAutoMovieMotionHumanPlaying {
  return {
    name: "adjust",
    anchor: "cup-adjust",
    params: {},
    template: (): IAutoMovieMotionHumanPrepared => ({
      ...motion(2),
      overlay: true,
      contacts: [
        {
          part: "leftHand",
          kind: "grip",
          start,
          end: 0.75,
          support: { kind: "prop", subject: prop },
        },
      ],
      holds: [
        { side: "left", prop, start: 0.5 },
        { side: "right", prop: "spoon", start: 0.875 },
      ],
    }),
  };
}

/** A fixed-duration motion with no channel writes. */
function motion(end: number): IAutoMovieMotionHumanPrepared {
  return {
    end,
    interrupts: {},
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
    flights: 0,
    forces: [],
  };
}

/** A single continuous left-hand possession, with no late spoon hold. */
function expectHold(
  display: AutoMovieMotionHumanPerformance,
  label: string,
  end: number,
): void {
  const { events } = display.play("cup");
  TestValidator.equals(`${label} possession count`, events.length, 1);
  const event: IAutoMovieMotionHumanBallPlay.IEvent | undefined = events[0];
  TestValidator.predicate(
    `${label} possession seconds`,
    event?.kind === "hold" &&
      nclose(event.start, 0, 1e-9) &&
      (end === Infinity ? event.end === end : nclose(event.end, end, 1e-9)),
  );
  TestValidator.equals(
    `${label} possession owner`,
    event?.kind === "hold" ? [event.subject, event.hands] : undefined,
    ["actor", ["left"]],
  );
  TestValidator.equals(
    `${label} excludes the late hold`,
    display.play("spoon").events,
    [],
  );
}
