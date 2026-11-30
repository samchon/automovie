import {
  AutoMovieEngineFilm,
  AutoMovieEngineMotionClip,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieMotionPose,
  IAutoMovieMotionToClip,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * An entity starts a quarter-second into the shot, reaches a named turn, and
 * holds its last placement. Two names at one instant share one clip key. An
 * unbounded plan can also use only its exact instants in a bounded shot.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify when the node takes authority and how physical event times reach playback.
 * @evidence contracts/development/testing.md#behavioral-verification Bakes the typed pose reader and samples its node through the production object-motion reader.
 * @evidence contracts/development/testing.md#independent-expectations The expected shot keys subtract the film origin from the half-second grid, boundaries and authored instants.
 */
export function test_engine_motion_entity_plan_to_clip(): void {
  const sampled: number[] = [];
  const plan: IAutoMovieMotionToClip.IEntityProps["plan"] = {
    from: 10.25,
    to: 11.375,
    instants: [
      { name: "prior", seconds: 10 },
      { name: "station", seconds: 10.5 },
      { name: "turn", seconds: 11.125 },
      { name: "cue", seconds: 11.125 },
      { name: "later", seconds: 12 },
    ],
    pose: (seconds: number): IAutoMovieMotionPose => {
      sampled.push(seconds);
      return {
        root: {
          position: { x: seconds - 10, y: -2, z: 3 },
          rotation:
            seconds < 11.125
              ? { x: 0, y: 0, z: 0, w: 1 }
              : { x: 0, y: 1, z: 0, w: 0 },
        },
        links: {},
        travels: {},
      };
    },
  };
  const clip: IAutoMovieClip = AutoMovieEngineMotionClip.entityPlanToClip({
    id: "car-trip",
    node: "car",
    plan,
    window: { from: 10, to: 11.5 },
    sampleRate: 2,
  });
  TestValidator.equals(
    "one sample per exact film key",
    sampled,
    [10.25, 10.5, 10.75, 11.125, 11.25, 11.375],
  );
  TestValidator.equals(
    "both root channels use shot-local keys",
    clip.tracks.map((track) => track.times),
    [
      [0.25, 0.5, 0.75, 1.125, 1.25, 1.375],
      [0.25, 0.5, 0.75, 1.125, 1.25, 1.375],
    ],
  );
  TestValidator.equals("the clip spans the shot", clip.duration, 1.5);
  TestValidator.equals(
    "the node has no authority before its first key",
    AutoMovieEngineFilm.bakedTransformFromClipsAt([clip], "car", 0.125),
    null,
  );
  TestValidator.equals(
    "exact event placement plays at the shot cue",
    AutoMovieEngineFilm.bakedTransformFromClipsAt([clip], "car", 1.125),
    {
      translation: { x: 1.125, y: -2, z: 3 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  );
  TestValidator.equals(
    "the final placement holds",
    AutoMovieEngineFilm.bakedTransformFromClipsAt([clip], "car", 1.5)
      ?.translation.x,
    1.375,
  );

  const unbounded: typeof plan = { ...plan, to: Infinity };
  const exact: IAutoMovieClip = AutoMovieEngineMotionClip.entityPlanToClip({
    id: "station-trip",
    node: "car",
    plan: unbounded,
    window: { from: 10.375, to: 11.125 },
    sampleRate: null,
  });
  TestValidator.equals(
    "exact-only keys inside a bounded shot",
    exact.tracks[0]!.times,
    [0, 0.125, 0.75],
  );
  TestValidator.error("an unbounded plan needs a shot window", () => {
    AutoMovieEngineMotionClip.entityPlanToClip({
      id: "unbounded",
      node: "car",
      plan: unbounded,
    });
  });
}
