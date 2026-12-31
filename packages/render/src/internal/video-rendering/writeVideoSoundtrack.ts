import type {
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { mixFilmSound } from "../dialogue-audio/mixFilmSound";
import { videoBackendFailure } from "./videoBackendFailure";

/**
 * Mix a film's soundtrack, write its WAVE bytes through the host callback, and
 * return only the metadata and adopted lines required after drawing so the
 * encoded WAVE buffer is released before the first frame draws.
 */
export async function writeVideoSoundtrack(props: {
  readonly mix: IAutoMovieMixFilmSound.IProps;
  readonly soundtrack: string;
  readonly write: (path: string, bytes: Uint8Array) => Promise<void>;
  readonly warnings: readonly IAutoMovieVideoEncodingError[];
}): Promise<
  IAutoMovieResult<
    {
      readonly metadata: Omit<IAutoMovieMixFilmSound.IResult, "wav">;
      readonly warnings: readonly IAutoMovieVideoEncodingError[];
      readonly lacking: readonly IAutoMovieVideoEncodingError[];
    },
    IAutoMovieVideoEncodingError,
    null
  >
> {
  const warnings: IAutoMovieVideoEncodingError[] = [...props.warnings];
  const lacking: IAutoMovieVideoEncodingError[] = [];
  function audioFinding(
    finding: IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
  ): IAutoMovieVideoEncodingError {
    return finding.domain === "video-encoding"
      ? finding
      : { ...finding, domain: "video-encoding", kind: "audio", source: finding };
  }
  let soundPath: string = "$input.session.subject.sound";
  try {
    const mixing: Awaited<ReturnType<typeof mixFilmSound>> =
      await mixFilmSound(props.mix);
    warnings.push(...(mixing.warnings ?? []).map(audioFinding));
    if (!mixing.success) lacking.push(...mixing.errors.map(audioFinding));
    const { wav, ...metadata }: IAutoMovieMixFilmSound.IResult = mixing.value;
    soundPath = "$input.write";
    await props.write(props.soundtrack, wav);
    return {
      success: true,
      value: { metadata, warnings, lacking },
    };
  } catch (cause: unknown) {
    return {
      success: false,
      value: null,
      errors: [videoBackendFailure("audio", soundPath, cause)],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
}
