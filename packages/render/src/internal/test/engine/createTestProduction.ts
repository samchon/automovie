import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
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
    wooden?: boolean;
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
          performance: takePerformance(8, play.wooden),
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
            position: { x: 0, y: 0, z: play.wooden ? 3 : 4 },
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

/** A single held transform with a known extent on the film clock. */
function takePerformance(seconds: number, wooden: boolean = false): IAutoMovieMotionPerformance {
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
          physics: wooden
            ? { mass: 1, material: "wood", acoustic: "wood" }
            : { mass: 1, material: "rubber" },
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
