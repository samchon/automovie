import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCue,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanGrammar,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { sdkAssertTake } from "./internal/sdkAssertTake";
import { sdkBody } from "./internal/sdkBody";

/**
 * An SDK consumer composes shipped motions with the grammar's operators
 * through the package entries alone.
 *
 * Scenarios:
 *
 * 1. The grammar lists the operators as data: sequence, cut, overlay, layer,
 *    parallel, mutual and sync.
 * 2. Two performers face each other 1.3 m apart. `a` stands, is cut at half
 *    its stand (`until`), walks to 0.5 m and stands with palms together laid
 *    over that stand (`over`); `b` stands with its start synced to the third
 *    beat of a 90 bpm score (`sync`); both chains play at once (`with`) and
 *    then play the offer and refusal of a handshake at the same time
 *    (`together`). `a` breathes through the whole film (`layers`). The cut
 *    lasts half a second, `b` starts on the beat, the gesture rides `a`'s last
 *    stand, and the final handshake roles share a start and a dwell from
 *    `ready` to `relax` without either performer gripping the other.
 * 3. Every pose read at 30 fps is the same in forward, reverse and shuffled
 *    order, the shipped verdict report is clean, and the real-time ratio is
 *    printed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the operators, the actions and their expected placement.
 * @evidence contracts/development/testing.md#behavioral-verification The public chain places a cut, an overlay, a synced stand and two roles. Performance reads expose the realized spans and cue times.
 * @evidence contracts/development/testing.md#independent-expectations Half of a one-second stand is 0.5 s. The third beat starting at zero is two intervals of 60/90 s. The overlay and the paired roles must start on their respective shared boundaries.
 */
export function test_sdk_motion_compose(): void {
  TestValidator.equals(
    "the grammar names its operators",
    AutoMovieMotionHumanGrammar.operators
      .map((operator: { name: string }): string => operator.name)
      .filter((name: string): boolean =>
        ["sequence", "cut", "overlay", "layer", "parallel", "mutual", "sync"].includes(name),
      ),
    ["sequence", "cut", "overlay", "layer", "parallel", "mutual", "sync"],
  );

  const a: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1 },
      anchor: "wait",
    })
    .until({ type: "share", ratio: 0.5 })
    .play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 0.5 } },
      anchor: "close",
    })
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1.5 },
      anchor: "ready",
    })
    .over(
      (overlay: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
        overlay.play({
          name: "gesture",
          template: AutoMovieMotionHumanEveryday.gesture,
          params: { kind: "palmsTogether" },
          anchor: "palms",
        }),
    );
  const b: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("b")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 2 },
      anchor: "listen",
    })
    .sync({ of: "score", event: "beat", index: 2 });
  const composition: IAutoMovieComposition = {
    type: "sequence",
    parts: [
      a.with(b).node,
      AutoMovieMotionHumanChain.together<
        [
          AutoMovieMotionHumanExchange.IHandshakeParams,
          AutoMovieMotionHumanExchange.IHandshakeParams,
        ]
      >([
        {
          chain: AutoMovieMotionHumanChain.subject("a"),
          playing: {
            name: "handshake",
            template: AutoMovieMotionHumanExchange.handshake,
            params: { partner: "b", outcome: "offer" },
            anchor: "offer",
          },
        },
        {
          chain: AutoMovieMotionHumanChain.subject("b"),
          playing: {
            name: "handshake",
            template: AutoMovieMotionHumanExchange.handshake,
            params: { partner: "a", outcome: "refuse" },
            anchor: "refuse",
          },
        },
      ]).node,
    ],
  };
  const body: IAutoMovieMotionHumanBody = sdkBody("a");

  const started: number = performance.now();
  const beats: ReturnType<typeof AutoMovieMotionHumanCue.beats> =
    AutoMovieMotionHumanCue.beats({ bpm: 90, count: 16 });
  const breathing: ReturnType<typeof AutoMovieMotionHumanSecondary.breath> =
    AutoMovieMotionHumanSecondary.breath();
  if (!beats.success) assert.fail(JSON.stringify(beats));
  if (!breathing.success) assert.fail(JSON.stringify(breathing));
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "sdk-compose",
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
          at: { x: 0, y: 0, z: 1.3 },
          yaw: 180,
          proficiency: { type: "level", level: "amateur" },
        },
      ],
      composition,
      cues: { score: beats.value },
      layers: {
        a: [{ type: "wholeFilm", layer: breathing.value }],
      },
    });
  const prepared: number = performance.now() - started;
  // A failed overlay can leave both handshake roles in place. Report the
  // original placement error before checking the shared timeline.
  assert.deepEqual(take.errors, []);
  const left: readonly IAutoMovieMotionHumanSegment[] = take.segments("a");
  const right: readonly IAutoMovieMotionHumanSegment[] = take.segments("b");
  const wait: IAutoMovieMotionHumanSegment | undefined = left[0];
  const ready: IAutoMovieMotionHumanSegment | undefined = left.at(-2);
  const listen: IAutoMovieMotionHumanSegment | undefined = right[0];
  const overlays: readonly IAutoMovieMotionHumanSegment.IOverlay[] =
    take.overlays("a");
  const gesture: IAutoMovieMotionHumanSegment.IOverlay | undefined = overlays[0];
  const offer: IAutoMovieMotionHumanSegment | undefined = left.at(-1);
  const refusal: IAutoMovieMotionHumanSegment | undefined = right.at(-1);
  const tolerance: number = 1e-6;
  assert.equal(ready?.id, "ready", "a's last stand");
  assert.equal(listen?.id, "listen", "b's synced stand");
  assert.equal(gesture?.id, "palms", "a's gesture overlay");
  assert.equal(offer?.id, "offer", "a ends on the offer");
  assert.equal(refusal?.id, "refuse", "b ends on the refusal");

  // OpenTimelineIO 363d71e8, Stack::available_range and TimeRange::contains.
  // The parallel tracks share film origin zero, including b's initial delay.
  const join: number = Math.max(ready.end, listen.end, gesture.end);
  for (const role of [offer, refusal]) {
    assert.equal(role.name, "handshake", role.id);
    assert.ok(
      Math.abs(role.entryTime - join) < tolerance,
      `${role.id} starts at ${role.entryTime} s, expected ${join} s`,
    );
    assert.ok(
      role.motion.contacts.every(({ kind }) => kind !== "grip"),
      `${role.id} cannot grip in a declined handshake`,
    );
  }
  assert.ok(
    Math.abs(offer.entryTime - refusal.entryTime) < tolerance,
    `offer starts at ${offer.entryTime} s, refusal at ${refusal.entryTime} s`,
  );
  let previous: number = Math.max(offer.entryTime, refusal.entryTime);
  const end: number = Math.min(offer.end, refusal.end);
  for (const event of ["ready", "relax"]) {
    const offered: ReturnType<typeof take.time> = take.time({
      of: "offer",
      event,
    });
    const declined: ReturnType<typeof take.time> = take.time({
      of: "refuse",
      event,
    });
    if (!offered.success) assert.fail(JSON.stringify(offered));
    if (!declined.success) assert.fail(JSON.stringify(declined));
    assert.ok(
      Math.abs(offered.value - declined.value) < tolerance,
      `${event} at ${offered.value} s for offer, ${declined.value} s for refusal`,
    );
    for (const time of [offered.value, declined.value])
      assert.ok(
        previous < time && time < end,
        `${event} at ${time} s must follow ${previous} s and precede ${end} s`,
      );
    previous = Math.max(offered.value, declined.value);
  }
  TestValidator.predicate(
    "the cut ends the first stand after half a second",
    wait?.id === "wait" &&
      Math.abs(wait.end - wait.entryTime - 0.5) < tolerance,
  );
  const beatCue: ReturnType<typeof take.time> = take.time({
    of: "score",
    event: "beat",
    index: 2,
  });
  if (!beatCue.success) assert.fail(JSON.stringify(beatCue));
  const beat: number = beatCue.value;
  TestValidator.predicate(
    `b's synced stand starts on the third beat at ${beat} s: ${listen?.entryTime} s`,
    listen?.id === "listen" &&
      Math.abs(beat - (2 * 60) / 90) < tolerance &&
      Math.abs(listen.entryTime - beat) < tolerance,
  );
  TestValidator.equals(
    "a plays a single gesture overlay",
    overlays.map(({ name }) => name),
    ["gesture"],
  );
  TestValidator.predicate(
    "the gesture starts with a's final stand",
    ready?.id === "ready" &&
      gesture !== undefined &&
      Math.abs(gesture.entryTime - ready.entryTime) < tolerance,
  );
  sdkAssertTake(
    "until, over, sync, with, together and a layer",
    take,
    prepared,
  );
}
