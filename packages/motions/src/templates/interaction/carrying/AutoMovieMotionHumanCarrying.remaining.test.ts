import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanCarrying as Carry } from "./AutoMovieMotionHumanCarrying";

const entry = {
  performer: "porter", prop: "missing", leftSite: "left", rightSite: "right", seconds: 1, hold: 0.2,
};
const location = { file: "AutoMovieMotionHumanCarrying.remaining.test.ts", line: 16, column: 19 };

for (const play of [
  Carry.slideOnSurface({ ...entry, to: { x: 0.2, z: 0.7 } }),
  Carry.turn({ ...entry, facing: 90, seconds: 0.8 }),
]) {
  test(play.name + " refuses an unstaged held prop", () => {
    const performer = humanPerformer(location, entry.performer, [play]);
    const result = motionSession().motion.author.prepare({
      type: "performance", id: play.name, location, performers: [performer],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some((error) => error.path.length > 0 &&
      JSON.stringify(error).includes(entry.prop)), JSON.stringify(result.errors));
  });
}

test("the load follows the walk until both hands release it on the table", () => {
  const compiler = motionSession();
  const arrival = { position: { x: 1, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const route = { target: { type: "root" as const, entity: "table" } };
  const row = { ...entry, prop: "load", arrival, route };
  const on = { type: "site" as const, entity: "table", site: "top" };
  const hanging: Carry.IHang = {
    loads: [{ prop: "bag", side: "left", pose: arrival }], seconds: 1, hold: 0.2,
  };
  const plays = [
    Carry.liftTwoHand({ ...row, height: 1 }), Carry.carryTray(row), Carry.carryBox(row),
    Carry.setDownTwoHand({ ...row, on, setback: 0.03, retreat: 0.06 }), Carry.carryHang(hanging),
    Carry.walkWithLoad({ ...hanging, route }),
  ];
  for (const action of humanPerformer(location, "porter", plays).actions) {
    assert.ok(action.program.type === "program");
    const result = compiler.motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
  const tray = plays[1]?.binding?.groups?.load?.[0];
  const box = plays[2]?.binding?.groups?.load?.[0];
  assert.ok(tray?.type === "moveHeld" && box?.type === "moveHeld");
  assert.equal(tray.props.orientation, "upright");
  assert.equal(box.props.orientation, "hand");
  assert.equal(tray.props.path[1]?.time, "arrive");
  const place = plays[3]?.binding?.groups?.load?.[0];
  assert.ok(place?.type === "custodyPlace");
  assert.deepEqual(place.props.target, { type: "rest", on });
  assert.equal(place.props.setback, 0.03);
  assert.equal(place.props.retreat, 0.06);
  assert.equal(place.props.support?.end, place.props.time);
});
