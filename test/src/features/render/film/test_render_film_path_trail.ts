import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePathFrame,
} from "@automovie/interface";
import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderMotionTrailSource,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * A film's baked path walk reaches its inspection trail as the authored route,
 * requested and effective pace, interpolated baseline and gait phase.
 *
 * Scenarios, for a two-second walk of two cycles from x = 0 to x = 2 m on the
 * clock of shot `walk`, starting at shot second 1:
 *
 * 1. At shot second 1.5 the walker's root reads the route through both keyframes,
 *    the requested 1.2 m/s and effective 1 m/s, the baseline halfway at x = 0.5
 *    m facing +X at yaw 90 degrees, and phase 0.5.
 * 2. The same instant on another shot, another node, or before the clip reads
 *    nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the two-keyframe fixture, clip clock and expected route, baseline and phase.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the prepared trail source for the matching shot and node, then verifies that each mismatching address returns no observation.
 * @evidence contracts/development/testing.md#independent-expectations The two-metre route over two seconds gives one metre per second and x = 0.5 at local second 0.5. Two cycles in two seconds give phase 0.5 there.
 */
export async function test_render_film_path_trail(): Promise<void> {
  function frame(time: number, x: number): IAutoMoviePathFrame {
    return {
      time,
      position: { x, y: 0, z: 0 },
      yawDeg: 90,
      tangent: { x: 1, y: 0, z: 0 },
    };
  }
  const walk: IAutoMovieRenderFilmProduction.IPathWalk = {
    id: "walker-route",
    path: "walker",
    shot: "walk",
    startSeconds: 1,
    requestedSpeed: 1.2,
    locomotion: {
      motion: {
        id: "walk",
        skeleton: "human",
        duration: 2,
        loop: "none",
        keyframes: [],
      },
      frames: [frame(0, 0), frame(2, 2)],
      length: 2,
      speed: 1,
      cycles: 2,
    },
  };
  const film = AutoMovieRenderFilm.empty({ durationSeconds: 3, fps: 30 });
  const subject: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
    "walk",
    {
      ...film,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => ({
        ...(await film.create()),
        pathWalks: [walk],
      }),
    },
  ).create();
  const source: IAutoMovieRenderMotionTrailSource = subject.inspectMotionTrail!;
  const object: THREE.Object3D = new THREE.Object3D();
  function read(
    path: string,
    shot: string,
    seconds: number,
  ): IAutoMovieRenderMotionTrailSource.IObservation | undefined {
    const time: IAutoMovieInspectionDiagnostics.ITime = {
      filmTime: 10 + seconds,
      shot: { path: shot, time: seconds },
    };
    return source.read({ time, entry: 0, path, object });
  }

  // 1. Inside the clip.
  const inside: IAutoMovieRenderMotionTrailSource.IObservation | undefined =
    read("walker", "walk", 1.5);
  TestValidator.equals("route", inside?.route, {
    id: "walker-route",
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    ],
    requestedSpeed: 1.2,
    effectiveSpeed: 1,
  });
  TestValidator.predicate(
    "baseline halfway along the first second",
    inside?.baseline !== undefined &&
      Math.abs(inside.baseline.time - 0.5) <= 1e-12 &&
      Math.abs(inside.baseline.position.x - 0.5) <= 1e-12 &&
      Math.abs(inside.baseline.yawDeg - 90) <= 1e-12,
  );
  TestValidator.predicate(
    "half a cycle into the walk",
    inside?.phase !== undefined && Math.abs(inside.phase - 0.5) <= 1e-12,
  );

  // 2. Outside the walk's node, clock or span.
  TestValidator.equals("another shot", read("walker", "other", 1.5), undefined);
  TestValidator.equals("another node", read("prop", "walk", 1.5), undefined);
  TestValidator.equals(
    "before the clip",
    read("walker", "walk", 0.5),
    undefined,
  );
  subject.dispose();
}
