import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt, actingDuring, actingEvent } from "../../executable/cases/feature/actingCase";
import { socialActCase } from "../../executable/cases/internal/socialActCase";
import { supportedPlay } from "../../internal/play/supportedPlay";
import { here } from "../../internal/test/here";
import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanMechanism } from "../human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanChain } from "../human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAffordance } from "./AutoMovieMotionHumanAffordance";

const location = here();

/** openDoor reaches the door's handle, closes on it and keeps it through the hold. */
test("openDoor declares a handle grip on the door and admits the program through the compiler", (): void => {
  const compiler = motionSession();
  const door = AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", id: "door", location }, 1);
  const compiledDoor = compiler.model.compile(door);
  if (!compiledDoor.success) assert.fail(JSON.stringify(compiledDoor.errors));

  const play = AutoMovieMotionHumanAffordance.openDoor({
    door: "door",
    handle: "pull",
    duration: 2.5,
    hand: "right",
  });
  assert.equal(play.law.policy?.decisive, "held");
  const handle = play.binding?.operands?.handle;
  assert.ok(handle?.type === "gripOn");
  assert.equal(handle.props.take, false);
  assert.equal(handle.props.side, "right");
  assert.deepEqual(handle.props.target, { type: "site", entity: "door", site: "pull" });
  assert.deepEqual(play.binding?.timing?.phases[1], {
    name: "held",
    length: { type: "at", time: 2.5 },
  });
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const program = compiler.motion.author.program(action.program);
  if (!program.success) assert.fail(JSON.stringify(program.errors));
});

/** The hand is on the handle for the whole hold, while the scene swings the leaf by so many degrees. */
test.each([
  ["m-average", 0], ["m-average", 12], ["f-small", 12],
] as const)("the hand of %s takes the handle and goes with a leaf that swings %i degrees", (body, degrees): void => {
  const { at, fixture } = socialActCase;
  const swinging = AutoMovieMotionHumanMechanism.drive<"wait" | "open" | "still" | "start" | "end">({
    prop: "door", articulation: "hinge",
    keys: [{ time: "start", travel: 0 }, { time: "open", travel: 0 }, { time: "still", travel: degrees }, { time: "end", travel: degrees }],
  });
  const pull = { type: "site", prop: "door", site: "pull" } as const;
  assert.deepEqual(playHumanOperand.feature({
    name: `follow-leaf-${body}-${degrees}`, location,
    // Another person, who stands aside, swings the leaf as the scene would.
    performers: [{ subject: "a", body }, { subject: "b", body: "m-average", at: { x: 3, y: 0, z: 0 } }],
    props: [fixture("door", AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", id: "door", location }, 1), at(-0.55, 0, 0.55, 180))],
    composition: [
      AutoMovieMotionHumanChain.subject("b").play({
        ...supportedPlay({
          name: "swing", decisive: "open", base: { type: "entered", props: {} }, work: [swinging],
          phases: [{ name: "wait", length: 1.2 }, { name: "open", length: 0.8 }, { name: "still", length: 0.5 }],
        }), id: "leaf", location,
      }),
      AutoMovieMotionHumanChain.subject("a").play({
        ...AutoMovieMotionHumanAffordance.openDoor({ door: "door", handle: "pull", hand: "right", duration: 2.5, reach: 0.9 }), id: "act", location,
      }),
    ],
    promises: [
      { type: "last", from: actingEvent("start"), to: actingEvent("held"), minimum: 0.9 - 1e-6, maximum: 0.9 + 1e-6 },
      { type: "meet", a: { type: "socket", socket: "gripRight" }, b: pull, during: actingDuring("held", "end") },
      // The leaf is most of a metre wide, so the handle goes some centimetres for each few degrees.
      { type: "travel", point: pull, from: actingEvent("start"), to: actingEvent("end"), minimum: degrees * 0.01, maximum: degrees * 0.02 },
      // Nothing is taken: the hand holds, and the door stays the scene's.
      { type: "contact", part: "rightHand", open: true, during: actingAt("held", "end") },
    ],
  }), []);
});

test("followHandle takes any handle by either hand, and openDoor is its form for a door", (): void => {
  const target = { type: "site", entity: "door", site: "pull" } as const;
  const door = AutoMovieMotionHumanAffordance.openDoor({ door: "door", handle: "pull", hand: "right", duration: 2.5, reach: 0.4 });
  assert.deepEqual(door, AutoMovieMotionHumanAffordance.followHandle({ name: "openDoor", target, side: "right", duration: 2.5, reach: 0.4 }));
  const rail = AutoMovieMotionHumanAffordance.followHandle({ target: { type: "site", entity: "cart", site: "rail" }, side: "left", duration: 2, reach: 0.4 });
  assert.equal(rail.name, "followHandle");
  const grip = rail.binding?.operands?.handle;
  assert.ok(grip?.type === "gripOn");
  assert.deepEqual([grip.props.side, grip.props.target], ["left", { type: "site", entity: "cart", site: "rail" }]);
  // Any act may cut in, whatever it is called.
  assert.deepEqual(Object.keys(rail.law.policy?.interrupts ?? {}), ["any"]);
});
