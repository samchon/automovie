import type { IAutoMovieMotionHumanInstrumentStroke } from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke as Stroke } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

type Point = IAutoMovieMotionHumanInstrumentStroke.IIctus;

/** A conductor's beat figure or a violinist's scored bow stroke. */
export namespace AutoMovieMotionHumanMusic {
  /** One point per beat, in the baton hand's frontal frame. */
  export type IConduct = Omit<Stroke.IBeatFigure, "ictuses"> & {
    down: Point;
    up: Point;
  } & (
    | { meter: "2/4" }
    | { meter: "3/4"; out: Point }
    | { meter: "4/4"; inward: Point; out: Point }
  );

  /**
   * Order the authored ictuses by meter. The held baton decides the hand.
   * @see Max Rudolf, The Grammar of Conducting, third edition, 1995.
   */
  export function conduct(p: IConduct): Play {
    const ictuses: Stroke.IBeatFigure["ictuses"] = p.meter === "2/4" ? [p.down, p.up]
        : p.meter === "3/4" ? [p.down, p.out, p.up]
        : [p.down, p.inward, p.out, p.up];
    const figure = Stroke.beatFigure({ ...p, ictuses });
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
          names: { "beat.1": "strokeStart", [`beat.${p.bars * ictuses.length}`]: "strokeEnd" },
        },
        operands: { figure: figure.operation },
      },
    };
  }

  /** Travel is ordered from the frog side to the tip side for a down-bow. */
  export interface IBow extends Omit<IAutoMovieMotionHumanInstrumentStroke.IBowHair, "string"> {
    violin: string;
    string: "string1" | "string4";
    direction: "down" | "up";
    /** Seconds to reach the waiting position, lower, sound and lift clear. */
    approach: number;
    lower: number;
    duration: number;
    recover: number;
  }

  /** Draw the hair across the selected outer string, reversing the stroke on an up-bow. */
  export function bowViolin(p: IBow): Play {
    return {
      name: "bowViolin",
      law: {
        type: "human", timing: { type: "input" },
        base: Base.entered({ require: { held: [{ prop: p.bow, side: "right" }] } }),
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
          hand: "right", bow: p.bow,
          string: { type: "site", entity: p.violin, site: p.string },
          tilt: p.tilt, sounding: p.sounding, clearance: p.clearance,
          travel: p.direction === "down" ? p.travel : [p.travel[1], p.travel[0]],
        }) },
      },
    };
  }
}

