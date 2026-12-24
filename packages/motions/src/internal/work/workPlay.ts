import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { contactPlay } from "../play/contactPlay";
import { supportedPlay } from "../play/supportedPlay";
import type { IWorkBeat } from "./IWorkBeat";

/**
 * Play the beats of a work one after another.
 *
 * A beat names each phase by the instant it opens at. The first one opens at `start`,
 * a name the clock keeps for itself, so that phase is called `opening`.
 */
export function workPlay(props: workPlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, beats, decisive = "end", base, manner } = props;
  const shared: IAutoMovieMotionHumanTemplateParams = manner === undefined
    ? {}
    : { manner };
  const phases = beats.flatMap((beat) => beat.phases)
    .map((phase) => phase.name === "start" ? { ...phase, name: "opening", event: false } : phase);
  const work = beats.flatMap((beat) => beat.operations);
  return base === undefined
    ? contactPlay.sequence(
        name,
        contactPlay.clock(shared, phases),
        work,
        decisive,
      )
    : supportedPlay({ name, phases, base, work, decisive, ...shared });
}

/** Companion types of {@link workPlay}. */
export namespace workPlay {
  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    readonly name: string;

    /** The beats in order. One without phases does its work on the instants of the others. */
    readonly beats: readonly IWorkBeat[];

    /** The instant the work is about; its end when absent. */
    readonly decisive?: string;

    /** What carries the body meanwhile, or the entered posture with what it requires; the entered posture when absent. */
    readonly base?: IAutoMovieMotionHumanOperand<string> | IAutoMovieMotionHumanPartEntered;
  }
}
