import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { repeated } from "../carriage/repeated";
import type { IHandPhrase } from "../gesture/IHandPhrase";
import { besides } from "../gesture/besides";
import { handPhrase } from "../gesture/handPhrase";
import { supportedPlay } from "../play/supportedPlay";
import { sided } from "../social-act/sided";
import type { IStance } from "./IStance";

/**
 * Stand with the hands at a place of the body.
 *
 * The stance is there from `stroke` to `strokeLeave`, or to the action's end when it
 * stays. A foot that steps out leaves at `loaded`, lands at `stroke` and goes back from
 * `released`.
 */
export function stancePlay(props: stancePlay.IProps): IAutoMovieMotionHumanPlay {
  const { name, stance, hands, before = [], after = [], arms, more = [] } = props;
  const { approach, hold, retract, feet, body, swings = [], manner } = stance;
  const step: IStance.IStep | undefined = feet?.step;
  const stays: boolean = retract === undefined;
  const leave: string = stays ? "end" : "strokeLeave";
  const { clock, operations } = handPhrase({
    beats: [
      ...(step === undefined ? [] : [{ name: "loaded", hands: [], approach: step.load }]),
      ...before,
      { name: "stroke", hands, approach, hold },
      ...(stays ? [] : [
        ...(step === undefined ? [] : [{ name: "released", hands: [], approach: step.load }]),
        ...after,
      ]),
    ],
    ...(retract === undefined ? { stays: true } : { retract }),
    ...(arms === undefined ? {} : { arms }),
  });
  return supportedPlay({
    name,
    ...(manner === undefined ? {} : { manner }),
    phases: clock.phases,
    base: feet === undefined ? AutoMovieMotionHumanBase.entered() : standing(feet, stays),
    work: [
      ...operations,
      ...more,
      ...besides({ ...body, reached: "stroke", leave }),
      ...repeated(swings, "stroke", leave),
    ],
    decisive: "stroke",
  });
}

/** Companion types of {@link stancePlay}. */
export namespace stancePlay {
  export interface IProps {
    /** The name of the play. */
    readonly name: string;

    /** The times, the feet and the rest of the body. */
    readonly stance: IStance;

    /** Where the hands are kept. */
    readonly hands: readonly IHandPhrase.IHand[];

    /** Beats of the hands on the way in; none when absent. */
    readonly before?: readonly IHandPhrase.IBeat[];

    /** Beats of the hands on the way back, left out when the stance stays; none when absent. */
    readonly after?: readonly IHandPhrase.IBeat[];

    /** How the arms lie. */
    readonly arms?: IHandPhrase["arms"];

    /** Operations on the same instants; none when absent. */
    readonly more?: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}

/** The feet under a stance, one of them set out if asked, the hips over one of them if asked. */
function standing({ step, weight }: IStance.IFeet, stays: boolean): IAutoMovieMotionHumanOperand<string> {
  const kept = (time: string): IAutoMovieMotionHumanBase.IWeight<string> =>
    ({ time, side: weight?.side ?? "left", share: weight?.share ?? 0 });
  const over = (time: string, side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IWeight<string> =>
    ({ time, side: AutoMovieMotionHumanSide.other(side), share: 1 });
  return AutoMovieMotionHumanBase.footwork<string>({
    start: "start",
    end: "end",
    steps: step === undefined ? [] : [
      { side: step.side, leave: "loaded", time: "stroke", point: "sole", kept: true, target: beside(step.side, step.out, step.ahead) },
      ...(stays ? [] : [{
        side: step.side, leave: "released", time: "end", point: "sole", kept: true, target: beside(step.side, 0),
      } as const]),
    ],
    ...(step === undefined ? {} : { lift: step.lift }),
    weight: [
      { time: "start", side: weight?.side ?? "left", share: 0 },
      ...(step === undefined ? [] : [over("loaded", step.side)]),
      kept("stroke"),
      ...(stays ? [kept("end")] : [
        kept("strokeLeave"),
        ...(step === undefined ? [] : [over("released", step.side)]),
        { time: "end", side: weight?.side ?? "left", share: 0 },
      ]),
    ],
  });
}

/** A place beside the sole as entered, outward on its own side and ahead. */
function beside(side: AutoMovieHumanSide, out: number, ahead: number = 0): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: sided("sole", side) },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    z: { shares: { shoulderHalfWidth: ahead } },
  };
}
