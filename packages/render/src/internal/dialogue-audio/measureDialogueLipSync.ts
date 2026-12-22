import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieCompilerMotion,
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import { statelessMotion } from "../compiler-services/statelessMotion";
import type { IMeasureDialogueLipSyncProps } from "./IMeasureDialogueLipSyncProps";
import { unmeasured } from "./unmeasured";

/**
 * Measure one lip-sync result per dialogue line from drawn mouth readings.
 *
 * Mark lines without a single speaker, a phoneme track or drawn visemes as
 * unmeasured. Compare viseme jaw weights, scaled by the drawn voice effort, and
 * dialogue levels, with missing readings treated as zero. Widen the speech window by `ceil(0.25 * fps)`
 * frames on each side and clip it to the film bounds.
 *
 * @param props The adopted lines, handed mouth track, film plan and drawn
 *   frame mouths.
 * @returns One measurement entry per line in list order.
 */
export function measureDialogueLipSync(
  props: IMeasureDialogueLipSyncProps,
): IAutoMovieDialogueLipSync[] {
  const fps: number = props.track.fps;
  const reach: number = AutoMovieFilmSound.lipSyncWindowFrames(fps);
  function read(
    frame: number,
    actor: string,
  ): IAutoMovieDrawnMouth | undefined {
    return props.drawn[frame]?.find(
      (mouth: IAutoMovieDrawnMouth): boolean => mouth.actor === actor,
    );
  }
  return props.lines.map(
    (entry: IAutoMovieMixFilmSound.ILine): IAutoMovieDialogueLipSync => {
      const planned: IAutoMovieDialogueMouthTrack.ILine | undefined =
        props.track.lines.find(
          (line: IAutoMovieDialogueMouthTrack.ILine): boolean =>
            line.line === entry.line.id,
        );
      if (planned === undefined)
        return {
          line: entry.line.id,
          actor: null,
          status: "unmeasured",
          reason: "speaker-not-bound",
        };
      if (planned.ranges === null)
        return unmeasured(entry, planned, "envelope-jaw");

      // How the subject moved the actor's figure during the line.
      let visemes: boolean = false;
      let jaw: boolean = false;
      for (
        let frame: number = planned.startFrame;
        frame < planned.endFrame;
        ++frame
      ) {
        const mouth: IAutoMovieDrawnMouth | undefined = read(
          frame,
          planned.actor,
        );
        visemes ||= mouth?.visemes !== undefined;
        if (visemes) break;
        jaw ||= mouth?.jaw !== undefined;
      }
      if (!visemes)
        return unmeasured(
          entry,
          planned,
          jaw ? "envelope-jaw" : "mouth-not-drawn",
        );

      const first: number = Math.max(0, planned.startFrame - reach);
      const last: number = Math.min(
        props.plan.totalFrames,
        planned.endFrame + reach,
      );
      const levels: Float64Array = AutoMovieFilmSound.dialogueFrameLevels(
        props.plan,
        entry.line,
        entry.samples,
      );
      const mouth: number[] = [];
      const level: number[] = [];
      for (let frame: number = first; frame < last; ++frame) {
        const drawn: IAutoMovieDrawnMouth | undefined = read(
          frame,
          planned.actor,
        );
        const weights: IAutoMovieDrawnMouth["visemes"] = drawn?.visemes;
        if (weights === undefined) mouth.push(0);
        else {
          const result: ReturnType<IAutoMovieCompilerMotion["author"]["visemes"]> =
            statelessMotion().author.visemes(weights);
          if (!result.success)
            throw new Error("Cannot read drawn visemes", { cause: result.errors });
          mouth.push((result.value.get("jawOpen") ?? 0) * (drawn?.voiceEffort ?? 1));
        }
        level.push(levels[frame - entry.line.startFrame] ?? 0);
      }
      return {
        line: entry.line.id,
        actor: planned.actor,
        status: "measured",
        ...AutoMovieFilmSound.measureLipSyncLag({ mouth, level, fps }),
      };
    },
  );
}
