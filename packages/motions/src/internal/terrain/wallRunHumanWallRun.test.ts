import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWallRun,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { wallRunHumanWallRun } from "./wallRunHumanWallRun";

describe("wallRunHumanWallRun", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const unit = { x: 1, y: 1, z: 1 };
  // A fixed wall ahead of the entered stance, its outward normal toward the performer.
  const wall: IAutoMovieMotionHumanProp = {
    subject: "wall",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0.75 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    points: {},
    affordances: [
      {
        id: "face",
        kind: "surface",
        frame: { translation: { x: 0, y: 1, z: 0 }, rotation: identity, scale: unit },
        extent: null,
        width: 2,
      },
      {
        id: "crest",
        kind: "ledge",
        frame: { translation: { x: 0, y: 2, z: 0 }, rotation: identity, scale: unit },
        extent: null,
      },
    ],
  };
  function run(params: IAutoMovieMotionHumanWallRun.IParams): ReturnType<typeof wallRunHumanWallRun> {
    return wallRunHumanWallRun(motionActionContext(body, params, { props: [wall] }));
  }
  function names(prepared: IAutoMovieMotionHumanPrepared): string[] {
    return prepared.events.map(({ name }: IAutoMovieMotionEvent): string => name);
  }

  test("a wall step publishes its hang on the measured clock, standing, with no cuts or yields", () => {
    const stepped: IAutoMovieMotionHumanPrepared = requireMotionValue(
      run({ kind: "wallStep", wall: "wall", face: "face" }),
    );
    assert.equal(stepped.ends?.kind, "standing");
    assert.deepEqual(Object.keys(stepped.interrupts), []);
    assert.deepEqual(stepped.yields, []);
    const events: string[] = names(stepped);
    assert.ok(events.includes("approach"));
    assert.ok(!events.includes("catch") && !events.includes("catHang"));
    const arrival: IAutoMovieMotionEvent | undefined = stepped.events.find(
      ({ name }: IAutoMovieMotionEvent): boolean => name === "wallStep",
    );
    assert.ok(arrival !== undefined && nclose(arrival.time, stepped.end));
  });

  test("a wall run flies to the catch and ends in the cat hang on the same publication", () => {
    const ran: IAutoMovieMotionHumanPrepared = requireMotionValue(
      run({ kind: "run", wall: "wall", face: "face", top: "crest" }),
    );
    assert.equal(ran.ends?.kind, "standing");
    assert.deepEqual(Object.keys(ran.interrupts), []);
    assert.deepEqual(ran.yields, []);
    const events: string[] = names(ran);
    const caught: number = events.indexOf("catch");
    assert.ok(events.indexOf("wallStep") >= 0 && caught > events.indexOf("wallStep"));
    const hung: IAutoMovieMotionEvent | undefined = ran.events.find(
      ({ name }: IAutoMovieMotionEvent): boolean => name === "catHang",
    );
    assert.ok(hung !== undefined && nclose(hung.time, ran.end));
  });

  test("a top beyond reach is refused before any hang is prepared", () => {
    const high: IAutoMovieMotionHumanProp = {
      ...wall,
      affordances: wall.affordances!.map((affordance) => affordance.id === "crest"
        ? { ...affordance, frame: { ...affordance.frame, translation: { x: 0, y: 6, z: 0 } } }
        : affordance),
    };
    const refused: ReturnType<typeof wallRunHumanWallRun> = wallRunHumanWallRun(motionActionContext(
      body,
      { kind: "run", wall: "wall", face: "face", top: "crest" } satisfies IAutoMovieMotionHumanWallRun.IParams,
      { props: [high] },
    ));
    assert.equal(refused.value, null);
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(refused);
    assert.deepEqual([finding.kind, finding.axis, finding.value], ["reach", "top", "crest"]);
  });
});
