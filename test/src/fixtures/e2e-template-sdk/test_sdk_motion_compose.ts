import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  type AutoMovieMotionHumanChainCore,
  AutoMovieMotionHumanCue,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanGrammar,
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

  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_compose.ts", line: 43, column: 1,
  };
  const a: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a")
    .play({ id: "wait", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 1 }) })
    .until({ type: "share", ratio: 0.5 })
    .play({ id: "close", location, ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 0.5 } }) })
    .play({ id: "ready", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 1.5 }) })
    .over((overlay: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore =>
      overlay.play({
        id: "palms",
        location,
        ...AutoMovieMotionHumanEveryday.gesture({
          kind: "palmsTogether",
          approach: 0.5,
          hold: 0.3,
          site: {
            type: "world",
            transform: {
              position: { x: 0, y: 1.25, z: 0.8 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
      }),
    );
  const b: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("b")
    .play({ id: "listen", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 2 }) })
    .sync({ type: "cue", track: "score", event: "beat", index: 2 });
  // The initiator offers a vertical palm halfway between the two roots.
  const offerFrame = {
    type: "world",
    transform: {
      position: { x: -0.12, y: 1.1, z: 0.9 },
      rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
  } as const;
  const tracks: readonly AutoMovieMotionHumanChainCore[] =
    AutoMovieMotionHumanChain.together([
      {
        chain: a,
        playing: {
          id: "offer", location,
          ...AutoMovieMotionHumanExchange.handshake({ subject: "a", partner: "b", partnerAction: "refuse",
            hand: "right", outcome: "offer", hold: 1, approach: 0.5, at: offerFrame }),
        },
      },
      {
        chain: b,
        playing: {
          id: "refuse", location,
          ...AutoMovieMotionHumanExchange.handshake({ subject: "b", partner: "a", partnerAction: "offer",
            hand: "right", outcome: "refuse", hold: 1, approach: 0.5, at: offerFrame }),
        },
      },
    ]);
  const started: number = performance.now();
  const input: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "sdk-compose",
    location,
    performers: [
      {
        id: "a", location, seed: "sdk-compose",
        source: {
          type: "spawn", subject: sdkBody("a-body"),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: tracks[0]!.actions,
        layers: [{ type: "wholeFilm", layer: AutoMovieMotionHumanSecondary.breath() }],
      },
      {
        id: "b", location, seed: "sdk-compose",
        source: {
          type: "spawn", subject: sdkBody("b-body"),
          frame: { position: { x: 0, y: 0, z: 1.3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        },
        profile: { proficiency: { type: "level", level: "amateur" } },
        actions: tracks[1]!.actions,
      },
    ],
    cues: { score: AutoMovieMotionHumanCue.beats({ bpm: 90, count: 16 }) },
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const people = ["a", "b"];
    const result: ReturnType<typeof compiler.motion.author.prepare> = compiler.motion.author.prepare(input, {
      shapes: people, keypoints: people, mass: people,
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const prepared: number = performance.now() - started;
    const take: IAutoMoviePerformanceReader = result.value;
    const left: readonly IAutoMoviePerformanceReader.IAction[] = take.actions.filter((row) => row.performer === "a" && row.overlay === null);
    const right: readonly IAutoMoviePerformanceReader.IAction[] = take.actions.filter((row) => row.performer === "b" && row.overlay === null);
    const overlays: readonly IAutoMoviePerformanceReader.IAction[] = take.actions.filter((row) => row.performer === "a" && row.overlay !== null);
    const wait: IAutoMoviePerformanceReader.IAction | undefined = left[0];
    const ready: IAutoMoviePerformanceReader.IAction | undefined = left.at(-2);
    const listen: IAutoMoviePerformanceReader.IAction | undefined = right[0];
    const gesture: IAutoMoviePerformanceReader.IAction | undefined = overlays[0];
    const offer: IAutoMoviePerformanceReader.IAction | undefined = left.at(-1);
    const refusal: IAutoMoviePerformanceReader.IAction | undefined = right.at(-1);
    const tolerance: number = 1e-6;
    assert.equal(wait?.action, "wait");
    assert.equal(ready?.action, "ready");
    assert.equal(listen?.action, "listen");
    assert.equal(gesture?.action, "palms");
    assert.equal(gesture.overlay, "ready");
    assert.equal(offer?.action, "offer");
    assert.equal(refusal?.action, "refuse");

    // OpenTimelineIO 363d71e8, Stack::available_range and TimeRange::contains.
    const join: number = Math.max(ready.interval.end, listen.interval.end, gesture.interval.end);
    for (const role of [offer, refusal]) {
      assert.equal(role.program, "handshake");
      assert.ok(Math.abs(role.entry - join) < tolerance, JSON.stringify(role));
      assert.ok(!take.contacts.some((contact) =>
        contact.performer === role.performer && contact.action === role.action && contact.kind === "grip",
      ));
    }
    assert.ok(Math.abs(offer.entry - refusal.entry) < tolerance);
    let previous: number = Math.max(offer.entry, refusal.entry);
    const end: number = Math.min(offer.interval.end, refusal.interval.end);
    for (const event of ["ready", "relax"]) {
      const offered: IAutoMoviePerformanceReader.IEvent | undefined = offer.events.find(({ name }) => name === event);
      const declined: IAutoMoviePerformanceReader.IEvent | undefined = refusal.events.find(({ name }) => name === event);
      assert.ok(offered && declined, event);
      assert.ok(Math.abs(offered.filmSecond - declined.filmSecond) < tolerance);
      for (const time of [offered.filmSecond, declined.filmSecond])
        assert.ok(previous < time && time < end, event);
      previous = Math.max(offered.filmSecond, declined.filmSecond);
    }
    assert.ok(Math.abs(wait.interval.end - wait.entry - 0.5) < tolerance);
    const beat: IAutoMoviePerformanceReader.ICue | undefined = take.cues.find((cue) =>
      cue.track === "score" && cue.event === "beat" && cue.index === 2,
    );
    assert.ok(beat);
    assert.ok(Math.abs(beat.filmSecond - (2 * 60) / 90) < tolerance);
    assert.ok(Math.abs(listen.entry - beat.filmSecond) < tolerance);
    assert.deepEqual(overlays.map(({ program }) => program), ["gesture"]);
    assert.ok(Math.abs(gesture.entry - ready.entry) < tolerance);
    sdkAssertTake("cut, overlay, sync, join and layer", compiler, take, ["a", "b"], prepared);
  } finally {
    compiler.close();
  }
}
