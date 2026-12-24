import type {
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  IAutoMovieFlameCue,
  IAutoMovieFootfall,
  IAutoMoviePolygonBodyCue,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieShotPerformance,
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IShotTrack } from "./IShotTrack";

type IOmitted = NonNullable<AutoMovieRenderExport.IStage["omitted"]>;

/** A clip holds its first and last values, so it acts throughout the shot. */
const ALWAYS: IShotTrack["shown"] = [[-Infinity, Infinity]];

/**
 * What each kind of track of a shot loses when a delivery leaves it out, and
 * when. A track added to the shot has to be stated here before this compiles.
 * Paths name placements and cues; cue contents and asset ids stay out.
 */
export const SHOT_TRACKS: {
  readonly [Key in keyof Required<IOmitted>]: (
    tracks: IOmitted
  ) => readonly IShotTrack[];
} = {
  cameraIntent({ cameraIntent = [] }: IOmitted): IShotTrack[] {
    // The latest started intent acts, and the first author wins equal starts.
    const intents: IAutoMovieCameraIntent[] = cameraIntent.slice()
      .sort((a: IAutoMovieCameraIntent, b: IAutoMovieCameraIntent): number => a.start - b.start)
      .filter((
        intent: IAutoMovieCameraIntent,
        index: number,
        all: IAutoMovieCameraIntent[]
      ): boolean =>
        intent.start !== all[index - 1]?.start);
    return [{
      feature: "focus",
      path: ["cameraIntent", "focus"],
      shown: intents.flatMap((
        intent: IAutoMovieCameraIntent,
        index: number
      ): [number, number][] =>
        intent.focus !== null || intent.fNumber !== undefined || intent.focusPull !== undefined
          ? [[intent.start, intents[index + 1]?.start ?? Infinity]]
          : []),
    }];
  },
  surfaceGraphics({ surfaceGraphics = [] }: IOmitted): IShotTrack[] {
    return surfaceGraphics.flatMap((
      track: IAutoMovieSurfaceGraphicTrack
    ): IShotTrack[] => {
      const path: string[] = ["placement", track.node, "surface", track.surface];
      function shown(
        drawn: (
          graphic: IAutoMovieSurfaceGraphicTrack["keys"][number]["graphic"]
        ) => boolean,
      ): [number, number][] {
        return track.keys.flatMap((
          { time, graphic },
          index: number
        ): [number, number][] =>
          drawn(graphic) ? [[time, track.keys[index + 1]?.time ?? Infinity]] : []);
      }
      return [{
        feature: "graphics", path: [...path, "graphics"],
        shown: shown(({ background, layers }): boolean => background !== null || layers.length > 0),
      }, {
        feature: "text", path: [...path, "text"],
        shown: shown(({ layers }): boolean =>
          layers.some((layer: IAutoMovieSurfaceGraphicLayer): boolean => layer.kind === "text")),
      }];
    });
  },
  practicalSurfaces({ practicalSurfaces = [] }: IOmitted): IShotTrack[] {
    return practicalSurfaces.map((
      { node, part, keys }: IAutoMoviePracticalSurfaceTrack
    ): IShotTrack => ({
      feature: "material", path: ["placement", node, "part", part, "material"],
      shown: keys.length ? [[keys[0]!.time, Infinity]] : [],
    }));
  },
  flames({ flames = [] }: IOmitted): IShotTrack[] {
    return flames.map(({ id, on }: IAutoMovieFlameCue): IShotTrack => ({
      feature: "flames", path: ["flame", id],
      shown: on ? [[on.start, on.end]] : ALWAYS,
    }));
  },
  polygonBodyCues({ polygonBodyCues = [] }: IOmitted): IShotTrack[] {
    return polygonBodyCues.map((
      { subject, bone, at }: IAutoMoviePolygonBodyCue
    ): IShotTrack => ({
      feature: "animation", path: ["placement", subject, "branch", bone],
      shown: [[at, Infinity]],
    }));
  },
  footfalls({ footfalls = [] }: IOmitted): IShotTrack[] {
    return footfalls.map(({ id, time }: IAutoMovieFootfall): IShotTrack => ({
      feature: "audio", path: ["footfall", id], shown: [[time, time]],
    }));
  },
  performances({ performances = [] }: IOmitted): IShotTrack[] {
    return performances.map((
      { node, motion }: IAutoMovieShotPerformance
    ): IShotTrack => ({
      feature: "animation", path: ["placement", node, "performance"],
      shown: motion === null ? [] : ALWAYS,
    }));
  },
  cameraMotion({ cameraMotion = null }: IOmitted): IShotTrack[] {
    return clips("cameraMotion", cameraMotion ? [cameraMotion] : []);
  },
  objectMotions({ objectMotions = [] }: IOmitted): IShotTrack[] {
    return clips("objectMotion", objectMotions);
  },
  lightMotions({ lightMotions = [] }: IOmitted): IShotTrack[] {
    return clips("lightMotion", lightMotions);
  },
};

function clips(
  scope: string,
  motions: readonly IAutoMovieClip[]
): IShotTrack[] {
  return motions.map(
    ({ tracks }: IAutoMovieClip, index: number): IShotTrack => ({
      feature: "animation",
      path: [scope, String(index)],
      shown: tracks.length ? ALWAYS : [],
    }),
  );
}
