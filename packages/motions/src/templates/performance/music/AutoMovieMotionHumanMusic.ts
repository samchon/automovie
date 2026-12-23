import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke as Stroke } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** A conductor's beat figure and a string player's bow stroke. */
export namespace AutoMovieMotionHumanMusic {
  /**
   * Beat bars of any meter. A bar has as many beats as the figure has points,
   * and the hand that holds the baton beats them.
   */
  export function conduct(p: Stroke.IBeatFigure): IAutoMovieMotionHumanPlay {
    const figure = Stroke.beatFigure(p);
    return {
      name: "conduct",
      law: {
        type: "human", timing: { type: "input" }, base: Base.entered(),
        parts: [{ type: "input", name: "figure", operation: "sided", over: ["base"] }],
        policy: { decisive: "strokeStart" },
      },
      binding: {
        timing: {
          ...figure.clock,
          names: { "beat.1": "strokeStart", [`beat.${p.bars * p.ictuses.length}`]: "strokeEnd" },
        },
        operands: { figure: figure.operation },
      },
    };
  }

  /** One stroke. Its travel is stated for a down-bow, from the frog side to the tip side. */
  export interface IBow extends Omit<IAutoMovieMotionHumanInstrumentStroke.IBowHair, "string"> {
    /** The hand that holds the bow. */
    hand: AutoMovieHumanSide;

    violin: string;

    /** The instrument's own site of the string to sound. */
    string: string;

    direction: "down" | "up";
    /** Seconds to reach the waiting position, lower, sound and lift clear. */
    approach: number;
    lower: number;
    duration: number;
    recover: number;
  }

  /** Draw the hair across the selected string, reversing the travel on an up-bow. */
  export function bowViolin(p: IBow): IAutoMovieMotionHumanPlay {
    return {
      name: "bowViolin",
      law: {
        type: "human", timing: { type: "input" },
        base: Base.entered({ require: { held: [{ prop: p.bow, side: p.hand }] } }),
        parts: [{ type: "input", name: "bow", operation: "drawAcross", over: ["base"] }],
        policy: { decisive: "contact" },
      },
      binding: {
        timing: { phases: [
          { name: "approach", length: p.approach, fixed: true },
          { name: "ready", length: p.lower, fixed: true },
          { name: "contact", length: p.duration, fixed: true },
          { name: "lift", length: p.recover, fixed: true },
        ] },
        operands: { bow: Stroke.bowHair({
          hand: p.hand, bow: p.bow,
          string: { type: "site", entity: p.violin, site: p.string },
          tilt: p.tilt, sounding: p.sounding, clearance: p.clearance,
          travel: p.direction === "down" ? p.travel : [p.travel[1], p.travel[0]],
        }) },
      },
    };
  }
}
