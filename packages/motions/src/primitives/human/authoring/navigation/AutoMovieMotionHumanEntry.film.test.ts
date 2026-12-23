import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { socialActCase } from "../../../../executable/cases/internal/socialActCase";
import { here } from "../../../../internal/test/here";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { heldPose, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFoot as Foot } from "../foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase as Base } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry as Entry } from "./AutoMovieMotionHumanEntry";

const session = motionSession.file();
const location = here();

/** Somebody with an infant on the left arm, or with empty hands, starts an act that asks for something. */
function entered(
  name: string,
  require: IAutoMovieMotionHumanBase.IEntryRequirement,
  { holding = false, partner = false, before }: { holding?: boolean; partner?: boolean; before?: IAutoMovieMotionHumanPlay } = {},
): string[] {
  return ["m-average", "f-small"].flatMap((body) => playHumanOperand.feature({
    name: `entry-${name}-${body}`, location,
    performers: [{ subject: "a", body }, ...(partner ? [{ subject: "b", body: "m-average", at: { x: 1, y: 0, z: 0 } }] : [])],
    ...(holding ? { props: [socialActCase.inHand("infant", AutoMovieArchetypeInfant.create({
      location, length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1,
    }), "left", "seat")] } : {}),
    composition: [
      (before === undefined
        ? AutoMovieMotionHumanChain.subject("a")
        : AutoMovieMotionHumanChain.subject("a").play({ id: "before", location, ...before })
      ).play({
        id: "act", location, ...heldPose("hold", 0.5),
        law: { type: "human", timing: { type: "input" }, base: Base.entered({ require }), parts: [], policy: {} },
      }),
      ...(partner ? [AutoMovieMotionHumanChain.subject("b").play({ id: "act", location, ...heldPose("hold", 0.5) })] : []),
    ],
    promises: [{ type: "end", subject: "a", base: "standing" }],
  }, session));
}

/** The act is refused on each of the two bodies. */
function refused(...props: Parameters<typeof entered>): void {
  assert.ok(entered(...props).length >= 2, props[0]);
}

test("an act starts from the postures it lists and from no other", () => {
  assert.deepEqual(entered("base", Entry.base(["standing"])), []);
  assert.deepEqual(entered("base-of-two", Entry.base(["seated", "standing"])), []);
  refused("base-other", Entry.base(["seated"]));
});

test("a prop asked for has to be in the hand that is named", () => {
  assert.deepEqual(entered("held", Entry.held({ prop: "infant", side: "left" }), { holding: true }), []);
  assert.deepEqual(entered("held-in-either", Entry.held({ prop: "infant" }), { holding: true }), []);
  refused("held-in-the-other", Entry.held({ prop: "infant", side: "right" }), { holding: true });
  refused("not-held", Entry.held({ prop: "infant" }));
});

test("a hand asked to be free holds nothing", () => {
  assert.deepEqual(entered("free", Entry.free(["left", "right"])), []);
  assert.deepEqual(entered("free-other", Entry.free(["right"]), { holding: true }), []);
  refused("free-taken", Entry.free(["left"]), { holding: true });
});

test("a partner asked for has to be on the stage", () => {
  assert.deepEqual(entered("partner", Entry.partner({ partner: "b" }), { partner: true }), []);
  refused("no-partner", Entry.partner({ partner: "b" }));
});

test("feet asked to bear stand on the floor", () => {
  assert.deepEqual(entered("planted", Entry.planted()), []);
  assert.deepEqual(entered("planted-left", Entry.planted(["left"])), []);
  // The act before leaves the body on its right foot alone.
  const before = humanBasePlay(Base.support<string>({
    contacts: [{ ...Foot.entryContact("right"), start: "start", end: "end" }], balance: "free", ends: "standing",
  }), [{ name: "borne", length: 0.5, fixed: true }]);
  assert.deepEqual(entered("on-the-right", Entry.planted(["right"]), { before }), []);
  refused("off-the-left", Entry.planted(["left"]), { before });
});
