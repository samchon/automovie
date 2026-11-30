import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A carry keeps a held prop in its hand over a window, claims that hand's
 * digits, and, kept upright, turns a goal-led hand the least about its grip so
 * the prop's own up meets the world's.
 *
 * On an m-average performer holding a tray in the right hand at an offset
 * tilted 25 degrees about the hand's X, over a reach's phases (approach 0.6 s,
 * hold 0.5 s, release 0.4 s) carried from `approach` to `release`:
 *
 * 1. The part holds one primitive on `rightHand` over exactly the window, with a
 *    grip window on the tray at the window's shares of the action.
 * 2. It leaves one hold on the right hand from the window's opening share.
 * 3. Turned with the hand it has no modifier; kept upright it has one
 *    `contact`-stage modifier on `rightArm` over the window.
 * 4. Writing that modifier on a posture whose right arm is led by a goal tilted 40
 *    degrees about Z turns the hand so the tray's +Y is the world's +Y, and
 *    keeps the grip socket's world point.
 * 5. The turn is the least: the tray's rotation becomes the twist about the
 *    world's up of the rotation it had (the swing-twist split), so the tray
 *    keeps its yaw.
 * 6. An arm with no goal is left as it is.
 * 7. A carry by the left hand, which holds nothing, is refused on `prop`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the claim, the windows, the hold, both orientations, the least turn and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds carry parts through the owner and writes its modifier on synthetic postures.
 * @evidence contracts/development/testing.md#independent-expectations The tray's world rotation is the hand's times the stored offset, computed by hand; the socket point is the goal's wrist plus the hand-rotated grip offset of the body's socket table.
 */
export async function test_motions_authoring_custody_carry(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.02, y: 0.03, z: 0.05 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 25),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [tray()], holds: { right: "tray" }, carried: { right: carried } },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const from: number = phases.at("approach");
  const to: number = phases.at("release");
  const props: IAutoMovieMotionHumanCustody.ICarry = {
    phases,
    prop: "tray",
    sides: ["right"],
    from: "approach",
    to: "release",
  };

  const turned: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanCustody.carry(context, props);
  TestValidator.equals("one primitive", turned.primitives.length, 1);
  const primitive = turned.primitives[0]!;
  TestValidator.equals("hand claimed", primitive.channels, ["rightHand"]);
  TestValidator.predicate(
    "window",
    nclose(primitive.from, from) && nclose(primitive.to, to),
  );
  const window = primitive.contacts![0]!;
  TestValidator.equals(
    "grip on tray",
    [window.kind, window.support],
    ["grip", { kind: "prop", subject: "tray" }],
  );
  TestValidator.predicate(
    "grip shares",
    nclose(window.from, from / phases.duration) &&
      nclose(window.to, to / phases.duration),
  );
  TestValidator.equals("one hold", turned.attachments.length, 1);
  const hold = turned.attachments[0]!;
  TestValidator.predicate(
    "hold from the window",
    hold.type === "hold" &&
      hold.side === "right" &&
      nclose(hold.from, from / phases.duration),
  );
  TestValidator.equals("no modifier", turned.modifiers.length, 0);

  const upright: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanCustody.carry(context, {
      ...props,
      orientation: "upright",
    });
  TestValidator.equals("one modifier", upright.modifiers.length, 1);
  const modifier: IAutoMovieMotionHumanModifier = upright.modifiers[0]!;
  TestValidator.equals(
    "contact stage on the arm",
    [modifier.stage, modifier.channels],
    ["contact", ["rightArm"]],
  );
  TestValidator.predicate(
    "modifier window",
    nclose(modifier.influence.from, from) && nclose(modifier.influence.to, to),
  );

  const offset: IAutoMovieQuaternion = AutoMovieMotionHumanCustody.held(
    context,
    {
      prop: "tray",
      seconds: 0,
    },
  )!.offset.rotation;
  const socket: IAutoMovieVector3 = HumanHand.offset(
    body,
    "right",
    "grip",
  ).point;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0.25, y: 1.1, z: 0.35 },
    bend: { x: 0.4, y: 0.9, z: 0.1 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 40),
  };
  const led: IAutoMovieMotionHumanPosture = {
    ...entry,
    limbs: { ...entry.limbs, rightArm: goal },
  };
  const written: IAutoMovieMotionHumanPosture = modifier.write({
    posture: led,
    seconds: (from + to) / 2,
    before: (): IAutoMovieMotionHumanPosture => led,
  });
  const fixed: IAutoMovieHumanLimbGoal = written.limbs.rightArm!;
  const prop: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    fixed.rotation!,
    offset,
  );
  TestValidator.predicate(
    "tray up is world up",
    vclose(
      AutoMovieEngineQuaternion.rotateVector(prop, { x: 0, y: 1, z: 0 }),
      { x: 0, y: 1, z: 0 },
      1e-9,
    ),
  );
  TestValidator.predicate(
    "socket kept",
    vclose(
      AutoMovieEngineVector3.add(
        fixed.point,
        AutoMovieEngineQuaternion.rotateVector(fixed.rotation!, socket),
      ),
      AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation!, socket),
      ),
      1e-9,
    ),
  );
  const before: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    goal.rotation!,
    offset,
  );
  TestValidator.predicate(
    "twist kept",
    qclose(
      prop,
      AutoMovieEngineQuaternion.normalize({
        x: 0,
        y: before.y,
        z: 0,
        w: before.w,
      }),
      1e-9,
    ),
  );

  const free: IAutoMovieMotionHumanPosture = modifier.write({
    posture: entry,
    seconds: (from + to) / 2,
    before: (): IAutoMovieMotionHumanPosture => entry,
  });
  TestValidator.predicate(
    "no goal untouched",
    entry.limbs.rightArm === undefined
      ? free.limbs.rightArm === undefined
      : qclose(free.limbs.rightArm.rotation!, entry.limbs.rightArm.rotation!),
  );

  TestValidator.error("left holds nothing", (): void => {
    AutoMovieMotionHumanCustody.carry(context, { ...props, sides: ["left"] });
  });
}

/*
 * A tray standing at the origin.
 */
function tray(): IAutoMovieMotionHumanProp {
  return {
    subject: "tray",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
  };
}
