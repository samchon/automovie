import type { IAutoMovieMotionHumanInstrumentStroke } from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke as Stroke } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Strike an instrument with the face of an already held stick. */
export namespace AutoMovieMotionHumanPercussion {
  export type IStick = Omit<IAutoMovieMotionHumanInstrumentStroke.IStickStroke, "surface">;

  /** Raise, contact the near edge, rebound and return. */
  export function cymbalStrike({ cymbal, ...stick }: IStick & { cymbal: string }): Play {
    return strike("cymbalStrike", stick, cymbal, "edge");
  }

  /** Raise, contact the batter head, rebound and return. */
  export function sideDrumStrike({ drum, ...stick }: IStick & { drum: string }): Play {
    return strike("sideDrumStrike", stick, drum, "head");
  }

  function strike(name: string, p: IStick, entity: string, site: string): Play {
    const stroke = Stroke.stickStroke({ ...p, surface: { type: "site", entity, site } });
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: Base.entered({ require: { held: [{ prop: p.stick, side: p.hand }] } }),
        parts: [{ type: "input", name: "strike", operation: "reachArm", over: ["base"] }],
        policy: { decisive: "contact1" },
      },
      binding: { timing: stroke.clock, operands: { strike: stroke.operation } },
    };
  }
}

