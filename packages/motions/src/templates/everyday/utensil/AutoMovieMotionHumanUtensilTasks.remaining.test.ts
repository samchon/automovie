import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanUtensilTasks as Tasks } from "./AutoMovieMotionHumanUtensilTasks";

const location = here();
const stroke: Tasks.IWheelStroke = {
  angle: 30, approachSeconds: 0.2, strokeSeconds: 0.3, returnSeconds: 0.2,
};
const wheel: Tasks.IWheelReseat = {
  hub: { type: "site", entity: "hub", site: "seat" },
  wheel: { type: "site", entity: "wheel", site: "grip" },
  lead: "right", support: "support", clearance: 0.05,
  braceSeconds: 0.2, extractSeconds: 0.3, holdSeconds: 0.1,
  installSeconds: 0.3, releaseSeconds: 0.2,
};
const turn: Tasks.IFastenerTurn = {
  ...stroke, side: "right", clearance: 0.01,
  fastener: { type: "site", entity: "nut", site: "hex" },
  wrench: { type: "site", entity: "wrench", site: "grip" },
};
const crank: Tasks.IJackCrank = {
  ...stroke, side: "right",
  handle: { type: "site", entity: "jack", site: "handle" },
};

function refuseUnstaged(play: IAutoMovieMotionHumanPlay, missing: readonly string[]): void {
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "workshop", location,
    performers: [humanPerformer(location, "a", [play])],
  }, {});
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) =>
    finding.path.length > 0 && missing.some((prop) => JSON.stringify(finding).includes(prop)),
  ), JSON.stringify(result.errors));
}

test("the crank needs a staged jack handle", () => {
  refuseUnstaged(Tasks.crankJack(crank), ["jack"]);
});

test("reseating needs the wheel and its hub", () => {
  refuseUnstaged(Tasks.reseatWheel(wheel), ["wheel", "hub"]);
});

test("the fastener turn requires both mating sites", () => {
  const play = Tasks.turnFastener(turn);
  assert.equal(play.name, "turnFastener");
  refuseUnstaged(play, ["wrench", "nut"]);
});

test("wheel service works every fastener before the jack and after it, and takes the nuts off between", () => {
  const chain = AutoMovieMotionHumanChain.subject("a");
  const serviced = Tasks.serviceWheel(chain, {
    id: "service", location,
    wrench: {
      site: { type: "site", entity: "wrench", site: "mating" },
      grip: "grip", lift: 0.1, gripClosed: 0.15,
      rest: { to: { x: -0.2, y: 0.9, z: 0.4 }, releaseSeconds: 0.2, setback: 0.05, retreat: 0.05 },
    },
    fasteners: [turn.fastener, { ...turn.fastener, entity: "nut2" }], jack: crank.handle, hand: "right",
    kneel: {
      kind: "one", knee: "right", hold: 0.5, step: 0.5, lower: 0.5, settle: 0.5, hands: 0.5,
      posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
    },
    wheel: { ...wheel, grip: "grip" },
    loosen: { ...stroke, clearance: 0.01 }, raise: stroke,
    lower: { ...stroke, angle: -stroke.angle },
    tighten: { ...stroke, angle: -stroke.angle, clearance: 0.01 },
    nuts: [{
      prop: "nut", grip: "rim", tray: { to: { x: 0.2, y: 0, z: 0.3 }, releaseSeconds: 0.2, setback: 0.02, retreat: 0.03 },
      stud: { lift: 0.05, seat: { onto: { prop: "hub", point: "stud" }, releaseSeconds: 0.2, setback: 0.02, retreat: 0.03 } },
    }],
  });
  assert.notEqual(serviced, chain);
  assert.deepEqual(chain.actions, []);
  assert.deepEqual(serviced.actions.map(({ program }) => {
    assert.equal(program.type, "program");
    return program.id;
  }), [
    "kneel", "pickUp", "turnFastener", "turnFastener", "putDown", "crankJack", "takeFromCarrier", "putDown",
    "takeFromCarrier", "reseatWheel", "pickUp", "putDown", "crankJack", "pickUp", "turnFastener", "turnFastener", "putDown",
  ]);
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "service", location,
    performers: [{ ...humanPerformer(location, "a", []), actions: serviced.actions }],
  }, {});
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.path.length > 0));
});
