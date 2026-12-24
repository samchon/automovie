import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";
import { onTestFinished } from "vitest";

/** Central trims and outgoing handles for an actual retained edit. */
export function createTestProduction(
  plays: readonly {
    shot: string;
    duration: number;
    start?: number;
    rate?: number;
    dissolve?: number;
    fade?: number;
    events?: readonly { id: string; seconds: number; kind?: IAutoMovieShot.IEvent["kind"] }[];
  }[],
  rate: number | IAutoMovieProductionFrameRate = 24,
  id: string = "seq",
): IAutoMovieProductionReader {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished((): void => compiler.close());
  const location: IAutoMovieCompilerLocation = { file: "edit.ts", line: 1, column: 1 };
  const sequence: IAutoMovieSequence = {
    type: "sequence", id, name: null, location,
    rate: typeof rate === "number" ? { numerator: rate, denominator: 1 } : rate,
    entries: plays.map((play, index: number): IAutoMovieSequenceShot => {
      const id: string = play.shot;
      const shot: IAutoMovieShot = {
        type: "shot", id, location, name: null,
        scene: {
          type: "scene", id: "studio", name: null, location,
          staging: restingBall(8), environment: null,
        },
        source: {
          start: { type: "second", seconds: 0, location },
          end: { type: "second", seconds: 8, location },
        },
        subjects: [],
        events: play.events?.map(({ id, seconds, kind }): IAutoMovieShot.IEvent => ({
          id, location, kind: kind ?? "arrival", subjects: ["ball"],
          at: { type: "second", seconds, location },
        })),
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
        type: "play", id: "play-" + index, location, shot,
        playbackRate: play.rate ?? 1,
        trim: { type: "seconds", start: play.start ?? 0, duration: play.duration, location },
        transition: play.dissolve === undefined && play.fade === undefined ? null : {
          kind: play.fade === undefined ? "crossDissolve" : "fade",
          location, inOffset: 0, outOffset: play.dissolve ?? play.fade!,
        },
      };
    }),
  };
  const result: ReturnType<typeof compiler.film.prepare> = compiler.film.prepare(sequence);
  if (!result.success) throw new Error(JSON.stringify(result.errors), { cause: result.errors });
  return result.value;
}

/** A ball that stays at the origin for so many seconds. */
function restingBall(seconds: number): IAutoMovieStaging {
  const location: IAutoMovieCompilerLocation = { file: "input.mjs", line: 1, column: 1 };
  return {
    type: "staging", id: "trial", location,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "ball", location, fixed: true,
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      rig: {
        type: "rig", id: "sphere", location,
        links: [{ id: "ball", mass: null, solids: [] }],
      },
    }],
    statements: [{ type: "instant", id: "stop", location, at: { type: "second", second: seconds } }],
  };
}
