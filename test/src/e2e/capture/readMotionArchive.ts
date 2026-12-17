import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieMotionTracks } from "@automovie/motions";

/** Read the Vite module in Chromium, including backwards and absent samples. */
export async function readMotionArchive(
  url: string,
): Promise<readonly (boolean | number)[]> {
  const entry: { default: AutoMovieMotionTracks.IBaked } = await import(url);
  const baked: AutoMovieMotionTracks.IBaked = entry.default;
  const playback: AutoMovieMotionTracks.IPlayback = AutoMovieMotionTracks.hydrate(
    baked,
  );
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
