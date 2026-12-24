import type {
  IAutoMovieFlameCue,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IShotTrack } from "./IShotTrack";

type IOmitted = NonNullable<AutoMovieRenderExport.IStage["omitted"]>;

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
      feature: "medium", path: ["flame", id],
      shown: on ? [[on.start, on.end]] : [[-Infinity, Infinity]],
    }));
  },
  adjustments({ adjustments = [] }: IOmitted): IShotTrack[] {
    return adjustments.flatMap(({ channel }: IAutoMovieTrack): IShotTrack[] => {
      if (channel.kind !== "pointer") return [];
      const path: string[] = channel.pointer.split("/").slice(1);
      return [{
        feature: path[0] === "exposure" ? "exposure" : "camera", path,
        shown: [[-Infinity, Infinity]],
      }];
    });
  },
};
