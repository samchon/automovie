import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
  IAutoMovieSequenceEntry,
  IAutoMovieSequenceGap,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";
import { onTestFinished } from "vitest";

import type { createTestProduction } from "./createTestProduction";

/**
 * The edit of `createTestProduction`, prepared by the compiler.
 *
 * Only a case that reads the schedule, the events, the event sound or the boundaries of a film needs it,
 * because the film service answers those for no other reader.
 */
export function compileTestProduction(
  plays: readonly (IAutoMovieSequenceGap | compileTestProduction.IPlay)[],
  rate: number | IAutoMovieProductionFrameRate = 24,
  id: string = "seq",
): IAutoMovieProductionReader {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished((): void => compiler.close());
  const sequence: IAutoMovieSequence = {
    type: "sequence", id, name: null,
    rate: typeof rate === "number" ? { numerator: rate, denominator: 1 } : rate,
    entries: plays.map((play, index: number): IAutoMovieSequenceEntry => {
      if ("type" in play) return play;
      const id: string = play.shot;
      const shot: IAutoMovieShot = {
        type: "shot", id, name: null,
        scene: {
          type: "scene", id: "studio", name: null,
          staging: restingBall(8), environment: null,
        },
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds: 8 },
        },
        subjects: [],
        events: play.events?.map(({ id, seconds, kind, sound }): IAutoMovieShot.IEvent => ({
          id, kind: kind ?? "arrival", subjects: ["ball"],
          at: { type: "second", seconds },
          ...(sound === undefined ? {} : { sound }),
        })),
        placement: {
          type: "fixed",
          frame: {
            position: { x: 0, y: 0, z: 4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        solve: { type: "track" },
        lens: {
          focalLength: 50, sensorWidth: 36, sensorHeight: 24,
          shiftX: 0, shiftY: 0, near: 0.1, far: 100,
        },
        focus: { type: "distance", metres: 4 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 },
        lightSet: null,
      };

      return {
        type: "play", id: "play-" + index, shot,
        playbackRate: play.rate ?? 1,
        trim: { type: "seconds", start: play.start ?? 0, duration: play.duration },
        transition: play.dissolve === undefined && play.fade === undefined ? null : {
          kind: play.fade === undefined ? "crossDissolve" : "fade",
          inOffset: 0, outOffset: (play.dissolve ?? play.fade)!,
        },
      };
    }),
  };
  const result: ReturnType<typeof compiler.film.prepare> = compiler.film.prepare(sequence);
  if (!result.success) throw new Error(JSON.stringify(result.errors), { cause: result.errors });
  return result.value;
}
export namespace compileTestProduction {
  export interface IPlay extends createTestProduction.IPlay {
    readonly events?: readonly IEvent[];
  }

  export interface IEvent {
    readonly id: string;

    /** Of the shot. */
    readonly seconds: number;
    readonly kind?: IAutoMovieShot.IEvent["kind"];
    readonly sound?: IAutoMovieShot.IEvent["sound"];
  }
}

/** A ball that stays at the origin for so many seconds. */
function restingBall(seconds: number): IAutoMovieStaging {
  return {
    type: "staging", id: "trial",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "ball", fixed: true,
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      rig: {
        type: "rig", id: "sphere",
        links: [{ id: "ball", mass: null, solids: [] }],
      },
    }],
    statements: [{ type: "instant", id: "stop", at: { type: "second", second: seconds } }],
  };
}
