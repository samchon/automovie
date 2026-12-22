import { nclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanExpression as Expression } from "./AutoMovieMotionHumanExpression";

const location = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.voice.test.ts",
  line: 54, column: 10,
};

const VOCAL_ROWS = [
  {
    params: { kind: "scream" },
    voice: 0.125,
    recover: 1,
    end: 1.375,
    jaw: 29,
    head: -10,
  },
  {
    params: { kind: "shout" },
    voice: 0.25,
    recover: 0.625,
    end: 1,
    jaw: 18,
    head: 4,
  },
  {
    params: { kind: "shout", hold: 0 },
    voice: 0.25,
    recover: 0.25,
    end: 0.625,
    jaw: 18,
    head: 4,
  },
] as const;

function prepare(play: IAutoMovieMotionHumanPlay) {
  return motionSession().motion.author.prepare({
    type: "performance", location, id: "voice",
    performers: [humanPerformer(location, "a", [play])],
  }, { keypoints: ["a"] });
}

for (const { params, voice, recover, end, jaw, head } of VOCAL_ROWS) {
  test(`${params.kind} holds its voiced pose for ${recover - voice} seconds`, () => {
    const angles = { jaw: [jaw, 0, 0], head: [head, 0, 0] } as const;
    const play = Expression.vocalize({
      kind: params.kind, approach: voice, hold: recover - voice, recover: end - recover, angles,
    });
    const result = prepare(play);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const reader = result.value;
    const action = reader.actions[0]!;
    assert.equal(action.decisive, voice);
    for (const [name, second] of [["voice", voice], ["recover", recover]] as const)
      assert.deepEqual(action.events.filter((event) => event.name === name).map((event) => event.filmSecond), [second]);
    assert.equal(action.interval.end, end);
    for (const part of ["leftFoot", "rightFoot"])
      assert.ok(reader.contacts.some((contact) => contact.part === part && contact.kind === "plant" &&
        contact.support.kind === "ground" && contact.start === 0 && contact.end === end));
    assert.ok(!reader.contacts.some((contact) => contact.part === "leftHand" || contact.part === "rightHand"));
    const cuts = play.law.policy.interrupts;
    assert.deepEqual(Object.keys(cuts!), ["any"]);
    assert.equal(cuts!.any!.length, 1);
    const cut = cuts!.any![0]!;
    assert.deepEqual(cut.window, { start: "recover", end: 1 });
    assert.deepEqual([cut.kind, cut.entry, cut.blend], ["inertialize", 0, undefined]);
    const added = play.binding?.groups?.expression?.[0];
    assert.ok(added?.type === "add");
    assert.deepEqual(added.props.angles, angles);
    const bones = (at: number) => readPerformance(reader, at).performers[0]!.bones!;
    const rest = bones(0);
    for (const at of [voice, recover]) {
      const voiced = bones(at);
      for (const bone of ["jaw", "head"] as const) {
        const index = AutoMovieGeometryBoneIndex[bone];
        const radians = AutoMovieGeometryQuaternion.angle(rest[index]!.localRotation, voiced[index]!.localRotation);
        assert.ok(nclose(radians * 180 / Math.PI, Math.abs(angles[bone][0]), 1e-9), bone);
      }
    }
  });
}

test("a negative vocal hold refuses at the voiced phase", () => {
  const result = prepare(Expression.vocalize({
    kind: "shout", approach: 0.25, hold: -0.001, recover: 0.375,
    angles: { jaw: [18, 0, 0], head: [4, 0, 0] },
  }));
  assert.equal(result.success, false);
  assert.ok(result.errors.some((error) => error.kind === "parameter" && "producer" in error &&
    error.producer === "motion.phase" && error.segments.slice(-3).join(".") === "phases.1.length"), JSON.stringify(result.errors));
});
