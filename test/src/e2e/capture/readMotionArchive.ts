import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieMotionPlaybackCompiler } from "@automovie/motions";

/** Read the Vite module in Chromium, including backwards and absent samples. */
export async function readMotionArchive(
  url: string,
): Promise<readonly (boolean | number)[]> {
  const entry: { default: AutoMovieMotionPlaybackCompiler.IBakedTracks } =
    await import(url);
  const baked: AutoMovieMotionPlaybackCompiler.IBakedTracks = entry.default;
  const playback: AutoMovieMotionPlaybackCompiler.ITracksPlayback =
    AutoMovieMotionPlaybackCompiler.hydrate(baked);
  let missing: boolean = false;
  try {
    playback.time(0.125);
  } catch (error) {
    missing = error instanceof RangeError;
  }
  return [
    baked.samples.length,
    playback.verdicts.coverage.some((
      row: IAutoMovieInspectionDiagnostics.ICoverage,
    ): boolean =>
      row.check === "human-balance" && row.key === "actor"),
    playback.time(0).poses.actor!.joints.length > 0,
    missing,
    ...[0.25, 0, 0.25].map((t: number): number => playback.time(t).props.ball!.position.x),
  ];
}
