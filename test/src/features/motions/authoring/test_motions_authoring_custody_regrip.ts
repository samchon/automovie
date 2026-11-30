import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A regrip twists a held key with the hand about the key's own axis, or moves a
 * held prop in a still hand, over its window, and refuses a turn past the
 * forearm's arc.
 *
 * On an m-average performer holding a key in the right hand, the key's `axis`
 * site 0.1 m along the key's +Z, its +X the key's, and no shapes (so the pivot
 * is the site's own point), over a reach's phases (approach 0.4 s, hold 0.6 s,
 * release 0.4 s) from `contact` to `release`:
 *
 * 1. A twist of 90 degrees puts a primitive on `rightArm` from `contact` to the
 *    action's end; at `contact` its goal is the hand as it entered.
 * 2. At `release` and after, the goal's rotation is the entry hand's turned 90
 *    degrees about the site's +X as the held key shows it, right-handed, and
 *    its wrist point has turned about the pivot by the same turn.
 * 3. Midway between, the turn is 45 degrees (minimum-jerk at one half).
 * 4. A grip window on the key runs through the action without claiming the
 *    hand's channel, and the hold continues from the action's end.
 * 5. A twist of 170 degrees is refused `reach` on `move.angle`; a window from
 *    `release` to `contact` is refused `parameter` on `to`.
 * 6. A shift to a site of another entity is refused `affordance` on `move.site`; a
 *    roll on a site with no radius is refused `parameter` on `move.site`.
 * 7. A pass by a `bow` site placed on the right hand's grip socket, within half
 *    the hand's length of it, is refused `affordance` on `move.site`; a pass
 *    whose grip closes at `end`, leaving no time for the overlap, is refused
 *    `parameter` on `to`; a pass to a left hand that holds a cup is refused
 *    `affordance` on `side`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the twist's ends and midpoint, the claims and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds regrip parts through the owner and writes the arm primitive at chosen seconds.
 * @evidence contracts/development/testing.md#independent-expectations The expected rotation is the entry hand bone's rotation premultiplied by an axis-angle turn about +X; the expected wrist is the pivot plus the turned offset; the midpoint weight of minimum-jerk is one half.
 */
export async function test_motions_authoring_custody_regrip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key()],
      holds: { right: "key" },
      carried: {
        right: {
          position: { x: 0, y: 0.02, z: 0.03 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.4, hold: 0.6, release: 0.4 },
  );
  const from: number = phases.at("contact");
  const to: number = phases.at("release");
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "twist", axis: "axis", angle: 90 },
      from: "contact",
      to: "release",
    });
  const arm = part.primitives.find((p) => p.channels[0] === "rightArm")!;
  TestValidator.predicate(
    "arm window",
    arm.from === from && arm.to === phases.duration,
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const hand: IAutoMovieResolvedBone = poseBones(body, context.entry.pose).get(
    "rightHand",
  )!;
  // The held key rides the hand, so its site's line is read on its displayed
  // frame: the site's point and the frame's turned +X.
  const frame: IAutoMovieRigidTransform = context
    .prop("key")
    .frame(context.start);
  const axisPoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 0.1,
    }),
  );
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 1, y: 0, z: 0 },
  );
  function at(seconds: number): IAutoMovieHumanLimbGoal {
    return arm.write(entry, seconds).limbs.rightArm!;
  }
  function turned(degrees: number): IAutoMovieRigidTransform {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      direction,
      degrees,
    );
    return {
      rotation: AutoMovieEngineQuaternion.multiply(turn, hand.worldRotation),
      position: AutoMovieEngineVector3.add(
        axisPoint,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(hand.worldPosition, axisPoint),
        ),
      ),
    };
  }
  for (const [title, seconds, degrees] of [
    ["at contact", from, 0],
    ["midway", (from + to) / 2, 45],
    ["at release", to, 90],
    ["after", phases.duration, 90],
  ] as const) {
    const goal: IAutoMovieHumanLimbGoal = at(seconds);
    const expected = turned(degrees);
    TestValidator.predicate(
      `${title} rotation`,
      qclose(goal.rotation!, expected.rotation, 1e-9),
    );
    TestValidator.predicate(
      `${title} wrist`,
      vclose(goal.point, expected.position, 1e-9),
    );
  }
  const window = part.contacts![0]!;
  TestValidator.predicate(
    "the grip window runs through the action and the hand's channel stays free",
    part.primitives.every((p) => !p.channels.includes("rightHand")) &&
      window.part === "rightHand" &&
      window.kind === "grip" &&
      window.from === 0 &&
      window.to === 1,
  );
  const hold = part.attachments[0]!;
  TestValidator.predicate(
    "hold from the end",
    hold.type === "hold" && hold.from === 1,
  );

  refused("past the arc", "reach", "move.angle", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "twist", axis: "axis", angle: 170 },
      from: "contact",
      to: "release",
    });
  });
  refused("backward window", "parameter", "to", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "twist", axis: "axis", angle: 30 },
      from: "release",
      to: "contact",
    });
  });
  refused("another entity's site", "affordance", "move.site", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: {
        type: "shift",
        site: { type: "site", entity: "lock", site: "bow" },
      },
      from: "contact",
      to: "release",
    });
  });
  // A key whose `bow` site sits on the right hand's grip socket: the offset the
  // hold stored is the key's origin from the socket in the hand's axes, and the
  // key turns with the hand, so the site at minus that offset is the socket.
  const offset: IAutoMovieVector3 = AutoMovieMotionHumanCustody.held(context, {
    prop: "key",
    seconds: 0,
  })!.offset.position;
  const gripped: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key({ x: -offset.x, y: -offset.y, z: -offset.z })],
      holds: { right: "key" },
      carried: {
        right: {
          position: { x: 0, y: 0.02, z: 0.03 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  );
  refused("pass by the held site", "affordance", "move.site", (): void => {
    AutoMovieMotionHumanCustody.regrip(gripped, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "bow" } },
      from: "contact",
      to: "release",
    });
  });
  refused("pass outlasting the act", "parameter", "to", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "axis" } },
      from: "contact",
      to: "end",
    });
  });
  const busy: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [key(), { ...key(), subject: "cup" }],
      holds: { right: "key", left: "cup" },
      carried: {
        right: {
          position: { x: 0, y: 0.02, z: 0.03 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        left: {
          position: { x: 0, y: 0.02, z: 0.03 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  );
  refused("pass to a busy hand", "affordance", "side", (): void => {
    AutoMovieMotionHumanCustody.regrip(busy, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "pass", site: { type: "site", site: "axis" } },
      from: "contact",
      to: "release",
    });
  });
  refused("roll with no radius", "parameter", "move.site", (): void => {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "key",
      side: "right",
      move: { type: "roll", site: { type: "site", site: "axis" } },
      from: "contact",
      to: "release",
    });
  });
}

/*
 * Assert a call refuses with a kind on an axis.
 */
function refused(
  title: string,
  kind: IAutoMovieMotionHumanRefusal["kind"],
  axis: string,
  call: () => void,
): void {
  try {
    call();
  } catch (error) {
    TestValidator.predicate(
      `${title}: ${kind} on ${axis}`,
      error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === kind &&
        error.axis === axis,
    );
    return;
  }
  throw new Error(`${title}: no refusal`);
}

/*
 * A key: its `axis` site 0.1 m along its +Z, with the key's own axes.
 */
function key(
  bow: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieMotionHumanProp {
  return {
    subject: "key",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      testAffordance("axis", "handle", { x: 0, y: 0, z: 0.1 }),
      testAffordance("bow", "handle", bow),
    ],
  };
}
