import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanProduction as Production } from "./AutoMovieMotionHumanProduction";

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

const phases = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases;
};

const place = (x: number, y: number, z: number) => ({
  type: "world", transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const);

const drives = (play: IAutoMovieMotionHumanPlay) => new Map(
  operations(play).flatMap((part) => part.type === "drive" ? [[part.props.articulation, part.props.keys]] : []),
);

const CLAP = {
  slate: "slate", hand: "right", shown: place(0, 1.2, 0.4), open: 50,
  seconds: { raise: 0.8, lift: 0.3, ready: 0.7, snap: 0.1, pause: 0.3, lower: 0.5 },
} as const satisfies Production.IClap;

test("the stick is lifted and is shut at its own zero as the clap sounds", () => {
  const keys = drives(Production.clapSlate(CLAP)).get("hinge");
  assert.deepEqual(keys?.map(({ time, travel }) => [time, travel]), [
    ["stickHeld", 0], ["opened", 50], ["openedLeft", 50], ["clap", "rest"], ["stickLeft", "rest"],
  ]);
});

test("a clapper looks where the author says until the stick is let go", () => {
  const looks = (play: IAutoMovieMotionHumanPlay) => operations(play).flatMap((part) => part.type === "lookAt" ? [[part.props.target, part.props.end]] : []);
  const lens = place(0, 1.5, 2);
  assert.deepEqual(looks(Production.clapSlate(CLAP)), []);
  assert.deepEqual(looks(Production.clapSlate({ ...CLAP, body: { gaze: { target: lens, recruit: "head" } } })), [[lens, "stickLeft"]]);
});

test("a clapper who leaves the frame walks once the hands are down", () => {
  const stays = Production.clapSlate(CLAP);
  assert.equal(stays.binding?.operands?.support?.type, "stand");
  const leaves = Production.clapSlate({ ...CLAP, exit: { target: place(2, 0, 0) } });
  const travel = leaves.binding?.operands?.support;
  assert.ok(travel?.type === "travel");
  assert.deepEqual([travel.props.start, travel.props.end], ["lowered", "end"]);
  assert.equal(phases(leaves).at(-1)?.name, "lowered");
});

test("a boom divides the length of the talk or of the walk among its aims", () => {
  const aim = (name: string, way: number, stay: number) => ({ name, pole: place(0, 2, 0.3), toward: place(0, 1.5, 2), way, stay });
  const aims = [aim("first", 0.3, 0.2), aim("second", 0.2, 0.3)];
  for (const on of [{ type: "stand", seconds: 6 }, { type: "walk", route: { target: place(0, 0, 3) } }] as const) {
    const play = Production.boomTalk({ boom: "boom", hand: "right", on, aims });
    assert.deepEqual(phases(play).map(({ length }) => typeof length === "object" && length.type === "part" ? length.share : undefined), [0.3, 0.2, 0.2, 0.3]);
    const share = operations(play).find((part) => part.type === "custodyShare");
    assert.ok(share?.type === "custodyShare");
    assert.deepEqual(share.props.path.map(({ time }) => time), ["start", "first", "firstLeft", "second", "end"]);
    assert.deepEqual(share.props.holders, [{ side: "right", site: "lowerGrip" }, { side: "left", site: "upperGrip" }]);
  }
});

test("the pole's length is aimed at who speaks", () => {
  const toward = place(0.4, 1.5, 2);
  const share = operations(Production.boomTalk({
    boom: "boom", hand: "left", on: { type: "stand", seconds: 3 }, reach: 0.7,
    aims: [{ name: "first", pole: place(0, 2, 0.3), toward, way: 0.5, stay: 0.5 }],
  })).find((part) => part.type === "custodyShare");
  assert.ok(share?.type === "custodyShare");
  assert.deepEqual(share.props.path[0], { time: "poleTaken", pose: { type: "root", entity: "boom" } });
  const pose = share.props.path[1]?.pose;
  assert.ok(pose !== undefined && "type" in pose && pose.type === "offset" && pose.of.type === "aimed");
  assert.deepEqual(pose.of.toward, toward);
  // The turn takes +X onto +Y: one minus twice the squares of y and z is the x of the turned +X.
  const { x, y, z, w } = pose.transform.rotation;
  assert.ok(Math.abs(1 - 2 * (y * y + z * z)) < 1e-9);
  assert.ok(Math.abs(2 * (x * y + w * z) - 1) < 1e-9);
});

test("one hand swings the camera while the other pulls the focus on the same moves", () => {
  const play = Production.operateCamera({
    rig: "rig", hand: "right", brow: place(0, 1.6, 0.2), seconds: { withdraw: 0.6 },
    moves: [{ name: "found", pan: 20, tilt: 5, focus: 30, seconds: 1, hold: 0.5 }, { name: "followed", pan: -10, tilt: 0, focus: -20, seconds: 2, hold: 0.5 }],
  });
  const keys = drives(play);
  const row = (joint: string) => keys.get(joint)?.map(({ travel }) => travel);
  assert.deepEqual([row("pan"), row("tilt"), row("focusRing")], [[0, 20, 20, -10, -10], [0, 5, 5, 0, 0], [0, 30, 30, -20, -20]]);
  assert.deepEqual(keys.get("pan")?.map(({ time }) => time), ["held", "found", "foundLeft", "followed", "released"]);
  assert.deepEqual(operations(play).flatMap((part) => part.type === "gripOn" ? [[part.props.side, part.props.target]] : []), [
    ["right", { type: "site", entity: "rig", site: "panHandle" }], ["left", { type: "site", entity: "rig", site: "focusGrip" }],
  ]);
});
