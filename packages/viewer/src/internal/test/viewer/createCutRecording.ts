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
import type {
  AutoMovieRenderDrawFilm,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";
import * as THREE from "three";

/**
 * A film of two shots for the scene mount, with a record of every placement
 * and drawing step asked of it, in order.
 *
 * Shot A runs on its own clock one second ahead of the film's. Shot B follows
 * by a hard cut at 2 s, or through `transition` from 1 s. One box, `hero`,
 * stands at x = -1 while A is placed and at x = 1 while B is, so a picture or a
 * trail tells which shot it was read in.
 */
export function createCutRecording(
  transition: ITransition | null,
): createCutRecording.IRecording {
  const calls: createCutRecording.ICall[] = [];
  const production: IAutoMovieProductionReader = prepareCut(transition);
  const start: number = production.layout.entries[1]!.start;
  const runtime: number = production.duration;
  const scene: THREE.Scene = new THREE.Scene();
  const hero: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshBasicMaterial(),
  );
  hero.name = "hero";
  hero.position.set(-1, 0, -5);
  scene.add(hero);
  function record(name: string, shot: string | null, ...numbers: number[]): void {
    calls.push({ name, shot, numbers });
  }
  function show(shot: string): void {
    hero.position.x = shot === "shot:a" ? -1 : 1;
    scene.updateMatrixWorld(true);
  }
  return {
    calls,
    subject: {
      scene,
      camera: new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100),
      durationSeconds: runtime,
      fps: 24,
      width: 64,
      height: 36,
      production,
      cut: {
        runtime,
        entries: [
          { entry: 0, shot: "shot:a", start: 0, played: 2, offset: 1 },
          { entry: 1, shot: "shot:b", start, played: 4, offset: 0 },
        ],
      },
      seek: async (seconds: number): Promise<void> => {
        record("seek", null, seconds);
        show(seconds < start ? "shot:a" : "shot:b");
      },
      seekShot: async (
        shot: string,
        time: number,
        seconds: number,
      ): Promise<void> => {
        record("seekShot", shot, time, seconds);
        show(shot);
      },
      beforeDraw: (
        _renderer: AutoMovieRenderDrawFilm.IRenderer,
        seconds: number,
      ): void => record("beforeDraw", null, seconds),
      dispose: (): void => {},
    },
  };
}

/** Types of the recording film. */
export namespace createCutRecording {
  /** The film and what was asked of it. */
  export interface IRecording {
    /** The draw scene. */
    subject: IAutoMovieRenderDrawScene<AutoMovieRenderDrawFilm.IRenderer>;

    /** Every placement and drawing step, in order. */
    calls: ICall[];
  }

  /** One recorded call. */
  export interface ICall {
    /** `seek`, `seekShot` or `beforeDraw`, or a name of the suite's own. */
    name: string;

    /** The shot `seekShot` placed, or null for any other call. */
    shot: string | null;

    /** The second, or for `seekShot` the shot's own time and the second. */
    numbers: number[];
  }
}

/** How shot A gives way to shot B. */
interface ITransition {
  readonly kind: "fade" | "crossDissolve";
  readonly duration: number;
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "cut.ts",
  line: 1,
  column: 1,
};

const REST: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Compile the edit, so its layout is the film clock's own. */
function prepareCut(transition: ITransition | null): IAutoMovieProductionReader {
  const performance: IAutoMovieMotionPerformance = holdBall(8);
  function play(
    id: string,
    start: number,
    duration: number,
    leaves: ITransition | null,
  ): IAutoMovieSequenceShot {
    const shot: IAutoMovieShot = {
      type: "shot",
      id,
      location: LOCATION,
      name: null,
      scene: { type: "scene", id: "studio", name: null, location: LOCATION, performance },
      source: {
        start: { type: "second", seconds: 0, location: LOCATION },
        end: { type: "second", seconds: 8, location: LOCATION },
      },
      subjects: [],
      placement: {
        type: "fixed",
        location: LOCATION,
        frame: { ...REST, position: { x: 0, y: 0, z: 4 } },
      },
      solve: { type: "track", location: LOCATION },
      lens: {
        location: LOCATION, focalLength: 50, sensorWidth: 36, sensorHeight: 24,
        shiftX: 0, shiftY: 0, near: 0.1, far: 100,
      },
      focus: { type: "distance", location: LOCATION, metres: 4 },
      exposure: { location: LOCATION, aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", location: LOCATION, radius: 0.1 },
      lightSet: null,
    };
    return {
      type: "play",
      id: `play-${id}`,
      location: LOCATION,
      shot,
      playbackRate: 1,
      trim: { type: "seconds", start, duration, location: LOCATION },
      transition: leaves && {
        kind: leaves.kind,
        location: LOCATION,
        inOffset: 0,
        outOffset: leaves.duration,
      },
    };
  }
  const sequence: IAutoMovieSequence = {
    type: "sequence",
    id: "cut",
    name: null,
    location: LOCATION,
    rate: { numerator: 24, denominator: 1 },
    entries: [
      // A's played second under the transition comes from its source handle.
      play("shot:a", 1, 2 - (transition?.duration ?? 0), transition),
      play("shot:b", 0, 4, null),
    ],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result = compiler.film.prepare(sequence);
    if (!result.success)
      throw new Error(JSON.stringify(result.errors), { cause: result.errors });
    return result.value;
  } finally {
    compiler.close();
  }
}

/** A ball at rest, the least a shot can film. */
function holdBall(seconds: number): IAutoMovieMotionPerformance {
  return {
    type: "performance",
    id: "rest",
    location: LOCATION,
    performers: [{
      id: "ball",
      location: LOCATION,
      source: {
        type: "spawn",
        frame: REST,
        subject: {
          type: "model", id: "sphere", name: "Ball", location: LOCATION,
          draw: { family: "ball", units: {} },
          parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
          physics: { mass: 1, material: "rubber" },
        },
      },
      actions: [{
        id: "rest",
        location: LOCATION,
        bindings: [],
        program: {
          type: "program",
          id: "hold",
          location: LOCATION,
          parameters: [
            { type: "seconds", name: "start", clock: "film", default: 0 },
            { type: "seconds", name: "end", clock: "film", default: seconds },
          ],
          commands: [{
            id: "pose", location: LOCATION, type: "hold", start: "start", end: "end",
            constant: {
              type: "transform",
              value: REST,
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
