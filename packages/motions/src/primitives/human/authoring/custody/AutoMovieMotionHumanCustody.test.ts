import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCustody as Custody } from "./AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting as Meeting } from "../group/AutoMovieMotionHumanMeeting";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

type Phase = "hold" | "pass";
type Instant = Phase | "start" | "end";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts",
  line: 18,
  column: 3,
};

const CLOCK: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[] = [
  { name: "hold", length: 1, fixed: true, event: false },
  { name: "pass", length: 3, fixed: true, event: false },
];

const HANDOVER: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
  { name: "reach", length: 1, fixed: true, event: false },
  { name: "contact", length: 1, fixed: true, event: false },
  { name: "release", length: 1, fixed: true, event: false },
];

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const WORLD: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};
const POSE: IAutoMovieRigidTransform = { position: { x: -0.2, y: 1, z: 0.3 }, rotation: IDENTITY };

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: operation.type,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: operation.type, name: "custody" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { custody: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanCustody", () => {
  test("transfer declares mount, other-hand and partner-hand custody transfers", () => {
    const mount = Custody.transfer<Instant>({
      prop: "arrow",
      to: { type: "mount", entity: "bow", site: "nock" },
      time: "pass",
    });
    const otherHand = Custody.transfer<Instant>({
      prop: "arrow",
      to: { type: "hand", side: "left" },
      time: "pass",
    });
    const partnerHand = Custody.transfer<Instant>({
      prop: "arrow",
      to: { type: "hand", subject: "b", side: "left" },
      time: "pass",
    });
    for (const op of [mount, otherHand, partnerHand]) {
      assert.equal(op.type, "custodyTransfer");
      assert.equal(op.props.prop, "arrow");
      admit(op, CLOCK);
    }
  });

  test("tool, prepareCarry and loose declare wielded sites, upright carry and own-line release", () => {
    const tool = Custody.tool({ prop: "chisel", tip: "edge", from: "grip" });
    assert.equal(tool.type, "custodyTool");
    assert.deepEqual(tool.props, { prop: "chisel", tip: "edge", from: "grip" });
    admit(tool, CLOCK);

    const carry = Custody.prepareCarry<Instant>({
      prop: "arrow",
      sides: ["right"],
      orientation: "upright",
      start: "hold",
      end: "pass",
    });
    assert.equal(carry.type, "custodyCarry");
    assert.equal(carry.props.orientation, "upright");
    admit(carry, CLOCK);

    const loose = Custody.loose<Instant>({
      prop: "arrow",
      side: "right",
      line: { type: "own", from: "nock", to: "tip" },
      speed: 40,
      time: "pass",
    });
    assert.equal(loose.type, "custodyLoose");
    assert.equal(loose.props.speed, 40);
    admit(loose, CLOCK);
  });

  test("place, move, prepareLaunch and regrip bind prop placement, keyed paths, launch velocity and twist", () => {
    const place = Custody.place<Instant>({
      prop: "tool",
      side: "right",
      target: { type: "mount", entity: "rack", site: "hook" },
      setback: 0.05,
      start: "hold",
      time: "pass",
      end: "end",
    });
    assert.equal(place.type, "custodyPlace");
    admit(place, CLOCK);

    const move = Custody.move<Instant>({
      prop: "tool",
      lead: "right",
      frame: WORLD,
      path: [
        { time: "hold", pose: POSE },
        { time: "pass", pose: { ...POSE, position: { x: -0.2, y: 1.1, z: 0.35 } } },
      ],
    });
    assert.equal(move.type, "custodyMove");
    assert.equal(move.props.path.length, 2);
    admit(move, CLOCK);

    const launch = Custody.prepareLaunch<Instant>({
      prop: "tool",
      sides: ["right"],
      time: "pass",
      aim: { type: "velocity", velocity: { x: 0, y: 2, z: 3 } },
    });
    assert.equal(launch.type, "custodyLaunch");
    admit(launch, CLOCK);

    const regrip = Custody.regrip<Instant>({
      prop: "tool",
      side: "right",
      move: { type: "twist", axis: "tip", angle: 60 },
      start: "hold",
      end: "pass",
    });
    assert.equal(regrip.type, "custodyRegrip");
    admit(regrip, CLOCK);
  });

  test("give, receive, juggle, cradle, push, share and strike declare their custody operations", () => {
    const meeting = Meeting.share({
      kind: "handover",
      prop: "tool",
      width: 0.08,
      dwell: 0.2,
      roles: [
        { name: "giver", subject: "a", side: "right" },
        { name: "receiver", subject: "b", side: "right" },
      ],
    });
    const give = Custody.give<string>({
      prop: "tool",
      side: "right",
      meeting,
      outcome: "transfer",
      time: "contact",
      release: "release",
    });
    const receive = Custody.receive<string>({
      prop: "tool",
      site: "tip",
      side: "right",
      meeting,
      outcome: "transfer",
      time: "contact",
      release: "release",
    });
    admit(give, HANDOVER);
    admit(receive, HANDOVER);

    const juggle = Custody.juggle<Instant>({
      pattern: "31",
      height: 0.5,
      dwell: 0.75,
      throws: 4,
      props: ["ballRight", "ballLeft"],
      lead: "right",
      start: "pass",
      drops: [4],
    });
    const cradle = Custody.cradle<Instant>({
      prop: "infant",
      crook: "left",
      time: "pass",
      sway: { amplitude: 0.04, period: 2 },
    });
    const push = Custody.push<string>({
      carrier: "carrier",
      handles: [{ side: "right", site: "right" }],
      direction: "push",
      resistance: { type: "force", newtons: 0 },
      set: "start",
      start: "contact",
      end: "release",
      release: "end",
      path: [
        { time: "contact", pose: POSE },
        { time: "release", pose: { ...POSE, position: { ...POSE.position, z: POSE.position.z + 0.1 } } },
      ],
    });
    const share = Custody.share<string>({
      prop: "carrier",
      holders: [
        { side: "left", site: "left", start: "contact" },
        { side: "right", site: "right", start: "contact" },
      ],
      approach: "together",
      frame: WORLD,
      path: [
        { time: "contact", pose: POSE },
        { time: "release", pose: { ...POSE, position: { ...POSE.position, y: POSE.position.y + 0.1 } } },
      ],
    });
    const strike = Custody.strike<Instant>({
      prop: "ball",
      effector: { type: "hand", side: "right", surface: "palm" },
      time: "pass",
      aim: { type: "velocity", velocity: { x: 0, y: 3, z: 8 } },
    });
    admit(juggle, CLOCK);
    admit(cradle, CLOCK);
    admit(push, HANDOVER);
    admit(share, HANDOVER);
    admit(strike, CLOCK);
  });

  test("holdsProp and freeHand bind a hand's operation to what it holds at the entry", () => {
    const carry = Custody.prepareCarry<Instant>({
      prop: "arrow", sides: ["left"], orientation: "upright", start: "hold", end: "pass",
    });
    const alone = Custody.holdsProp<Instant>({ side: "left", prop: "arrow", operation: carry });
    assert.deepEqual(alone, { type: "holdsProp", side: "left", prop: "arrow", operation: carry });
    admit(alone, CLOCK);

    const tool = Custody.tool({ prop: "chisel", tip: "edge", from: "grip" });
    const either = Custody.holdsProp<Instant>({ side: "left", prop: "arrow", operation: carry, otherwise: tool });
    assert.equal(either.otherwise, tool);
    admit(either, CLOCK);

    const free = Custody.freeHand<Instant>("right", tool);
    assert.deepEqual(free, { type: "freeHand", side: "right", operation: tool });
    admit(free, CLOCK);
  });

  test("moveHeld and withdraw name the prop, its holder or carrier and the instants of the movement", () => {
    const path = [
      { time: "hold", pose: POSE },
      { time: "pass", pose: { ...POSE, position: { x: -0.2, y: 1.1, z: 0.35 } } },
    ] as const;
    const moved = Custody.moveHeld<Instant>({ performer: "a", prop: "arrow", axis: "prop" }, { frame: WORLD, path });
    assert.deepEqual(moved, {
      type: "moveHeld",
      held: { performer: "a", prop: "arrow", axis: "prop" },
      props: { frame: WORLD, path },
    });
    admit(moved, CLOCK);

    const drawn = Custody.withdraw<Instant>({
      prop: "sword",
      hand: "right",
      from: { prop: "scabbard", aperture: "mouth", point: "tip", slider: "blade", slide: "bore" },
      start: "hold",
      end: "pass",
    });
    assert.equal(drawn.type, "withdraw");
    assert.equal(drawn.props.from.prop, "scabbard");
    assert.deepEqual([drawn.props.start, drawn.props.end], ["hold", "pass"]);
    admit(drawn, CLOCK);
  });
});
