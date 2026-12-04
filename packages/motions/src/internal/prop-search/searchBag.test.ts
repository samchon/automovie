import type { AutoMovieHumanSide, IAutoMovieCompositionIntent } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanTouch } from "../../touch/AutoMovieMotionHumanTouch";
import { searchBag } from "./searchBag";

test("keeps a completed search with no find to the bag-floor contact", () => {
  const chain = AutoMovieMotionHumanChain.subject("reader");
  assert.deepEqual(searchBag(chain, { type: "no-find", bag: "bag" }).node, {
    type: "sequence",
    parts: [rummage("right")],
  });
});

test("uses the searching hand to lift the found item through the bag opening", () => {
  const chain = AutoMovieMotionHumanChain.subject("reader");
  const searched = searchBag(chain, {
    bag: "bag",
    item: "key",
    handle: "ring",
    depth: 0.19,
    hand: "left",
  });
  assert.deepEqual(searched.node, {
    type: "sequence",
    parts: [
      rummage("left"),
      {
        type: "intent",
        intent: {
          subject: "reader",
          capability: "pickUp",
          parameters: {
            playing: {
              name: "pickUp",
              template: AutoMovieMotionHumanHandling.pickUp,
              params: { prop: "key", handle: "ring", hand: "left", lift: 0.19 },
            },
          },
        },
      },
    ],
  });
});

function rummage(hand: AutoMovieHumanSide): IAutoMovieCompositionIntent {
  return {
    type: "intent",
    intent: {
      subject: "reader",
      capability: "touch",
      parameters: {
        playing: {
          name: "touch",
          template: AutoMovieMotionHumanTouch.touch,
          params: {
            target: { kind: "prop", subject: "bag", point: "inside" },
            hand,
            kind: "rub",
            effector: "fingertips",
            count: 3,
          },
        },
      },
    },
  };
}
