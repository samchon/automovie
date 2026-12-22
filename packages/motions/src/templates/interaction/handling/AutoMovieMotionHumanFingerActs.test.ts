import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanFingerActs as Fingers } from "./AutoMovieMotionHumanFingerActs";

const location = {
  file: "packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.test.ts",
  line: 13, column: 16,
};

test("finger acts text refuses taps on an unstaged touchscreen", () => {
  const play = Fingers.text({
    taps: [
      {
        side: "left", key: { type: "site", entity: "phone", site: "keyA" },
        hover: { type: "site", entity: "phone", site: "aboveA" },
        approach: 0.1, dwell: 0.05, lift: 0.05,
      },
      {
        side: "right", key: { type: "site", entity: "phone", site: "keyB" },
        hover: { type: "site", entity: "phone", site: "aboveB" },
        approach: 0.1, dwell: 0.05, lift: 0.05,
      },
    ],
    settle: 0.2,
  });
  const [left, right] = play.binding?.groups?.work ?? [];
  assert.ok(left?.type === "handSequence" && right?.type === "handSequence");
  assert.deepEqual(left.props.keys.map((key) => key.time), ["tap1", "tap1Released", "tap1Lifted"]);
  assert.deepEqual(right.props.keys.map((key) => key.time), ["tap2", "tap2Released", "tap2Lifted"]);
  assert.equal(play.law.policy?.decisive, "tap2");
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "unstaged", location,
    performers: [humanPerformer(location, "typist", [play])],
  });
  assert.ok(!result.success);
  assert.ok(result.errors.some((finding) =>
    finding.path.length > 0 && JSON.stringify(finding).includes("phone"),
  ), JSON.stringify(result.errors));
});

test("a precision placement distinguishes landing from the release of custody", () => {
  const piece = {
    piece: "one", side: "right", bearing: "base", target: { type: "site", entity: "table", site: "mark" },
    approach: 0.6, hold: 0.2, recover: 0.5, setback: 0.05, retreat: 0.05,
  } as const;
  for (const [play, landed, released] of [
    [Fingers.dealCard(piece), "cardLanded", "cardDealt"],
    [Fingers.countMoney(piece), "pieceLanded", "pieceCounted"],
  ] as const) {
    const place = play.binding?.groups?.work?.[0];
    assert.ok(place?.type === "custodyPlace");
    assert.equal(place.props.time, landed);
    assert.equal(place.props.holdEnd, released);
    assert.equal(place.props.via, "base");
    assert.equal(place.props.setback, 0.05);
    assert.equal(place.props.retreat, 0.05);
    assert.deepEqual(place.props.target, { type: "rest", on: piece.target });
    assert.equal(play.law.policy?.decisive, released);
  }
});

test("a page turns on its hinge while a pen twists within custody", () => {
  const page = Fingers.turnPage({
    book: "book", side: "right", angle: 150, approach: 0.6, turn: 0.8, recover: 0.5,
  }).binding?.groups?.work?.[0];
  assert.ok(page?.type === "gripDrive");
  assert.deepEqual(page.props.target, { type: "site", entity: "book", site: "page-edge" });
  assert.deepEqual(page.props.mechanism, { type: "swing", angle: 150, toward: "hinge" });
  assert.equal(page.props.release, "pageTurned");
  const move = { type: "twist", axis: "grip", angle: 90 } as const;
  const pen = Fingers.regrasp({ prop: "pen", side: "right", duration: 0.6, move });
  const part = pen.binding?.groups?.work?.[0];
  assert.ok(part?.type === "custodyRegrip");
  assert.equal(part.props.move, move);
  assert.deepEqual(pen.binding?.timing?.names, { end: "regrasped" });
});
