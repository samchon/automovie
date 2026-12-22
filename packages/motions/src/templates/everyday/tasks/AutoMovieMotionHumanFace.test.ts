import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanFace as Face } from "./AutoMovieMotionHumanFace";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts",
  line: 11,
  column: 3,
};

const VISIT = { approach: 0.5, hold: 0.6, recover: 0.5 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

function admit(play: IAutoMovieMotionHumanPlay): void {
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanFace", () => {
  test("handToFace declares an overlay face reach with the authored arrival cue and free-hand entry", () => {
    const phone = Face.handToFace({
      ...VISIT,
      hand: "left",
      region: "earLeft",
      contact: "phone",
      arrival: "atEar",
      strokeSeconds: 0,
    });
    assert.equal(phone.law.policy?.family, "handToFace");
    assert.equal(phone.law.policy?.decisive, "atEar");
    assert.equal(phone.law.policy?.overlay, true);
    assert.deepEqual(phone.law.base, { type: "entered", props: { require: { free: ["left"] } } });
    const face = phone.binding?.groups?.task?.[0];
    assert.ok(face?.type === "reachFace");
    assert.equal(face.props.side, "left");
    assert.equal(face.props.region, "earLeft");
    admit(phone);
  });

  test("applyCream requires both hands free, shapes flat palms and strokes both cheeks", () => {
    const cream = Face.applyCream({
      ...VISIT,
      subject: "actor",
      left: world(0.08, 1.55, 0.2),
      right: world(-0.08, 1.55, 0.2),
      strokes: 2,
      strokeSeconds: 0.8,
    });
    assert.equal(cream.law.policy?.decisive, "atFace");
    assert.equal(cream.law.policy?.overlay, true);
    assert.deepEqual(cream.law.base, {
      type: "entered",
      props: { require: { free: ["left", "right"] } },
    });
    const contacts = (cream.binding?.groups?.task ?? []).flatMap((op) =>
      op.type === "contact" && op.props.support.kind === "person"
        ? [`${op.props.part}:${op.props.support.region}`]
        : [],
    );
    assert.deepEqual(contacts.sort(), ["leftHand:cheekLeft", "rightHand:cheekRight"]);
    admit(cream);
  });

  test("viewing and grooming actions preserve their decisive cues and contact contracts", () => {
    const phone = Face.checkPhone({ ...VISIT, hand: "right", target: world(-0.1, 1.25, 0.35), head: 18 });
    const selfie = Face.selfie({ ...VISIT, hand: "right", target: world(-0.1, 1.55, 0.6) });
    const lipstick = Face.applyLipstick({
      ...VISIT,
      hand: "right",
      subject: "actor",
      to: world(0.03, 1.52, 0.12),
      strokes: 1,
      strokeSeconds: 0.6,
    });
    const nose = Face.blowNose({ ...VISIT, hand: "right", subject: "actor", head: 12 });
    const lighter = Face.lightCigarette({ ...VISIT, hand: "right", target: world(0, 1.52, 0.22) });
    const camera = Face.photographPlaying({
      ...VISIT,
      prop: "camera",
      target: world(0.5, 1.4, 2),
    });

    assert.equal(phone.law.policy?.decisive, "atSheet");
    assert.equal(selfie.law.policy?.decisive, "atCamera");
    assert.equal(lipstick.law.policy?.decisive, "atMouth");
    assert.equal(nose.law.policy?.decisive, "atNose");
    assert.equal(lighter.law.policy?.decisive, "atFlame");
    assert.equal(camera.law.policy?.decisive, "atCamera");
    assert.ok(lighter.binding?.groups?.task?.every((op) => op.type !== "contact"));
    assert.equal(camera.presentation.prop, "camera");
    assert.equal(camera.presentation.other, "support");
    assert.ok(camera.binding?.groups?.task?.every((op) => op.type === "sided"));

    const bow = nose.binding?.groups?.task?.[0];
    assert.ok(bow?.type === "add");
    assert.deepEqual(bow.props.angles.head, [12, 0, 0]);

    for (const play of [phone, selfie, lipstick, nose, lighter, camera]) admit(play);
  });

  test("smoke uses the cited 1.6 to 2.1 s puff interval and fanSelf sweeps as often as authored", () => {
    const smoke = Face.smoke({
      approach: 0.5,
      recover: 0.5,
      hand: "right",
      target: world(0, 1.52, 0.14),
    });
    assert.equal(smoke.law.policy?.decisive, "atMouth");
    const puff = smoke.binding?.timing?.phases[2]?.length;
    assert.ok(typeof puff === "object" && puff.type === "between");
    assert.equal(puff.minimum, 1.6);
    assert.equal(puff.maximum, 2.1);

    const fan = Face.fanSelf({
      ...VISIT,
      hand: "right",
      target: world(-0.18, 1.52, 0.18),
      to: world(-0.22, 1.56, 0.22),
      strokes: 4,
      strokeSeconds: 1.5,
    });
    assert.equal(fan.law.policy?.decisive, "atFace");
    const reach = fan.binding?.groups?.task?.[0];
    assert.ok(reach?.type === "reachArm");
    const stroke = reach.props.stages[1];
    assert.ok(stroke?.type === "stroke");
    assert.equal(stroke.count, 4);

    admit(smoke);
    admit(fan);
  });
});
