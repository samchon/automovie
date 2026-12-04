import type {
  AutoMovieHumanSide,
  IAutoMovieCompositionIntent,
  IAutoMovieMotionHumanRitual,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";
import { genuflect } from "./genuflect";
import { kneelingPrayer } from "./kneelingPrayer";
import { signOfCross } from "./signOfCross";

test("records each rite's shoulder order and signing hand", () => {
  const chain = AutoMovieMotionHumanChain.subject("pilgrim");
  const latin = signOfCross(chain, {});
  const byzantine = signOfCross(chain, { rite: "byzantine", hand: "left" });
  assert.deepEqual(latin.node, {
    type: "sequence",
    parts: [
      touch("forehead", "right"),
      touch("sternum", "right"),
      touch("shoulderLeft", "right"),
      touch("shoulderRight", "right"),
    ],
  });
  assert.deepEqual(byzantine.node, {
    type: "sequence",
    parts: [
      touch("forehead", "left"),
      touch("sternum", "left"),
      touch("shoulderRight", "left"),
      touch("shoulderLeft", "left"),
    ],
  });
  assert.deepEqual(chain.node, { type: "sequence", parts: [] });
});

test("ends a genuflection on the right-knee act after any requested sign", () => {
  const chain = AutoMovieMotionHumanChain.subject("pilgrim");
  const kneel: IAutoMovieCompositionIntent = {
    type: "intent",
    intent: {
      subject: "pilgrim",
      capability: "kneel",
      parameters: {
        playing: {
          name: "kneel",
          template: AutoMovieMotionHumanEveryday.kneel,
          params: { kind: "one", knee: "right", hold: 0.4, rise: true },
        },
      },
    },
  };
  assert.deepEqual(genuflect(chain, {}).node, { type: "sequence", parts: [kneel] });
  assert.deepEqual(genuflect(chain, { cross: true }).node, {
    type: "sequence",
    parts: [
      touch("forehead", "right"),
      touch("sternum", "right"),
      touch("shoulderLeft", "right"),
      touch("shoulderRight", "right"),
      kneel,
    ],
  });
});

test("aligns the prayer gesture's stroke end to the kneel's settled cue", () => {
  const chain = AutoMovieMotionHumanChain.subject("pilgrim");
  assert.deepEqual(kneelingPrayer(chain, { hold: 2 }, "prayer").node, {
    type: "sequence",
    parts: [
      {
        type: "parallel",
        parts: [
          {
            type: "intent",
            intent: {
              subject: "pilgrim",
              capability: "kneel",
              anchor: "prayer",
              parameters: {
                playing: {
                  name: "kneel",
                  template: AutoMovieMotionHumanEveryday.kneel,
                  params: { kind: "both", hold: 2, rise: true },
                  anchor: "prayer",
                },
              },
            },
          },
          {
            type: "sequence",
            parts: [
              {
                type: "at",
                anchor: "prayer",
                event: "settled",
                align: "strokeEnd",
                offset: 0,
                part: {
                  type: "intent",
                  intent: {
                    subject: "pilgrim",
                    capability: "gesture",
                    parameters: {
                      over: true,
                      playing: {
                        name: "gesture",
                        template: AutoMovieMotionHumanEveryday.gesture,
                        params: { kind: "palmsTogether", hold: 2 },
                      },
                    },
                  },
                },
              },
            ],
          },
        ],
      },
    ],
  });
});

function touch(
  region: IAutoMovieMotionHumanRitual.ICrossRegion,
  hand: AutoMovieHumanSide,
): IAutoMovieCompositionIntent {
  return {
    type: "intent",
    intent: {
      subject: "pilgrim",
      capability: "touch",
      parameters: {
        playing: {
          name: "touch",
          template: AutoMovieMotionHumanTouch.touch,
          params: {
            target: { kind: "self", region },
            hand,
            kind: "hold",
            effector: "fingertips",
            hold: 0.15,
            site: { rule: "reach", within: 0.06 },
          },
        },
      },
    },
  };
}
