import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePathFrame,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { traceFilmPath } from "./traceFilmPath";

function frame(time: number, position: IAutoMovieVector3, tangent: IAutoMovieVector3 = { x: 0, y: 0, z: 1 }): IAutoMoviePathFrame {
  return { time, position, yawDeg: (Math.atan2(tangent.x, tangent.z) * 180) / Math.PI, tangent };
}

function walk(
  frames: IAutoMoviePathFrame[],
  extra: Partial<IAutoMovieRenderFilmProduction.IPathWalk> = {},
): IAutoMovieRenderFilmProduction.IPathWalk {
  return {
    id: "w",
    path: "hero",
    startSeconds: 1,
    requestedSpeed: 1.4,
    locomotion: {
      motion: { id: "walk", skeleton: "human", duration: 1, loop: "repeat", keyframes: [] },
      frames,
      length: 2,
      speed: 1.2,
      cycles: 3,
    },
    ...extra,
  };
}

function sample(time: IAutoMovieInspectionDiagnostics.ITime, path: string = "hero"): IAutoMovieRenderMotionTrailSource.ISample {
  return { time, entry: null, path, object: new THREE.Object3D() };
}

const STRAIGHT: IAutoMoviePathFrame[] = [
  frame(0, { x: 0, y: 0, z: 0 }),
  frame(1, { x: 0, y: 0, z: 1 }),
  frame(2, { x: 0, y: 0.5, z: 2 }),
];

describe("traceFilmPath", (): void => {
  test("reads the walk's route, paces, baseline and gait phase on the film clock", (): void => {
    const observation: IAutoMovieRenderMotionTrailSource.IObservation | undefined = traceFilmPath([walk(STRAIGHT)]).read(
      sample({ filmTime: 2.5 }),
    );
    assert.ok(observation !== undefined);
    assert.deepEqual(observation.route, {
      id: "w",
      points: STRAIGHT.map((entry: IAutoMoviePathFrame): IAutoMovieVector3 => entry.position),
      requestedSpeed: 1.4,
      effectiveSpeed: 1.2,
    });
    // Local 1.5 s sits halfway between the second and third keyframes.
    assert.deepEqual(observation.baseline, frame(1.5, { x: 0, y: 0.25, z: 1.5 }));
    // 1.5 of 2 s through three cycles is 2.25 cycles, phase 0.25.
    assert.equal(observation.phase, 0.25);
  });

  test("reads nothing for another node, or before or after the bake", (): void => {
    const source: IAutoMovieRenderMotionTrailSource = traceFilmPath([walk(STRAIGHT)]);
    assert.equal(source.read(sample({ filmTime: 2 }, "villain")), undefined);
    assert.equal(source.read(sample({ filmTime: 0.999 })), undefined);
    assert.equal(source.read(sample({ filmTime: 3.001 })), undefined);
    assert.notEqual(source.read(sample({ filmTime: 1 })), undefined);
    assert.notEqual(source.read(sample({ filmTime: 3 })), undefined);
  });

  test("runs a shot walk on that shot's clock only", (): void => {
    const source: IAutoMovieRenderMotionTrailSource = traceFilmPath([walk(STRAIGHT, { shot: "s1" })]);
    assert.equal(source.read(sample({ filmTime: 2 })), undefined);
    assert.equal(source.read(sample({ filmTime: 2, shot: { path: "s2", time: 2 } })), undefined);
    const read: IAutoMovieRenderMotionTrailSource.IObservation | undefined = source.read(
      sample({ filmTime: 40, shot: { path: "s1", time: 1.5 } }),
    );
    assert.deepEqual(read?.baseline?.position, { x: 0, y: 0, z: 0.5 });
  });

  test("answers with the first walk whose node and clip cover the sample", (): void => {
    const source: IAutoMovieRenderMotionTrailSource = traceFilmPath([
      walk(STRAIGHT, { id: "early", startSeconds: 0 }),
      walk(STRAIGHT, { id: "late", startSeconds: 5 }),
      walk(STRAIGHT, { id: "overlap", startSeconds: 0 }),
    ]);
    assert.equal(source.read(sample({ filmTime: 1 }))?.route?.id, "early");
    assert.equal(source.read(sample({ filmTime: 6 }))?.route?.id, "late");
  });

  test("blends facing through the unit tangent and keeps the earlier facing at a reversal", (): void => {
    const turn: IAutoMovieRenderMotionTrailSource.IObservation | undefined = traceFilmPath([
      walk([frame(0, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), frame(1, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 })]),
    ]).read(sample({ filmTime: 1.5 }));
    assert.ok(turn?.baseline !== undefined);
    assert.ok(Math.abs(turn.baseline.tangent.x - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(turn.baseline.tangent.z - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(turn.baseline.yawDeg - 45) < 1e-12);
    const reversal: IAutoMovieRenderMotionTrailSource.IObservation | undefined = traceFilmPath([
      walk([frame(0, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), frame(1, { x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 })]),
    ]).read(sample({ filmTime: 1.5 }));
    assert.deepEqual(reversal?.baseline?.tangent, { x: 1, y: 0, z: 0 });
    assert.equal(reversal?.baseline?.yawDeg, 90);
  });

  test("gives a single-keyframe bake its frame and no phase", (): void => {
    const still: IAutoMovieRenderMotionTrailSource.IObservation | undefined = traceFilmPath([
      walk([frame(0, { x: 2, y: 0, z: 3 })]),
    ]).read(sample({ filmTime: 1 }));
    assert.deepEqual(still?.baseline, frame(0, { x: 2, y: 0, z: 3 }));
    assert.equal(still !== undefined && "phase" in still, false);
    assert.equal(traceFilmPath([walk([frame(0, { x: 2, y: 0, z: 3 })])]).read(sample({ filmTime: 1.01 })), undefined);
  });

  test("keeps both ends and an even subset of a route longer than 1,201 points", (): void => {
    const frames: IAutoMoviePathFrame[] = Array.from(
      { length: 2_401 },
      (_: unknown, index: number): IAutoMoviePathFrame => frame(index / 100, { x: index, y: 0, z: 0 }),
    );
    const points: readonly IAutoMovieVector3[] | undefined = traceFilmPath([walk(frames)]).read(sample({ filmTime: 1 }))?.route
      ?.points;
    assert.ok(points !== undefined);
    assert.equal(points.length, 1_201);
    assert.deepEqual(
      points.map((point: IAutoMovieVector3): number => point.x),
      Array.from({ length: 1_201 }, (_: unknown, k: number): number => 2 * k),
    );
  });
});
