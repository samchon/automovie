import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanSignLanguage as Sign } from "./AutoMovieMotionHumanSignLanguage";

const FLAT: Sign.ISignPose = {
  handshape: "saluteFlat",
  location: { out: 0.5, up: -0.2, ahead: 1, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } },
};

const parts = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.stroke ?? [];

const names = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases.map(({ name }) => name);
};

const both = (play: IAutoMovieMotionHumanPlay) => {
  const part = parts(play).find(({ type }) => type === "reachBoth");
  assert.ok(part?.type === "reachBoth");
  return part.props;
};

test("the mirror image of a sign is on the other side with the same handshape", () => {
  const { left, right } = both(Sign.signPhrase({ dominantHand: "right", beats: [{ duration: 0.3, dominant: FLAT, nonDominant: "mirror" }] }));
  const shares = [left, right].map(({ stages: [stage] = [] }) => {
    assert.ok(stage?.type === "goal" && "type" in stage.goal.target && stage.goal.target.type === "proportional");
    return stage.goal.target.x?.shares;
  });
  assert.deepEqual(shares, [{ shoulderHalfWidth: 0.5 }, { shoulderHalfWidth: -0.5 }]);
});

test("a tap on the base hand touches its palm and goes off it", () => {
  const style = { ...Sign.SIGNING, tapMetres: 0.06 };
  const play = Sign.signPhrase({
    dominantHand: "right", style,
    beats: [{
      duration: 0.2, repeat: { count: 2, cycle: 0.3 }, nonDominant: "baseHand",
      dominant: { handshape: "count1", location: { touch: "otherPalm" }, surface: "indexTip", movement: { type: "tap" } },
    }],
  });
  assert.deepEqual(names(play), ["prepare", "sign1", "sign1End", "sign1Leave"]);
  const stages = both(play).right.stages ?? [];
  const palm = { type: "site", site: "palmLeft" };
  assert.ok(stages[0]?.type === "goal");
  assert.deepEqual([stages[0].goal.target, stages[0].touch], [palm, true]);
  assert.ok(stages[1]?.type === "stroke" && stages[1].stroke.type === "between");
  assert.equal(stages[1].count, 2);
  assert.deepEqual(stages[1].stroke.to.target, { type: "proportional", of: palm, axes: "of", y: { metres: 0.06 } });
});

test("an arc leaves the first place, passes over the middle and stays at the second", () => {
  const play = Sign.signPhrase({
    dominantHand: "right",
    beats: [{
      duration: 0.4,
      dominant: {
        ...FLAT, location: { touch: "chin" }, surface: "middlePad",
        movement: { type: "arc", seconds: 0.5, to: { up: 0, ahead: 1.3, fingers: { x: 0, y: 0.3, z: 1 }, palm: { x: 0, y: 1, z: 0 } } },
      },
    }],
  });
  assert.deepEqual(names(play), ["prepare", "sign1", "sign1Over", "sign1To", "sign1ToLeave"]);
  const half = { type: "part", of: { type: "longest", of: [0.5] }, share: 0.5 };
  assert.deepEqual(play.binding?.timing?.phases.slice(1, 3).map(({ length }) => length), [half, half]);
});

test("a nod lasts as long as its sign and a role shift overlaps the next one", () => {
  const play = Sign.signPhrase({
    dominantHand: "left",
    beats: [
      { duration: 0.5, dominant: FLAT, headCue: "nod", roleShift: { yaw: 20 } },
      { duration: 0.5, dominant: FLAT, headCue: "tiltRight", roleShift: { yaw: -20 } },
    ],
  });
  const nod = parts(play).find(({ type }) => type === "add");
  assert.ok(nod?.type === "add");
  assert.deepEqual([nod.props.start, nod.props.end, nod.props.repeat], ["sign1", "sign1Leave", { count: 2 }]);
  const turns = parts(play).flatMap((part) => part.type === "trunkTurn" ? [[part.props.start, part.props.end, part.props.by]] : []);
  assert.deepEqual(turns, [
    ["start", "sign2", { type: "yaw", degrees: 20 }], ["sign1Leave", "end", { type: "yaw", degrees: -20 }],
  ]);
  const tilt = parts(play).find(({ type }) => type === "lookTilt");
  assert.ok(tilt?.type === "lookTilt");
  assert.equal(tilt.props.toward, "right");
});
