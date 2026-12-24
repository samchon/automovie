import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanBar as Bar } from "./AutoMovieMotionHumanBar";

const location = here();

const BAR: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "bars", site: "bar" };
const LEFT: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "parallel", site: "left" };
const RIGHT: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "parallel", site: "right" };

describe("AutoMovieMotionHumanBar", () => {
  test("pullUp places overhead grips at ±half-width, uses abduction 180 for straight overhead arms, releases hands at landed and draws the shoulders up by a share of their range only when authored", () => {
    const elevated = Bar.pullUp({
      bar: BAR,
      grip: "overhand",
      width: 0.6,
      count: 2,
      mount: { reach: 0.4, lift: 0.3, shrug: 0.5 },
      out: 0.8,
      back: 0.7,
      exit: { land: 0.4, release: 0.3, shrug: 0.5 },
      shoulder: 135,
      elbow: 110,
      spread: 45,
    });
    assert.equal(elevated.law.policy?.decisive, "top2");
    assert.deepEqual(elevated.binding?.cycle, { count: 2, first: "depart", last: "bottom", boundary: "next" });
    const support = elevated.binding?.operands?.bars;
    assert.ok(support?.type === "support");
    assert.equal(support.props.ends, "standing");
    const handContacts = (support.props.contacts ?? []).filter((c) => c.effector.type === "hand");
    assert.deepEqual(
      handContacts.map((c) => ({
        side: c.effector.type === "hand" ? c.effector.side : null,
        kind: c.kind,
        start: c.start,
        end: c.end,
        transform:
          c.target !== undefined && "type" in c.target && c.target.type === "offset"
            ? c.target.transform
            : null,
      })),
      [
        {
          side: "left", kind: "grip", start: "grip", end: "landed",
          transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: { x: -0.5, y: -0.5, z: 0.5, w: 0.5 } },
        },
        {
          side: "right", kind: "grip", start: "grip", end: "landed",
          transform: { position: { x: -0.3, y: 0, z: 0 }, rotation: { x: -0.5, y: 0.5, z: -0.5, w: 0.5 } },
        },
      ],
    );
    const byTime = new Map((support.props.keys ?? []).map((key) => [key.time, key]));
    assert.deepEqual(byTime.get("grip")?.posture, {
      joints: {
        leftUpperArm: { abduction: 180, flexion: 0 },
        rightUpperArm: { abduction: 180, flexion: 0 },
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
        leftShoulder: { abduction: rangeShare(0.5) },
        rightShoulder: { abduction: rangeShare(0.5) },
      },
    });
    assert.equal(byTime.get("hang")?.stop, true);
    assert.deepEqual(byTime.get("hang")?.posture, {
      joints: {
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
        leftUpperLeg: { flexion: 0 },
        rightUpperLeg: { flexion: 0 },
        leftLowerLeg: { flexion: 0 },
        rightLowerLeg: { flexion: 0 },
        leftUpperArm: { abduction: 180, flexion: 0 },
        rightUpperArm: { abduction: 180, flexion: 0 },
        leftShoulder: { abduction: rangeShare(0) },
        rightShoulder: { abduction: rangeShare(0) },
      },
    });
    assert.deepEqual(byTime.get("bottom")?.posture, byTime.get("hang")?.posture);
    assert.deepEqual(byTime.get("landed")?.posture, byTime.get("grip")?.posture);
    assert.deepEqual(byTime.get("stood")?.posture, {
      joints: { leftShoulder: { abduction: rangeShare(0) }, rightShoulder: { abduction: rangeShare(0) } },
    });

    const plain = Bar.pullUp({
      bar: BAR,
      grip: "underhand",
      width: 0.4,
      count: 1,
      out: 0.8,
      back: 0.7,
      shoulder: 135,
      elbow: 110,
      spread: 20,
    });
    const plainSupport = plain.binding?.operands?.bars;
    assert.ok(plainSupport?.type === "support");
    assert.equal(plainSupport.props.ends, "hanging");
    assert.deepEqual((plainSupport.props.keys ?? []).map(({ time }) => time), ["hang", "top", "bottom"]);
    const hangKey = plainSupport.props.keys?.[0]?.posture;
    assert.ok(hangKey && typeof hangKey === "object" && "joints" in hangKey);
    assert.equal(hangKey.joints?.leftShoulder, undefined);
    assert.deepEqual(
      (plainSupport.props.contacts ?? []).map((c) =>
        c.target !== undefined && "type" in c.target && c.target.type === "offset"
          ? c.target.transform
          : null,
      ),
      [
        { position: { x: 0.2, y: 0, z: 0 }, rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } },
        { position: { x: -0.2, y: 0, z: 0 }, rotation: { x: 0.5, y: -0.5, z: -0.5, w: 0.5 } },
      ],
    );
    assert.deepEqual(Bar.grips({ bar: BAR, grip: "overhand", width: 0.6 }), {
      left: { type: "offset", of: BAR, transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: { x: -0.5, y: -0.5, z: 0.5, w: 0.5 } } },
      right: { type: "offset", of: BAR, transform: { position: { x: -0.3, y: 0, z: 0 }, rotation: { x: -0.5, y: 0.5, z: -0.5, w: 0.5 } } },
    });

    for (const play of [elevated, plain]) {
      const [action] = humanPerformer(location, "a", [play]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });

  test("hangingKneeRaise, dip and supportedKneeRaise declare bearing/grip supports and compile their programs", () => {
    const plays = [
      Bar.hangingKneeRaise({ bar: BAR, width: 0.6, count: 2, out: 0.5, back: 0.5, knee: 90 }),
      Bar.dip({
        left: LEFT,
        right: RIGHT,
        count: 2,
        mount: { reach: 0.3, lift: 0.3 },
        out: 0.6,
        back: 0.6,
        exit: { land: 0.3, release: 0.3 },
        pitch: 15,
      }),
      Bar.supportedKneeRaise({ left: LEFT, right: RIGHT, count: 2, out: 0.5, back: 0.5, knee: 90 }),
    ] as const;

    const dipSupport = plays[1].binding?.operands?.bars;
    assert.ok(dipSupport?.type === "support");
    assert.deepEqual(
      (dipSupport.props.contacts ?? []).filter((c) => c.effector.type === "hand").map((c) => [c.kind, c.start, c.end]),
      [["bear", "grip", "landed"], ["bear", "grip", "landed"]],
    );
    assert.equal(plays[2].binding?.operands?.bars?.type, "support");

    for (const play of plays) {
      const [action] = humanPerformer(location, "a", [play]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });
});
