import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanPerformance } from "@automovie/motions";
import {
  FamilyCaseKit
} from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import {
  swim
} from "../../../../../packages/motions/src/sport/internal/swim";
import { TestValidator } from "@nestia/e2e";

const ACTOR = "a";
const SEED = "swim-mode-entry";
const WATER = 0.8;
const SAMPLE = 1 / 240;
type Stroke = IAutoMovieMotionHumanSwim.Kind;

/** A surface swimmer keeps the waterline and continues from its displayed pose. *
 * @evidence contracts/development/common.md#meaningful-documentation Defines authored surface stroke clocks, continuous mode cuts, upright breathing and consistency of split and combined takes.
 * @evidence contracts/development/testing.md#behavioral-verification Composes actual played swim modes on a stored rig, samples hips, hands and mouth near cuts and cues, and compares two same-mode takes against one two-cycle take.
 * @evidence contracts/development/testing.md#independent-expectations The water plane is 0.8 m and the tread mouth target is 0.85 m. Declared cut displacement and mouth tolerances bound playback, while equivalent two-cycle takes must agree within 2 mm at sampled bones.
 */
export function test_motions_sport_swim_modes(): void {
  const { body }: FamilyCaseKit.IBody = FamilyCaseKit.body("m-average");
  // A trained swimmer's cycle is the stroke's authored one varied by the
  // two-level timing law (Wing and Kristofferson 1973): the trained
  // coefficient of variation and motor term, at the smoothstep 20/27 of the
  // trained level between 7 % and 2.5 % and between 25 ms and 10 ms.
  const share: number = 20 / 27;
  const cv: number = 0.07 + (0.025 - 0.07) * share;
  const motor: number = 0.025 + (0.01 - 0.025) * share;
  for (const [stroke, seconds] of [
    ["frontCrawl", 1.4],
    ["treadWater", 1],
    ["backstroke", 1.4],
    ["breaststroke", 1.35],
    ["float", 2],
  ] as const) {
    const take: AutoMovieMotionHumanPerformance = film(body, [stroke]);
    const twice: AutoMovieMotionHumanPerformance = film(body, [stroke], 2);
    const spread: number = Math.sqrt(motor ** 2 + (cv * seconds) ** 2);
    TestValidator.predicate(
      `${stroke} swims one cycle near its authored one, at one rate a take`,
      () =>
        Math.abs(take.duration - seconds) < 4 * spread &&
        Math.abs(twice.duration - 2 * take.duration) < 1e-9,
    );
  }

  for (const strokes of [
    ["frontCrawl", "treadWater", "float"],
    ["backstroke", "treadWater"],
    ["breaststroke", "treadWater"],
    ["treadWater", "frontCrawl"],
    ["frontCrawl", "backstroke"],
    ["backstroke", "frontCrawl"],
  ] as const) {
    const take: AutoMovieMotionHumanPerformance = film(body, strokes);
    const segments = take.segments(ACTOR);
    for (let i: number = 1; i < strokes.length; ++i) {
      const before: Stroke = strokes[i - 1]!;
      const after: Stroke = strokes[i]!;
      const segment: IAutoMovieMotionHumanSegment = segments[i]!;
      const middle: number = segment.start + 0.78;
      const hips = take.bones(ACTOR, middle).get("hips")!.worldPosition;
      const chest = take.bones(ACTOR, middle).get("chest")!.worldPosition;
      continuous(take, segment.start, `${before} to ${after}`);
      if (after === "treadWater")
        TestValidator.predicate(`${before} to upright breathing tread`, () => {
          const later = take.bones(ACTOR, segment.end - SAMPLE);
          return (
            chest.y - hips.y > 0.3 &&
            Math.abs(mouth(take, body, middle) - (WATER + 0.05)) < 0.002 &&
            AutoMovieEngineVector3.distance(hips, later.get("hips")!.worldPosition) < 0.002
          );
        });
      if (after === "frontCrawl") breath(take, body, segment);
      if (
        (before === "frontCrawl" && after === "backstroke") ||
        (before === "backstroke" && after === "frontCrawl")
      )
        TestValidator.predicate(
          "an opposite heading rolls on the surface",
          () => {
            for (let t = segment.start; t < segment.start + 0.65; t += 1 / 60) {
              const bones = take.bones(ACTOR, t);
              if (
                Math.abs(bones.get("head")!.worldPosition.y - WATER) > 0.19 ||
                Math.abs(
                  bones.get("chest")!.worldPosition.y -
                    bones.get("hips")!.worldPosition.y,
                ) > 0.14
              )
                return false;
            }
            return true;
          },
        );
    }
  }

  const repeat: AutoMovieMotionHumanPerformance = film(body, ["frontCrawl", "frontCrawl"]);
  const longer: AutoMovieMotionHumanPerformance = film(body, ["frontCrawl"], 2);
  const next = repeat.segments(ACTOR)[1]!;
  continuous(repeat, next.start, "consecutive crawl cycles");
  breath(repeat, body, next);
  for (const t of [2.37, 1.65, 2.73, 1.4, 2.37]) {
    const a = repeat.bones(ACTOR, t);
    const b = longer.bones(ACTOR, t);
    TestValidator.predicate("two crawls match one two-cycle take", () =>
      (["hips", "chest", "leftHand", "rightFoot"] as const).every(
        (bone) =>
          AutoMovieEngineVector3.distance(
            a.get(bone)!.worldPosition,
            b.get(bone)!.worldPosition,
          ) < 0.002,
      ),
    );
  }
}

function film(
  body: IAutoMovieMotionHumanBody,
  strokes: readonly Stroke[],
  count: number = 1,
): AutoMovieMotionHumanPerformance {
  let chain = AutoMovieMotionHumanChain.subject(ACTOR);
  for (const kind of strokes) chain = chain.swim({ kind, water: WATER, count });
  return new AutoMovieMotionHumanPerformance({
    seed: SEED,
    performers: [
      {
        subject: ACTOR,
        body,
        yaw: 25,
        at: { x: 0, y: 0, z: -3 },
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: chain.node,
  });
}

function continuous(take: AutoMovieMotionHumanPerformance, cut: number, label: string): void {
  const at = take.bones(ACTOR, cut);
  for (const t of [cut - SAMPLE, cut + SAMPLE]) {
    const edge = take.bones(ACTOR, t);
    TestValidator.predicate(`${label} has no cut jump`, () =>
      (["hips", "leftHand", "rightHand"] as const).every(
        (bone) =>
          AutoMovieEngineVector3.distance(
            edge.get(bone)!.worldPosition,
            at.get(bone)!.worldPosition,
          ) < (bone === "hips" ? 0.009 : 0.028),
      ),
    );
  }
}

function mouth(
  take: AutoMovieMotionHumanPerformance,
  body: IAutoMovieMotionHumanBody,
  t: number,
): number {
  const local = body.surfaces.regions.mouth;
  const frame = take.bones(ACTOR, t).get(local.bone)!;
  return (
    frame.worldPosition.y +
    AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, local.point).y
  );
}

function breath(
  take: AutoMovieMotionHumanPerformance,
  body: IAutoMovieMotionHumanBody,
  segment: IAutoMovieMotionHumanSegment,
): void {
  const cue = segment.plan.events.find((event) => event.name === "breath1")!;
  const t: number = segment.start + cue.share * segment.plan.duration;
  TestValidator.predicate(
    "the crawl's breathing cue reaches the plane's clearance",
    () => Math.abs(mouth(take, body, t) - (WATER + swim.CLEAR)) < 0.004,
  );
}
