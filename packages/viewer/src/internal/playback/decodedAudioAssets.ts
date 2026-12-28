import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";

/** Describe decoded buffers as compiler audio assets for cue planning. */
export function decodedAudioAssets(
  decoded: Readonly<Record<string, AutoMovieViewerAudio.IDecoded>>,
): IAutoMovieCompilerFilm.IAsset[] {
  return Object.entries(decoded).map(
    ([asset, source]): IAutoMovieCompilerFilm.IAsset => ({
      asset,
      digest: source.digest,
      duration: source.buffer.duration,
    }),
  );
}
