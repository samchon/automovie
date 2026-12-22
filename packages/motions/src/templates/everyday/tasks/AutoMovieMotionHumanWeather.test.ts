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
  for (const [stage, from, to, there] of [["open", 0, 0.3, "opened"], ["close", 0.3, 0, "closed"]] as const) {
    const play = Weather.umbrellaCycle({ stage, ...RUNNER });
    const drive = operations(play).find((part) => part.type === "drive");
    assert.ok(drive?.type === "drive");
    assert.equal(drive.props.keys[0]?.travel, from);
    assert.equal(drive.props.keys.find(({ time }) => time === there)?.travel, to);
    const sides = operations(play).flatMap((part) => part.type === "reachArm" ? [part.props.side] : []);
    assert.deepEqual([...new Set(sides)].sort(), ["left", "right"]);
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
  const hands = operations(play).flatMap((part) => part.type === "reachArm" ? [part.props.side] : []);
  assert.deepEqual([...new Set(hands)].sort(), ["left", "right"]);
  const walked = Weather.braceAgainstWind({ ...props, on: { type: "walk", route: { to: TO } } });
  assert.equal(walked.binding?.operands?.route?.type, "travel");
});

test("a manner goes to the clock of somebody who stands", () => {
  const manner = { type: "manner" } as never;
  const play = Weather.braceAgainstWind({ azimuth: 0, newtons: 20, carriage: Weather.WINDS.side, on: { type: "stand", hold: 2 }, manner });
  assert.equal(play.binding?.timing !== undefined && "manner" in play.binding.timing ? play.binding.timing.manner : undefined, manner);
});
