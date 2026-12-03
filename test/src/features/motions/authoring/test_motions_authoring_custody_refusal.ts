import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Each custody command refuses, before it plans any motion, a prop its hand
 * does not hold and a request its own rules exclude, with the kind and axis its
 * documentation names.
 *
 * Scenarios, on an m-average performer holding a cup in the right hand, over
 * a reach's phases (approach 0.6 s, hold 0.5 s, release 0.4 s):
 *
 * 1. `place` by the left hand, which holds nothing, is refused `affordance` on
 *    `prop`.
 * 2. `place` to rest with a bond is refused `parameter` on `bond`: only a worn
 *    prop keeps a tie.
 * 3. `give` by the left hand is refused `affordance` on `prop`.
 * 4. `give` whose release falls 0.05 s after the meeting's contact, less than the
 *    `handover.overlap` default, is refused `parameter` on `phases`.
 * 5. `give` on a meeting this performer plays no role in is refused `participant`
 *    on `meeting`.
 * 6. `move` with no key is refused `parameter` on `path`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation One scenario per documented refusal reachable before motion is planned.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each owner member and reads the refusal's kind and axis.
 * @evidence contracts/development/testing.md#independent-expectations The overlap case puts the release 0.05 s after the contact, below the 0.1 s overlap the defaults state; the kinds and axes are the JSDoc's.
 */
export async function test_motions_authoring_custody_refusal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.02, y: 0.03, z: 0.05 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [cup()], holds: { right: "cup" }, carried: { right: carried } },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const rest = {
    type: "rest" as const,
    on: {
      type: "world" as const,
      transform: {
        position: { x: 0, y: 0.9, z: 0.4 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  };

  refused("place left", "affordance", "prop", (): void => {
    AutoMovieMotionHumanCustody.place(context, {
      phases,
      prop: "cup",
      side: "left",
      target: rest,
      start: "start",
      time: "contact",
      end: "end",
    });
  });
  refused("place rest bond", "parameter", "bond", (): void => {
    AutoMovieMotionHumanCustody.place(context, {
      phases,
      prop: "cup",
      side: "right",
      target: rest,
      bond: { to: { type: "link", link: "leftHand" }, length: 0.3 },
      start: "start",
      time: "contact",
      end: "end",
    });
  });
  refused("give left", "affordance", "prop", (): void => {
    AutoMovieMotionHumanCustody.give(context, {
      phases,
      side: "left",
      meeting: meeting("a", phases.time("contact")),
    });
  });
  refused("give before the overlap", "parameter", "phases", (): void => {
    AutoMovieMotionHumanCustody.give(context, {
      phases,
      side: "right",
      meeting: meeting("a", phases.time("release") - 0.05),
    });
  });
  refused("give without a role", "participant", "meeting", (): void => {
    AutoMovieMotionHumanCustody.give(context, {
      phases,
      side: "right",
      meeting: meeting("someone else", phases.time("contact")),
    });
  });
  refused("move without keys", "parameter", "path", (): void => {
    AutoMovieMotionHumanCustody.move(context, {
      phases,
      prop: "cup",
      path: [],
      frame: { type: "root" },
      lead: "right",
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
 * A hand-over meeting whose giver role is played by `giver`, its contact at
 * `at` seconds.
 */
function meeting(
  giver: string,
  at: number,
): IAutoMovieMotionHumanMeeting.IShared {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0.45 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  return {
    meeting: {
      kind: "handover",
      frame: { origin: { x: 0, y: 0, z: 0.45 }, yaw: 0 },
      contacts: { giver: frame.position },
      instants: { ready: at, stroke: at, relax: at + 0.5 },
      roles: [{ name: "giver", subject: giver }],
      solid: true,
    },
    frames: { giver: frame },
    time: at,
  };
}

/*
 * A cup at the origin.
 */
function cup(): IAutoMovieMotionHumanProp {
  return {
    subject: "cup",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
  };
}
