import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";

/** Retain all per-cue findings alongside the playable starts in source order. */
export function planAudioPlayback(
  request: AutoMovieViewerAudio.IPlanPlaybackRequest,
  sharedCompiler?: AutoMovieCompiler,
): ReturnType<typeof AutoMovieViewerAudio.planPlayback> {
  const compiler: AutoMovieCompiler =
    sharedCompiler ?? new AutoMovieCompiler();
  try {
    const plan: ReturnType<IAutoMovieCompilerFilm["audioStarts"]> =
      compiler.film.audioStarts(request.clock, request.cues, request.assets);
    if (!plan.success) return plan;
    const starts: AutoMovieViewerAudio.IStart[] = [];
    const errors: AutoMovieViewerAudio.IFinding[] = [];
    const warnings: AutoMovieViewerAudio.IFinding[] = [
      ...(plan.warnings ?? []),
    ];
    for (const cue of plan.value) {
      if (cue.warnings) warnings.push(...cue.warnings);
      if (!cue.success) errors.push(...cue.errors);
      else if (cue.value !== null) starts.push(cue.value);
    }
    return errors.length === 0
      ? { success: true, value: starts, warnings }
      : {
          success: false,
          value: starts.length === 0 ? null : starts,
          errors,
          warnings,
        };
  } finally {
    if (sharedCompiler === undefined) compiler.close();
  }
}
