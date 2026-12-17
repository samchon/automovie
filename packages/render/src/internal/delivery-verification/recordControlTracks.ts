import type {
  IAutoMovieControlRecordCamera,
  IAutoMovieControlRecordTrack,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieTrackSeed,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";

/**
 * Assemble each seed's track from the points every frame placed, where
 * `placed[frame][seed]` is one answer.
 *
 * A frame of another cut entry ends the track, even when the same object stands
 * in both shots.
 */
export function recordControlTracks(
  seeds: readonly IAutoMovieTrackSeed[],
  surfaces: readonly IAutoMovieDrawnSurfacePoint[],
  cameras: readonly IAutoMovieControlRecordCamera[],
  placed: readonly (readonly IAutoMovieTrackedPoint[])[],
): IAutoMovieControlRecordTrack[] {
  return seeds.map(
    (seed: IAutoMovieTrackSeed, slot: number): IAutoMovieControlRecordTrack => {
      const { entry }: IAutoMovieControlRecordCamera.ISource =
        cameras[seed.frame]!.guide;
      return {
        id: seed.id,
        frame: seed.frame,
        u: seed.u,
        v: seed.v,
        entry,
        surface: surfaces[slot]!,
        samples: placed.map(
          (
            points: readonly IAutoMovieTrackedPoint[],
            frame: number,
          ): IAutoMovieTrackedPoint =>
            cameras[frame]!.guide.entry === entry
              ? points[slot]!
              : { state: "ended" },
        ),
      };
    },
  );
}
