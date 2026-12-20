import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
} from "@automovie/interface";

/** Keep the original A and B source handles while changing only the cut. */
export function recordedEdit(
  transition: { kind: "fade" | "crossDissolve"; duration: number } | null,
): IAutoMovieProductionReader {
  const location: IAutoMovieCompilerLocation = { file: "viewer.ts", line: 1, column: 1 };
  const performance: IAutoMovieMotionPerformance = takePerformance(8);
  function play(id: string, start: number, duration: number): IAutoMovieSequenceShot {
    const shot: IAutoMovieShot = {
      type: "shot", id, location, name: null,
      scene: {
        type: "scene", id: "studio", name: null, location,
        performance,
      },
      source: {
        start: { type: "second", seconds: 0, location },
        end: { type: "second", seconds: 8, location },
      },
      subjects: [],
      placement: {
        type: "fixed", location,
        frame: {
          position: { x: 0, y: 0, z: 4 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      solve: { type: "track", location },
      lens: {
        location, focalLength: 50, sensorWidth: 36, sensorHeight: 24,
        shiftX: 0, shiftY: 0, near: 0.1, far: 100,
      },
      focus: { type: "distance", location, metres: 4 },
      exposure: { location, aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", location, radius: 0.1 },
      lightSet: null,
    };

    return {
      type: "play", id: "play-" + id, location, shot, playbackRate: 1,
      trim: { type: "seconds", start, duration, location },
      transition: id === "shot:a" && transition
        ? { kind: transition.kind, location, inOffset: 0, outOffset: transition.duration }
        : null,
    };
  }
  const sequence: IAutoMovieSequence = {
    type: "sequence", id: "seq", name: null, location, rate: { numerator: 24, denominator: 1 },
    entries: [play("shot:a", 1, transition ? 1 : 2), play("shot:b", 0, 4)],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result = compiler.film.prepare(sequence);
    if (!result.success) throw new Error(JSON.stringify(result.errors), { cause: result.errors });
    return result.value;
  } finally {
    compiler.close();
  }
}

/** A single held transform with a known extent on the film clock. */
function takePerformance(seconds: number): IAutoMovieMotionPerformance {
  const location: IAutoMovieCompilerLocation = { file: "input.mjs", line: 1, column: 1 };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    type: "performance", id: "trial", location,
    performers: [{
      id: "ball", location,
      source: {
        type: "spawn", frame,
        subject: {
          type: "model", id: "sphere", name: "Ball", location,
          draw: { family: "ball", units: {} },
          parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
          physics: { mass: 1, material: "rubber" },
        },
      },
      actions: [{
        id: "rest", location, bindings: [],
        program: {
          type: "program", id: "hold", location,
          parameters: [
            { type: "seconds", name: "start", clock: "film", default: 0 },
            { type: "seconds", name: "end", clock: "film", default: seconds },
          ],
          commands: [{
            id: "pose", location, type: "hold", start: "start", end: "end",
            constant: {
              type: "transform", value: frame,
              channel: {
                type: "transform", entity: "ball", name: "root",
                fromFrame: "ball", toFrame: "world",
              },
            },
          }],
          outputs: ["pose"],
        },
      }],
    }],
  };
}
