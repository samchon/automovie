import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanLocomotion } from "./AutoMovieMotionHumanLocomotion";

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("a braced walker loads both grips, plants the tip and unloads before the pause", () => {
  const play = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "walker", prop: "frame", trail: "right", clearance: 0.03, reach: 0.4,
    stations: [{
      x: 0, z: 0.2, duration: 1, pause: 0.5,
      brace: { advance: 0.25, settle: 0.125, lead: 0.25, load: 0.2 },
    }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length),
    [0.4, 0.25, 0.125, 0.25, rest(rest(rest(1, 0.25), 0.125), 0.25), 0.5]);
  assert.equal(play.binding?.groups?.hands?.length, 2);
  const plants = play.binding?.operands?.plants;
  assert.ok(plants && plants.type === "support");
  const load = (plants.props.contacts ?? []).find((contact) => contact.load !== undefined);
  assert.deepEqual(load?.effector, { type: "held", prop: "frame", site: "tip" });
  assert.deepEqual(load?.load, { start: "aidLoad1", end: "aidPause1", share: 0.2 });
  assert.equal(load?.lift, 0.03);
});

test("a cane travels with the opposite foot and the trail starts at the first landing", () => {
  const play = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "cane", prop: "stick", hand: "left", clearance: 0.025, footLift: 0.03, reach: 0.2,
    stations: [{ x: 0, z: 0.3, duration: 1, plantAt: 0.25, stepAt: 0.125, trailAt: 0.5 }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length),
    [0.2, 0.125, rest(0.25, 0.125), rest(0.5, 0.25), rest(1, 0.5)]);
  const plants = play.binding?.operands?.plants;
  assert.ok(plants && plants.type === "support");
  const contacts = plants.props.contacts ?? [];
  assert.deepEqual(contacts[0], { effector: { type: "foot", side: "right" }, end: "step1" });
  assert.equal(contacts[1]?.start, "trail1");
  assert.equal(contacts[1]?.lift, 0.03);
  assert.equal(contacts[2]?.end, "trail1");
  assert.equal(contacts[3]?.lift, 0.03);
});

test("windowed travel keeps the wait and hold outside the moving interval", () => {
  const play = AutoMovieMotionHumanLocomotion.travel({
    seconds: 2, wait: 0.1, hold: 0.5, mode: "backpedal", path: [{ x: 0, y: 0, z: -1 }],
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ length }) => length), [0.1, 2, 0.5]);
  assert.deepEqual(play.binding?.timing?.names, { hold: "arrive" });
  const route = play.binding?.operands?.route;
  assert.ok(route && route.type === "stepLocomote");
  assert.deepEqual([route.props.start, route.props.end, route.props.mode], ["move", "hold", "backpedal"]);
  const stop = AutoMovieMotionHumanLocomotion.routeWithStop({
    target: { type: "world", transform: { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    stop: { type: "world", transform: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    firstSeconds: 2,
    secondSeconds: 2,
  });
  assert.deepEqual(stop.binding?.timing?.names, { end: "arrive" });
});

test("an unloaded walker takes the lead foot off after the tip has planted", () => {
  const walk = AutoMovieMotionHumanLocomotion.aidWalk({
    kind: "walker", prop: "walker", trail: "left", reach: 1, clearance: 0.04,
    stations: [{ x: 0, z: 0.3, duration: 2, plantAt: 0.25, stepAt: 0.75, trailAt: 1.5 }],
  });
  assert.deepEqual(walk.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["reach", 1], ["lift1", 0.25], ["aidPlant1", rest(0.75, 0.25)], ["step1", rest(1.5, 0.75)], ["trail1", rest(2, 1.5)],
  ]);
  const plants = walk.binding?.operands?.plants;
  assert.ok(plants?.type === "support");
  assert.equal((plants.props.contacts ?? []).some((contact) => contact.load !== undefined), false);
});

const CRUTCHES = {
  props: ["leftCrutch", "rightCrutch"], injuredLeg: "left", seconds: { reach: 0.6, tip: 0.5, foot: 0.6, shift: 0.2, settle: 0.4 },
  stations: [0.5, 1].map((z) => ({ type: "world" as const, transform: { position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } })),
} as const;

const crutched = (props: AutoMovieMotionHumanLocomotion.IAidedWalk) => {
  const play = AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances(props);
  const { support, ...none } = play.binding?.operands ?? {};
  assert.deepEqual(none, {});
  assert.ok(support?.type === "support");
  return { names: play.binding?.timing?.phases.map(({ name }) => name), support: support.props, work: play.binding?.groups?.work ?? [] };
};

test("a swing puts the whole weight on two crutches and never lands the spared foot", () => {
  const { names, support, work } = crutched({ mode: "swingThrough", ...CRUTCHES });
  assert.deepEqual(names, [
    "reach", "held", "tipsUp1", "tipsDown1", "footUp1", "footPass1", "footDown1", "tipsUp2", "tipsDown2", "footUp2", "footPass2", "footDown2",
  ]);
  const contacts = support.contacts ?? [];
  const spared = contacts.filter(({ effector }) => effector.type === "foot" && effector.side === "left");
  assert.deepEqual(spared, [{ effector: { type: "foot", side: "left" }, end: "held" }]);
  for (const prop of CRUTCHES.props) {
    const tips = contacts.filter(({ effector }) => effector.type === "held" && effector.prop === prop);
    assert.deepEqual(tips.map(({ start, end }) => [start, end]), [[undefined, "tipsUp1"], ["tipsDown1", "tipsUp2"], ["tipsDown2", undefined]]);
    assert.deepEqual(tips[1]?.load, { share: 0.5, start: "footUp1", end: "footDown1" });
  }
  assert.deepEqual(work.map((part) => part.type), ["gripOn", "gripOn", "reachLeg"]);
  // The spared foot is held off the floor under its hip from the first step to the end.
  const leg = work[2];
  assert.ok(leg?.type === "reachLeg");
  assert.equal(leg.props.side, "left");
  const [stage] = leg.props.stages;
  assert.ok(stage?.type === "goal" && stage.goal.target.type === "proportional");
  assert.deepEqual([stage.start, stage.end], ["tipsUp1", "end"]);
  assert.deepEqual(stage.goal.target.of, { type: "link", link: "leftUpperLeg" });
  assert.deepEqual(stage.goal.target.y, { shares: { hipHeight: AutoMovieMotionHumanLocomotion.CRUTCHES.spared.up - 1 } });
});

test("the tips stop short of the place a foot swings through to and not of the one it swings up to", () => {
  const places = (["swingTo", "swingThrough"] as const).map((mode) => {
    const tip = (crutched({ mode, ...CRUTCHES }).support.contacts ?? []).find(({ effector, start }) => effector.type === "held" && start === "tipsDown1");
    assert.ok(tip?.target && "type" in tip.target && tip.target.type === "kept");
    return tip.target.to;
  });
  assert.deepEqual(places[0], CRUTCHES.stations[0]);
  assert.deepEqual(places[1], { type: "proportional", of: CRUTCHES.stations[0], axes: "of", z: { shares: { thigh: -1 } } });
});

test("a four-point walk sends each crutch ahead of the foot on the other side", () => {
  const style = { ...AutoMovieMotionHumanLocomotion.CRUTCHES, partial: 0.2 };
  const { names, support } = crutched({ mode: "fourPoint", ...CRUTCHES, stations: CRUTCHES.stations.slice(0, 1), style });
  assert.deepEqual(names, [
    "reach", "held", "rightTipUp1", "rightTipDown1", "leftFootUp1", "leftFootDown1", "leftTipUp1", "leftTipDown1", "rightFootUp1", "rightFootDown1",
  ]);
  assert.equal(support.keys, undefined);
  assert.deepEqual((support.contacts ?? []).flatMap(({ load }) => load === undefined ? [] : [load.share]), [0.2, 0.2]);
});

test("a rollator is pushed for as long as the walk lasts and braked at its end", () => {
  const play = AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances({
    mode: "wheeledRollator", props: ["rollator"], route: { target: CRUTCHES.stations[1]! }, seconds: { reach: 0.5, brake: 0.4, settle: 0.3 },
  });
  assert.deepEqual(play.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["reach", 0.5], ["roll", rest({ type: "operation", operation: { type: "input", name: "support" } }, 0.4)], ["brake", 0.4], ["stop", 0.3],
  ]);
  const work = play.binding?.groups?.work ?? [];
  const push = work.find((part) => part.type === "custodyPush");
  assert.ok(push?.type === "custodyPush");
  assert.deepEqual([push.props.start, push.props.end, push.props.release], ["roll", "stop", "end"]);
  assert.deepEqual(work.flatMap((part) => part.type === "drive" ? [part.props.articulation] : []), ["leftBrakeLever", "rightBrakeLever"]);
});
