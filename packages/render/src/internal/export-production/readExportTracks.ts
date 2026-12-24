import type { IAutoMovieExportError } from "@automovie/interface";

import type { IExportTrack } from "./IExportTrack";

/** Read every track as the model stands now, or the first one that cannot be told. */
export function readExportTracks(
  tracks: readonly IExportTrack[],
): number[][] | IAutoMovieExportError {
  const rows: number[][] = [];
  for (const { read } of tracks) {
    const row: number[] | IAutoMovieExportError = read();
    if ("domain" in row) return row;
    rows.push(row);
  }
  return rows;
}
