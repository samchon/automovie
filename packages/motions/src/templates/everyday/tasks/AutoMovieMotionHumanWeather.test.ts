import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanWeather as Weather } from "./AutoMovieMotionHumanWeather";

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

const TO = { x: 0, y: 0, z: 3 } as const;
const RUNNER = {
  umbrella: "umbrella", hand: "right", travel: 0.3, hold: 1,
  seconds: { bring: 0.6, take: 0.4, slide: 0.7, settle: 0.2, withdraw: 0.5, raise: 0.8 },
} as const;

test("the free hand drives the runner up to open an umbrella and down to close it", () => {
  for (const [stage, from, to, there] of [["open", 0, 0.3, "opened"], ["close", 0, "rest", "closed"]] as const) {
    const play = Weather.umbrellaCycle({ stage, ...RUNNER });
    const drive = operations(play).find((part) => part.type === "drive");
    assert.ok(drive?.type === "drive");
    assert.equal(drive.props.keys[0]?.travel, from);
    assert.equal(drive.props.keys.find(({ time }) => time === there)?.travel, to);
    // The hand that holds the umbrella places it, and the other one keeps the runner.
    assert.deepEqual(operations(play).flatMap((part) => part.type === "reachArm" ? [part.props.side] : []), ["right"]);
    assert.deepEqual(
      operations(play).flatMap((part) => part.type === "gripOn" ? [[part.props.side, part.props.target]] : []),
      [["left", { type: "site", entity: "umbrella", site: "runner" }]],
    );
  }
});

test("the shaft of a carried umbrella tips to the rain and stands upright without it", () => {
  const targetOf = (rain?: { azimuth: number; degrees: number }) => {
    const arm = operations(Weather.umbrellaCycle({
      stage: "carry", umbrella: "umbrella", hand: "right", on: { type: "stand", hold: 2 }, ...(rain === undefined ? {} : { rain }),
    })).find((part) => part.type === "reachArm");
    assert.ok(arm?.type === "reachArm");
    const stage = arm.props.stages[0];
    assert.ok(stage?.type === "goal" && stage.goal.target.type === "proportional");
    return stage.goal.target;
  };
  assert.deepEqual(targetOf().facing?.z, { x: 0, y: 1, z: 0 });
  const tipped = targetOf({ azimuth: 40, degrees: 20 });
  assert.ok(tipped.of.type === "proportional");
  assert.equal(tipped.of.yaw, -40);
  assert.ok(tipped.of.of.type === "proportional");
  assert.deepEqual([tipped.of.of.yaw, tipped.of.of.pitch], [40, 20]);
});

test("an umbrella is shaken as often as asked", () => {
  const strokes = operations(Weather.umbrellaCycle({
    stage: "shakeDry", umbrella: "umbrella", hand: "left", count: 4, seconds: { lower: 0.6, shake: 1.2, back: 0.6 },
  })).flatMap((part) => part.type === "reachArm" ? part.props.stages : []).filter((stage) => stage.type === "stroke");
  assert.equal(strokes.length, 1);
  assert.equal(strokes[0]?.type === "stroke" ? strokes[0].count : undefined, 4);
});

test("somebody cold rubs the arms or the palms on the spot, or walks", () => {
  for (const variant of ["hugTorso", "warmHands"] as const) {
    const play = Weather.coldShiverAndWarm({ ...Weather.WARMING[variant], hold: 7 });
    assert.equal(play.name, "coldShiverAndWarm");
    assert.ok(operations(play).some((part) => part.type === "add" && part.props.repeat !== undefined));
  }
  const walk = Weather.coldShiverAndWarm({ ...Weather.WARMING.hunchedWalk, route: { to: TO } });
  assert.equal(walk.binding?.operands?.route?.type, "travel");
});

test("the fingers go to the shirt and off it as often and as far as asked", () => {
  const button = { type: "site", entity: "shirt", site: "topButton" } as const;
  for (const front of [undefined, button]) {
    const play = Weather.ventCollar({ ...Weather.HOT_COLLAR, side: "left", ...(front === undefined ? {} : { front }) });
    const arm = operations(play).find((part) => part.type === "reachArm");
    assert.ok(arm?.type === "reachArm");
    assert.equal(arm.props.side, "left");
    const stroke = arm.props.stages.find((stage) => stage.type === "stroke");
    assert.ok(stroke?.type === "stroke" && stroke.stroke.type === "between");
    assert.deepEqual([stroke.count, stroke.events], [3, "pulse"]);
    const { from, to } = stroke.stroke;
    assert.ok(from.target.type === "offset" && to.target.type === "offset");
    assert.deepEqual(from.target.of, front ?? { type: "site", site: "sternum" });
    assert.deepEqual([from.target.transform.position.y, to.target.transform.position.y], [0, Weather.HOT_COLLAR.pullMetres]);
  }
});

test("the wind leans the body by its force and each gust adds its own", () => {
  const props = {
    azimuth: 30, newtons: 40, carriage: Weather.WINDS.head, on: { type: "stand", hold: 4 }, lift: 0.05,
    hat: { prop: "hat", site: "crownTop", side: "right" }, coat: { side: "left", region: "sternum" },
    gusts: [{ name: "gust", after: 0.8, rise: 0.3, hold: 0.6, fall: 0.5, newtons: 25, knees: 25, step: { side: "right", out: 0.4, ahead: -0.8, stay: 0.02 } }],
  } as const;
  const play = Weather.braceAgainstWind(props);
  const leans = operations(play).flatMap((part) => part.type === "trunkLean" ? [part.props] : []);
  assert.deepEqual(leans.map(({ angle }) => typeof angle === "object" && "newtons" in angle ? angle.newtons : undefined), [40, 25]);
  for (const { toward } of leans) assert.deepEqual(toward, { type: "heading", azimuth: 30 });
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(base.props.steps.map(({ side, leave, time }) => [side, leave, time]), [["right", "gust", "gustHeld"]]);
  assert.equal(base.props.lift, 0.05);
  // The right hand is on the hat and the left one at the coat, both on what they touch.
  const hands = operations(play).flatMap((part) => part.type === "reachBoth" ? [part.props.left, part.props.right] : []);
  assert.deepEqual(hands.map(({ stages }) => stages.map((stage) => stage.type === "goal" ? [stage.start, stage.goal.target, stage.touch] : [])), [
    [["carried", { type: "site", site: "sternum" }, true]],
    [["carried", { type: "site", entity: "hat", site: "crownTop" }, true]],
  ]);
  const walked = Weather.braceAgainstWind({ ...props, on: { type: "walk", route: { to: TO } } });
  assert.equal(walked.binding?.operands?.route?.type, "travel");
});

test("a manner goes to the clock of somebody who stands", () => {
  const manner = { type: "manner" } as never;
  const play = Weather.braceAgainstWind({ azimuth: 0, newtons: 20, carriage: Weather.WINDS.side, on: { type: "stand", hold: 2 }, manner });
  assert.equal(play.binding?.timing !== undefined && "manner" in play.binding.timing ? play.binding.timing.manner : undefined, manner);
});
