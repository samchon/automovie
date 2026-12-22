import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanMovingSupport as Deck } from "./AutoMovieMotionHumanMovingSupport";

const location = {
  file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts",
  line: 13, column: 10,
};

function missingDeck(action: ReturnType<typeof Deck.ride>): void {
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "no-deck", location,
    performers: [humanPerformer(location, "passenger", [action])],
  });
  assert.ok(!result.success);
  assert.ok(result.errors.some((finding) =>
    finding.path.length > 0 && JSON.stringify(finding).includes("deck"),
  ), JSON.stringify(result.errors));
}

test("a rigid ride identifies its missing carrier", () => {
  const ride = Deck.ride({ carrier: "deck", duration: 1.5, sway: 0 });
  const stance = ride.binding?.operands?.deck;
  assert.ok(stance?.type === "stand");
  assert.equal(stance.props.on, "deck");
  assert.equal(stance.props.sway, 0);
  missingDeck(ride);
  const initial = Deck.ride({ carrier: "deck", deck: "floor", duration: 1.5, sway: 0 });
  const part = initial.binding?.operands?.deck;
  assert.ok(part?.type === "stand");
  assert.equal(part.props.deck, "floor");
  missingDeck(initial);
});

test("boarding retains both live foot targets and refuses the missing deck", () => {
  const transfer = Deck.supportTransfer({
    approach: 0.2, transfer: 0.2, settle: 0.3, lead: "left",
    onto: {
      left: { type: "site", entity: "deck", site: "leftFoot" },
      right: { type: "site", entity: "deck", site: "rightFoot" },
    },
  });
  const board = transfer.binding?.operands?.cross;
  assert.ok(board?.type === "board");
  assert.equal(board.props.time, "lead");
  assert.equal(board.props.end, "boarded");
  // A ride may cut in while the body still settles, so the cut decays its motion.
  const cut = transfer.binding?.interrupts?.rideMovingSupport?.[0];
  assert.equal(cut?.window.start, "boarded");
  assert.equal(cut?.kind, "inertialize");
  assert.equal(cut?.blend, 0.3);
  missingDeck(transfer);
});
