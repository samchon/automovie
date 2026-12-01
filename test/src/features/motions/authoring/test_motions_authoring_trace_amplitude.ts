import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrace";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** The seeds the size and the refusal are read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 12 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/**
 * `AutoMovieMotionHumanTrace.along` draws each pass at its own size
 * (`trace.amplitude`): a novice's two passes differ, a seed replays, the size
 * stays within its truncated scatter, a window with no room above the path's
 * time-optimal timing draws it at size 1, and a path near the arm's limit is
 * refused alike for every seed.
 *
 * Scenarios, on a standing performer facing +Z and a level path in the
 * horizontal plane through the right shoulder:
 *
 * 1. Under one seed, a novice's two passes (two instances of the action)
 *    differ in size, and the same instance gives the same size again.
 * 2. Over 12 seeds every novice size lies within 1 ± 0.1 · 2 (√0.5 + √0.5),
 *    the truncated envelope of its two draws, and not every size is 1.
 * 3. A window exactly as long as the path's time-optimal timing (the least
 *    window a 10 ms window's refusal names) draws every seed at size 1.
 * 4. A straight path from 0.15 m ahead of the shoulder whose far end lies at
 *    0.15 m + (span − 0.15 m) / 1.2 · s from it reaches the arm's span at a
 *    size of 1.2: inside the elite's largest size (1 + 0.05 · 2.83) for every
 *    seed, beyond the novice's (1 + 0.1 · 2.83), so the novice is refused on
 *    `reach` at `path.points[1]` for every seed and the elite never.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the per-pass draw, replay, the envelope, the window shrink and the envelope-judged reach.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through performers' contexts at two skills, seeds and instances, and prepares it on the entry posture to read the reach refusal.
 * @evidence contracts/development/testing.md#independent-expectations The envelope is the cited scatter times two truncated spreads combined by the even style share; the borderline path's far end is placed from the arm's span the refusal states and the shoulder read from the entry posture, so its reach at each size is a sum of distances along one line.
 */
export async function test_motions_authoring_trace_amplitude(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = (
    level: "novice" | "elite",
    seed: string = "unit",
    instance: number = 1,
  ): IAutoMovieMotionHumanActionContext => {
    const base = motionActionContext(body, {}, { seed, subject: "a" });
    const skill = HumanSkill.resolve({ type: "level", level }, seed);
    return {
      ...base,
      skill,
      random: (channel: string) =>
        HumanSkill.stream(skill, "a", "trace", instance, channel),
    };
  };
  const window = (seconds: number): IAutoMovieMotionHumanPhases<string> =>
    AutoMovieMotionHumanPhases.sequence(context("novice"), {
      phases: [
        { name: "trace", length: seconds, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    });
  const entry: IAutoMovieMotionHumanPosture = context("novice").entry.posture;
  const before: IAutoMovieMotionHumanPrimitive.Reader = (): IAutoMovieMotionHumanPosture => entry;
  const shoulder: IAutoMovieVector3 = poseBones(body, resolveHumanPosture(body, entry).pose).get(
    "rightUpperArm",
  )!.worldPosition;
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: shoulder, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const along = (
    ctx: IAutoMovieMotionHumanActionContext,
    points: IAutoMovieVector3[],
    phases: IAutoMovieMotionHumanPhases<string> = window(1),
  ): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanTrace.along(ctx, {
      phases,
      effector: { type: "hand", side: "right", surface: "palm" },
      path: { type: "polyline", points } satisfies IAutoMovieMotionHumanTracePolyline,
      frame,
      from: "trace",
      to: "after",
    });
  const size = (part: IAutoMovieMotionHumanAuthoring.IPart): number =>
    part.variations!.find((u) => u.key === "trace.amplitude")!.value;
  const refusal = (make: () => IAutoMovieMotionHumanAuthoring.IPart): AutoMovieMotionHumanRefusal | undefined =>
    captureRefusal(AutoMovieMotionHumanRefusal, (): void =>
      make().primitives[0]!.prepare?.(before),
    ) ?? undefined;

  const near: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0.2 },
    { x: -0.15, y: 0, z: 0.3 },
  ];
  TestValidator.predicate(
    "a novice's two passes differ in size, and a pass replays",
    size(along(context("novice", "s", 1), near)) !== size(along(context("novice", "s", 2), near)) &&
      size(along(context("novice", "s", 1), near)) === size(along(context("novice", "s", 1), near)),
  );

  const sizes: number[] = SEEDS.map((seed: string): number =>
    size(along(context("novice", seed), near)),
  );
  const envelope: number = 0.1 * 2 * (Math.sqrt(0.5) + Math.sqrt(0.5));
  TestValidator.predicate(
    "every novice size lies within the truncated envelope, and the sizes vary",
    sizes.every((s: number): boolean => Math.abs(s - 1) <= envelope + 1e-12) &&
      sizes.some((s: number): boolean => s !== 1),
  );

  // The bound a refusal states, from its feasible range.
  const bound = (
    refused: AutoMovieMotionHumanRefusal | undefined,
    end: "minimum" | "maximum",
  ): number => {
    const feasible = refused?.feasible;
    return feasible?.kind === "range" ? (feasible[end] ?? 0) : 0;
  };
  const least: number = bound(
    refusal(() => along(context("novice"), near, window(0.01))),
    "minimum",
  );
  TestValidator.predicate(
    "a window with no room above the time-optimal timing draws size 1",
    SEEDS.every((seed: string): boolean => size(along(context("novice", seed), near, window(least))) === 1),
  );

  const span: number = bound(
    refusal(() =>
      // A window long enough for the 3 m segment, so only the reach refuses.
      along(
        context("elite"),
        [
          { x: 0, y: 0, z: 0.15 },
          { x: 0, y: 0, z: 3 },
        ],
        window(5),
      ),
    ),
    "maximum",
  );
  const border: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0.15 },
    { x: 0, y: 0, z: 0.15 + (span - 0.15) / 1.2 },
  ];
  const verdicts = (level: "novice" | "elite"): (string | undefined)[] =>
    SEEDS.map((seed: string): string | undefined => {
      const refused: AutoMovieMotionHumanRefusal | undefined = refusal(() =>
        along(context(level, seed), border),
      );
      return refused === undefined ? undefined : `${refused.kind}:${refused.axis}`;
    });
  TestValidator.equals(
    "a borderline path is refused for the novice at every seed",
    verdicts("novice"),
    SEEDS.map((): string => "reach:path.points[1]"),
  );
  TestValidator.equals(
    "and admitted for the elite at every seed",
    verdicts("elite"),
    SEEDS.map((): undefined => undefined),
  );
}
