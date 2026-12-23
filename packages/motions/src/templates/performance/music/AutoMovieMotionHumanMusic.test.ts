import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanMusic as Music } from "./AutoMovieMotionHumanMusic";
import { AutoMovieMotionHumanPercussion as Percussion } from "../percussion/AutoMovieMotionHumanPercussion";

test("the second four-beat bar ends on the eighth ictus", () => {
  const score = Music.conduct({
    baton: "baton", bars: 2, bpm: 96, lead: 0.2,
    frame: { left: { type: "root", entity: "l" }, right: { type: "root", entity: "r" } },
    size: 0.3, rise: 0.1,
    ictuses: [{ inward: 0, up: -1 }, { inward: 1, up: 0 }, { inward: -1, up: 0 }, { inward: 0, up: 1 }],
  });
  assert.deepEqual(score.binding?.timing?.names, { "beat.1": "strokeStart", "beat.8": "strokeEnd" });
  const figure = score.binding?.operands?.figure;
  assert.ok(figure?.type === "sided");
  assert.deepEqual(figure.by, { type: "holder", prop: "baton" });
  assert.equal(figure.left.type, "reachArm");
  assert.equal(figure.right.type, "reachArm");
});

test("the same sounding point survives reversal of the hair travel, in either hand", () => {
  for (const [direction, hand] of [["up", "right"], ["down", "left"]] as const) {
    const score = Music.bowViolin({
      violin: "violin", bow: "bow", hand, string: "string4", direction, tilt: 5,
      travel: [0.2, 0.8], sounding: -0.3, clearance: 0.02,
      approach: 1, lower: 0.2, duration: 0.5, recover: 0.25,
    });
    const bow = score.binding?.operands?.bow;
    assert.ok(bow?.type === "drawAcross");
    assert.equal(bow.props.side, hand);
    assert.deepEqual(bow.props.travel, direction === "down" ? [0.2, 0.8] : [0.8, 0.2]);
    assert.equal(bow.props.at, -0.3);
    assert.equal(bow.props.bar.site, "string4");
    assert.equal(bow.props.start, "contact");
    assert.equal(bow.props.end, "lift");
  }
});

test("the drum head and cymbal edge each receive one stick contact before recovery", () => {
  const stick = { stick: "stick", hand: "left", height: 0.12 } as const;
  for (const [play, entity, site] of [
    [Percussion.cymbalStrike({ ...stick, cymbal: "plate" }), "plate", "edge"],
    [Percussion.sideDrumStrike({ ...stick, drum: "snare" }), "snare", "head"],
  ] as const) {
    const arm = play.binding?.operands?.strike;
    assert.ok(arm?.type === "reachArm");
    const contact = arm.props.stages[1];
    assert.ok(contact?.type === "goal");
    assert.equal(contact.touch, true);
    assert.equal(contact.start, "contact1");
    assert.deepEqual(contact.goal.target, { type: "site", entity, site });
    assert.equal(arm.props.stages[2]?.start, "recover");
  }
});
