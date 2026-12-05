import {
  AutoMovieEngineLipSync,
  AutoMovieEngineSound,
} from "@automovie/engine";
import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { visemeChannelWeights } from "../skeletal-pose/visemeChannelWeights";

/**
 * Measure one lip-sync result per dialogue line from drawn mouth readings.
 *
 * Mark lines without a single speaker, a phoneme track or drawn visemes as
 * unmeasured. Compare viseme jaw weights and dialogue levels, with missing
 * readings treated as zero. Widen the speech window by `ceil(0.25 * fps)`
 * frames on each side and clip it to the film bounds.
 */
export function measureDialogueLipSync(
  props: IMeasureDialogueLipSyncProps,
): IAutoMovieDialogueLipSync[] {
  const fps: number = props.track.fps;
  const reach: number = Math.ceil(AutoMovieEngineLipSync.windowSeconds * fps);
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
      const levels: Float64Array = AutoMovieEngineSound.dialogueFrameLevels(
        props.plan,
        entry.line,
        entry.samples,
      );
      const mouth: number[] = [];
      const level: number[] = [];
      for (let frame: number = first; frame < last; ++frame) {
        const weights: IAutoMovieDrawnMouth["visemes"] = read(
          frame,
          planned.actor,
        )?.visemes;
        mouth.push(
          weights === undefined
            ? 0
            : (visemeChannelWeights(weights).get("jawOpen") ?? 0),
        );
        level.push(levels[frame - entry.line.startFrame] ?? 0);
      }
      return {
        line: entry.line.id,
        actor: planned.actor,
        status: "measured",
        ...AutoMovieEngineSound.measureLipSyncLag({ mouth, level, fps }),
      };
    },
  );
}

/**
 * The entry of a line bound to an actor but not measured.
 */
function unmeasured(
  entry: IAutoMovieMixFilmSound.ILine,
  planned: IAutoMovieDialogueMouthTrack.ILine,
  reason: "envelope-jaw" | "mouth-not-drawn",
): IAutoMovieDialogueLipSync {
  return {
    line: entry.line.id,
    actor: planned.actor,
    status: "unmeasured",
    reason,
  };
}

interface IMeasureDialogueLipSyncProps {
  /**
   * The adopted lines with their receipts and 48 kHz samples.
   */
  lines: readonly IAutoMovieMixFilmSound.ILine[];

  /**
   * The mouth track the subject was handed.
   */
  track: IAutoMovieDialogueMouthTrack;

  /**
   * The film clock at 48 kHz and its frame count.
   */
  plan: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate" | "totalFrames"
  >;

  /**
   * The mouths the subject read at each output frame, by frame index; absent
   * where it read none.
   */
  drawn: readonly (readonly IAutoMovieDrawnMouth[] | undefined)[];
}
