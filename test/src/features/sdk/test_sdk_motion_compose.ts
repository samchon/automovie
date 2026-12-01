import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCue,
  AutoMovieMotionHumanExpression,
  AutoMovieMotionHumanGrammar,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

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
 * 2. Two performers face each other 1.6 m apart. `a` stands, is cut at half
 *    its stand (`until`), walks to 0.5 m and stands with palms together laid
 *    over that stand (`over`); `b` stands with its start synced to the third
 *    beat of a 90 bpm score (`sync`); both chains play at once (`with`) and
 *    then shake hands (`mutual`, `pair`); `a` breathes under everything
 *    (`layers`). Each performer's last segment is the handshake, `b`'s stand
 *    starts on the beat, and `a` has the gesture overlay.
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

  const a: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("a")
    .stand({ hold: 1 }, "wait")
    .until({ type: "share", share: 0.5 })
    .walk({ to: { x: 0, y: 0, z: 0.5 } }, "close")
    .stand({ hold: 1.5 }, "ready")
    .over(
      (overlay: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
        overlay.gesture({ kind: "palmsTogether" }, "palms"),
    );
  const b: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("b")
    .stand({ hold: 2 }, "listen")
    .sync({ of: "score", event: "beat", index: 2 });
  const composition: IAutoMovieComposition = {
    type: "sequence",
    parts: [
      a.with(b).node,
      AutoMovieMotionHumanChain.pair(
        AutoMovieMotionHumanChain.subject("a"),
        AutoMovieMotionHumanChain.subject("b"),
      ).handshake().node,
    ],
  };
  const body: IAutoMovieMotionHumanBody = sdkBody("a");

  const started: number = performance.now();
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
          at: { x: 0, y: 0, z: 1.6 },
          yaw: 180,
          proficiency: { type: "level", level: "amateur" },
        },
      ],
      composition,
      cues: { score: AutoMovieMotionHumanCue.beats({ bpm: 90, count: 16 }) },
      layers: {
        a: [{ type: "wholeFilm", layer: AutoMovieMotionHumanExpression.breath() }],
      },
    });
  const prepared: number = performance.now() - started;
  const names = (subject: string): string[] =>
    take
      .segments(subject)
      .map((segment: IAutoMovieMotionHumanSegment): string => segment.name);
  TestValidator.predicate(
    `each performer ends on the handshake: a ${names("a").join(", ")}; b ${names("b").join(", ")}`,
    names("a").at(-1) === "handshake" && names("b").at(-1) === "handshake",
  );
  const beat: number = take.instant({ of: "score", event: "beat", index: 2 });
  const listen: IAutoMovieMotionHumanSegment | undefined = take
    .segments("b")
    .find((segment: IAutoMovieMotionHumanSegment): boolean => segment.name === "stand");
  TestValidator.predicate(
    `b's synced stand starts on the third beat at ${beat} s: ${listen?.start} s`,
    listen !== undefined && Math.abs(listen.start - beat) < 1e-6,
  );
  TestValidator.equals(
    "a's gesture rides its last stand",
    take
      .overlays("a")
      .map((overlay: IAutoMovieMotionHumanSegment.IOverlay): string => overlay.name),
    ["gesture"],
  );
  sdkAssertTake("until, over, sync, with, mutual and a layer", take, prepared);
}
