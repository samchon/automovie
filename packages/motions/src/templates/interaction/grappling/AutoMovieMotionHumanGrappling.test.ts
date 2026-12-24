import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGrappling as Grappling } from "./AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanHostage as Hostage } from "./AutoMovieMotionHumanHostage";

const timing = { approach: 0.5, hold: 1, withdraw: 0.4 };
const defender = { performer: "a", action: "take" };
const armed = { performer: "b", action: "yield" };

test("only the accepted disarm publishes one transfer at the end of the wrist hold", () => {
  const compiler = motionSession();
  for (const outcome of ["taken", "denied"] as const) {
    const props: Hostage.IDisarm = {
      ...timing, defender, armed, weapon: "prop", handle: "handle", outcome,
      hand: "right", armedHand: "left", wrist: "wristLeft", forearm: "forearmLeft",
    };
    const plays = [Hostage.disarm(props), Hostage.yieldWeapon(props)];
    for (const play of plays) {
      const row = play.role === "defender" ? defender : armed;
      const [action] = AutoMovieMotionHumanChain.subject(row.performer).play({
        ...play, id: row.action,
        location: here(),
      }).actions;
      assert.ok(action?.program.type === "program");
      const result = compiler.motion.author.program(action.program);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
    }
    for (const play of plays) {
      const clock = play.law.timing;
      assert.ok(clock.type === "agreed");
      assert.equal(clock.roles.defender?.props.names?.taken, undefined);
      assert.equal(clock.roles.armed?.props.names?.taken, outcome === "taken" ? "released" : undefined);
    }
    const parts = plays.flatMap((play) => play.binding?.groups?.contact ?? []);
    const transfers = parts.filter((part) => part.type === "custodyTransfer");
    assert.equal(transfers.length, outcome === "taken" ? 1 : 0);
    const link = parts[0];
    assert.ok(link?.type === "meetingLink");
    assert.equal(link.props.end, outcome);
    if (outcome === "taken") {
      assert.equal(transfers[0]?.props.time, link.props.end);
      assert.deepEqual(transfers[0]?.props.to, { type: "hand", side: "right", subject: "a" });
    }
  }
});

test("a denied cue carries no contact while a clinch follows both sites", () => {
  const cue = Grappling.grapple({
    ...timing, blocking: { type: "denied" }, role: "a",
    participants: [{ ...defender, role: "a" }, { ...armed, role: "b" }],
  });
  assert.deepEqual(cue.binding?.groups?.contact, []);
  const play = Grappling.headlock({ ...timing, partner: "b", side: "left", neck: "neck", backOfHead: "back" });
  const link = play.binding?.groups?.contact?.[0];
  assert.ok(link?.type === "meetingLink");
  assert.deepEqual(link.props.holds.map((hold) => hold.on.site), ["neck", "back"]);
  assert.equal(link.props.start, "ready");
  assert.equal(link.props.end, "relax");
});

test("a hand that pulls hair closes on it and stays while the head is drawn", () => {
  const target = { type: "site", entity: "b", site: "crown" } as const;
  const pull = Grappling.hairPull({ ...timing, side: "left", target });
  const [arm, digits] = pull.binding?.groups?.contact ?? [];
  assert.ok(arm?.type === "reachArm" && digits?.type === "handClose");
  assert.equal(arm.props.stages.length, 1);
  const [stage] = arm.props.stages;
  assert.ok(stage?.type === "goal");
  assert.equal(stage.goal.track, "live");
  assert.deepEqual([digits.props.side, digits.props.target, digits.props.start, digits.props.end], ["left", target, "ready", "relax"]);

  const pulled = Grappling.hairPulled({ ...timing, draw: 0.4, point: "crown", to: target });
  const clock = pulled.binding?.timing;
  assert.ok(clock && "phases" in clock);
  assert.deepEqual(clock.phases.map(({ name, length }) => [name, length]), [
    ["approach", 0.5], ["ready", 0.4], ["drawn", 0.6], ["relax", 0.4],
  ]);
});
