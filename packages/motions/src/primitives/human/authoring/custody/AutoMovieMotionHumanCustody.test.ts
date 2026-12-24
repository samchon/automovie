import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archeryFeatures } from "../../../../executable/cases/feature/archeryFeatures";
import { careTaskFeatures } from "../../../../executable/cases/feature/careTaskFeatures";
import { carryingFeatures } from "../../../../executable/cases/feature/carryingFeatures";
import { collaborationFeatures } from "../../../../executable/cases/feature/collaborationFeatures";
import { custodyFeatures } from "../../../../executable/cases/feature/custodyFeatures";
import { exchangeFeatures } from "../../../../executable/cases/feature/exchangeFeatures";
import { fingerFeatures } from "../../../../executable/cases/feature/fingerFeatures";
import { handlingFeatures } from "../../../../executable/cases/feature/handlingFeatures";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { jugglingFeatures } from "../../../../executable/cases/feature/jugglingFeatures";
import { officeFeatures } from "../../../../executable/cases/feature/officeFeatures";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { pushPullFeatures } from "../../../../executable/cases/feature/pushPullFeatures";
import { releaseFeatures } from "../../../../executable/cases/feature/releaseFeatures";
import { struckBallFeatures } from "../../../../executable/cases/feature/struckBallFeatures";
import { throwFeatures } from "../../../../executable/cases/feature/throwFeatures";
import { THROW_CASE_BALL } from "../../../../executable/cases/THROW_CASE_BALL";
import { here } from "../../../../internal/test/here";
import { onUnlikePeople } from "../../../../internal/test/motions/onUnlikePeople";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanCustody as Custody } from "./AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting as Meeting } from "../group/AutoMovieMotionHumanMeeting";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

type Phase = "hold" | "pass";
type Instant = Phase | "start" | "end";

const location = here();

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

/** Where the free hand goes when the condition holds, and where it goes otherwise. */
const HELD: IAutoMovieVector3 = { x: 0.2, y: 0.95, z: 0.35 };
const EMPTY: IAutoMovieVector3 = { x: 0.1, y: 1.15, z: 0.35 };

/** The left palm comes to a level place at the last phase and stays there. */
function leftTo(position: IAutoMovieVector3) {
  return AutoMovieMotionHumanReach.arm<Instant>({
    side: "left",
    stages: [{
      type: "goal", start: "pass", end: "end",
      goal: {
        effector: { type: "hand", side: "left", surface: "palm" },
        target: { type: "world", transform: { position, rotation: IDENTITY } },
        align: "contact",
      },
    }],
  });
}

/** A person holds a ball in the right hand while one operation asks what a hand holds. */
function asked(
  name: string,
  body: string,
  operation: IAutoMovieMotionHumanOperand<Instant>,
  promise: IMotionFeaturePromise,
): IMotionFeatureCase {
  return {
    name: `${name}-${body}`,
    location,
    performers: [{ subject: "a", body }],
    props: [THROW_CASE_BALL],
    composition: playHumanOperand.compose({
      location,
      phases: [{ name: "hold", length: 0.8, event: true }, { name: "pass", length: 0.4, event: true }],
      declare: () => [
        Custody.prepareCarry<Instant>({ prop: THROW_CASE_BALL.id, sides: ["right"], start: "start", end: "end" }),
        operation,
      ],
    }),
    promises: [
      promise,
      {
        type: "contact", part: "rightHand", kind: "grip", with: THROW_CASE_BALL.id, open: true,
        during: { type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" } },
      },
    ],
  };
}

/** The left palm is at the place in the last phase. */
function arrives(point: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "world", point },
    during: { type: "between", from: { type: "event", subject: "a", event: "pass", action: "act" }, to: { type: "film", bound: "end" } },
  };
}

describe("AutoMovieMotionHumanCustody", () => {
  test("place sets a carton on its mark and lets go of it, with either hand of unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(handlingFeatures(), ["handling-put-down-right", "handling-put-down-left", "handling-put-down-turned"]));
  });

  test("prepareCarry keeps a load in both hands on the way of a walk, and moveHeld raises it and slides it by the hands that hold it, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(carryingFeatures(), ["carry-box", "carry-lift-two-hand", "carry-slide-on-surface"]));
  });

  test("move takes a held folder down to the desk and up again along its poses, both hands on it, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(officeFeatures(), ["office-jog-stack"]));
  });

  test("give and receive pass a bottle at a shared meeting, or leave it with the giver when the taker withdraws or declines, between unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(exchangeFeatures(), [
      "exchange-handover-bowed", "exchange-handover-withdrawn", "exchange-handover-declined",
    ]));
  });

  test("transfer gives an arrow to the string as it is nocked, and loose lets it go along its own line, by unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(archeryFeatures(), ["archery-nock", "archery-loose"]));
  });

  test("regrip turns a held pen without losing it, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(fingerFeatures(), ["finger-regrasp-twist"]));
  });

  test("share carries one table by four hands through a doorway and sets it down, with unlike leaders", () => {
    playHumanOperand.keeps(onUnlikePeople(collaborationFeatures(), ["collaboration-furniture-move"]));
  });

  test("push takes a load with it the asked way, and bears on one that stays, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(pushPullFeatures(), ["push-pull-push", "push-pull-pull", "push-pull-press"]));
  });

  test("cradle keeps an infant in the crook, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(careTaskFeatures(), ["care-hold-infant"]));
  });

  test("bend keeps a pole between its planted tip and the top hand, and refuses a plant farther than the pole is long, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(custodyFeatures(), ["custody-bend-pole", "custody-bend-pole-beyond-its-length"]));
  });

  test("prepareLaunch opens the hand on a ball that then falls, and throws it by a swing at the stated angle, on unlike people", () => {
    playHumanOperand.keeps([
      ...onUnlikePeople(releaseFeatures(), ["release-held-ball"]),
      ...onUnlikePeople(throwFeatures(), ["throw-own-swing"]),
    ]);
  });

  test("strike sends a ball away with the brow and with the instep at the stated speed, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(struckBallFeatures(), ["sport-header", "sport-kick-ball"]));
  });

  test("juggle throws and catches two balls in their pattern, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(jugglingFeatures(), ["juggling-two-balls-31"]));
  });

  test("withdraw draws a knife out of its sheath along the opening, on unlike people", () => {
    playHumanOperand.keeps(onUnlikePeople(handlingFeatures(), ["handling-draw-from-carrier"]));
  });

  test("holdsProp plays its first operation for the hand that holds the prop and the second one for the hand that does not, on unlike people", () => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => ([["right", HELD], ["left", EMPTY]] as const).map(([side, place]) =>
      asked(
        `custody-holds-prop-${side}`, body,
        Custody.holdsProp<Instant>({ side, prop: THROW_CASE_BALL.id, operation: leftTo(HELD), otherwise: leftTo(EMPTY) }),
        arrives(place),
      ))));
  });

  test("freeHand plays its operation for an empty hand and leaves it out for a full one, on unlike people", () => {
    const still: IMotionFeaturePromise = {
      type: "travel", point: { type: "region", region: "palmLeft" },
      from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, maximum: 0.005,
    };
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => ([["left", arrives(HELD)], ["right", still]] as const).map(
      ([side, promise]: readonly [AutoMovieHumanSide, IMotionFeaturePromise]) =>
        asked(`custody-free-hand-${side}`, body, Custody.freeHand<Instant>(side, leftTo(HELD)), promise),
    )));
  });

  test("moveHeld is refused for a prop that nobody holds", () => {
    const { held: _held, ...lying } = THROW_CASE_BALL;
    const film = playMotionFeatureCase(motionSession(), {
      name: "custody-move-held-by-nobody",
      location,
      performers: [{ subject: "a", body: UNLIKE_PEOPLE[0] }],
      props: [lying],
      promises: [],
      composition: playHumanOperand.compose({
        location,
        phases: [{ name: "hold", length: 0.4 }, { name: "pass", length: 0.4 }],
        declare: () => [Custody.moveHeld<Instant>(
          { performer: "a", prop: THROW_CASE_BALL.id, axis: "prop" },
          { frame: WORLD, path: [{ time: "hold", pose: POSE }, { time: "pass", pose: POSE }] },
        )],
      }),
    });
    assert.deepEqual(
      film.success || film.errors.slice(0, 1).map((error) => "producer" in error ? [error.producer, error.kind] : [error.reason]),
      [["motion.custody", "reference"]],
    );
  });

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
