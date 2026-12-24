import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke as Stroke } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Strike an instrument with the face of an already held stick. */
export namespace AutoMovieMotionHumanPercussion {
  export type IStick = Omit<Parameters<typeof Stroke.stickStroke>[0], "surface">;

  /** Raise, contact the near edge, rebound and return. */
  export function cymbalStrike(
    { cymbal, ...stick }: IStick & { cymbal: string },
  ): IAutoMovieMotionHumanPlay {
    return strike("cymbalStrike", stick, cymbal, "edge");
  }

  /** Raise, contact the batter head, rebound and return. */
  export function sideDrumStrike(
    { drum, ...stick }: IStick & { drum: string },
  ): IAutoMovieMotionHumanPlay {
    return strike("sideDrumStrike", stick, drum, "head");
  }

  function strike(
    name: string,
    p: IStick,
    entity: string,
    site: string,
  ): IAutoMovieMotionHumanPlay {
    const stroke = Stroke.stickStroke({
      ...p,
      surface: { type: "site", entity, site },
    });
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.entered({
          require: { held: [{ prop: p.stick, side: p.hand }] },
        }),
        parts: [
          {
            type: "input",
            name: "strike",
            operation: "reachArm",
            over: ["base"],
          },
        ],
        policy: { decisive: "contact1" },
      },
      binding: { timing: stroke.clock, operands: { strike: stroke.operation } },
    };
  }
}
