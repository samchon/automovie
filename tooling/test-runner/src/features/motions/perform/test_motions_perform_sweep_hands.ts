import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObjectFloorPlacement,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceBones,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import { actingPerformanceState } from "../../../support/motions/actingPerformanceState";
import { testAffordance } from "../../../support/motions/testAffordance";
import { launched as humanPropSweepHandsLaunched } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep-hands/launched";
import { until as humanPropSweepHandsUntil } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep-hands/until";
import { handbackSides as humanPropSweepHandsHandbackSides } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep-hands/handbackSides";
import { still as humanPropSweepHandsStill } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep-hands/still";
import { carriers as humanPropSweepHandsCarriers } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep-hands/carriers";
import { forLaunch as humanPropCatchHandsForLaunch } from "../../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/forLaunch";
import { prepareOmit as humanPropCatchHandsPrepareOmit } from "../../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/prepareOmit";
import { prepareCloses as humanPropCatchHandsPrepareCloses } from "../../../../../../packages/motions/src/internal/prop-interception/human-prop-catch-hands/prepareCloses";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * `HumanPropSweepHands` reads the hands a flight sweep meets: whether an action
 * launches a prop, a collider present until a handback, the sides a handback's
 * fit owns, a prop's frame when it stands still over a span, and the grips that
 * carry it; `HumanPropCatchHands` reserves a capture's receiving hands.
 *
 * The actor's action from 0 to 2 s launches a ball at 1 s; a cup rests at (1,
 * 0, 0); a bell hangs on a line from a hook.
 *
 * Scenarios:
 *
 * 1. The ball is launched, the cup is not.
 * 2. A collider until 1 s reads as itself before and absent from 1 s on.
 * 3. A handback at 1 s with the right hand owns the right hand and the left hand
 *    holding a racket then, each once; a grip ended before it or a worn span is
 *    not one.
 * 4. A cup no grip holds over 0 to 1 s stands still at its rest; held there, or
 *    moving by itself, or held on a line, it may move; a fixture stands still
 *    though gripped.
 * 5. The grips spanning a sweep carry the cup; a mount among them, or a line, or
 *    its own motion leaves none.
 * 6. A capture's approach is the grip closing at the capture with that launch and
 *    a hand contact; without a sphere or a capture, none.
 * 7. Within an approach the hand and its fingers are omitted from a reading, the
 *    other hand and the arm kept; outside it nothing is.
 * 8. A reserved hold closes on a ball centred at the fitted hand, not on one ten
 *    metres off; a hold without a capture always closes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture traces launch and handback ownership, stationary and carried props, capture reservations, and the receiving-hand reach check.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the sweep and catch-hand owners on a typed performance containing a release, gripped or fixed props, a tether and fitted capture. The returned bounds, carriers and bone sets are checked directly.
 * @evidence contracts/development/testing.md#independent-expectations The collider distance is 0.3 before handback at 1 s and infinite from that instant. The modeled left approach lasts 1.2–1.4 s and excludes its hand and fingers while keeping the other hand and forearm. A ball ten metres from the fitted contact cannot close the hold.
 */
export async function test_motions_perform_sweep_hands(): Promise<void> {
  const origin: IAutoMovieMotionHumanObjectFloorPlacement = {
    type: "floor",
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
  };
  function plain(subject: string, at = origin): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop(subject, { affordances: [] }, at);
  }
  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    time: 1,
    point: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: 5 },
    sphere: { radius: 0.1, centre: { x: 0, y: 0, z: 0 } },
  };
  const hook: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "hook",
      { affordances: [testAffordance("tip", "hook", { x: 0, y: 2, z: 0 })] },
      origin,
    ),
    tethers: [
      {
        id: "string",
        from: "tip",
        to: { prop: "bell", point: "loop" },
        length: { kind: "free", metres: 1 },
      },
    ],
  };
  const self: IHumanPerformanceState =
    await actingPerformanceState(
      [
        plain("ball"),
        plain("cup", { ...origin, at: { x: 1, y: 0, z: 0 } }),
        plain("racket"),
        hook,
        AutoMovieMotionHumanObject.prop(
          "bell",
          {
            affordances: [testAffordance("loop", "hook", { x: 0, y: 0, z: 0 })],
          },
          origin,
        ),
      ],
      [{ start: 0, end: 2, duration: 2, motion: { launches: [launch] } }],
    );

  // 1. Launched.
  TestValidator.predicate(
    "launched props",
    humanPropSweepHandsLaunched(self, "ball") &&
      !humanPropSweepHandsLaunched(self, "cup"),
  );

  // 2. Until a handback.
  const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const wall: IAutoMovieProjectileFirstContact.ICollider = {
    id: "wall",
    nearest: () => ({ distance: 0.3, point: a, normal: { x: 1, y: 0, z: 0 } }),
  };
  const gone = humanPropSweepHandsUntil(wall, 1);
  TestValidator.predicate(
    "a collider until a handback",
    gone.distance!(a, a, 0.5) === 0.3 &&
      gone.nearest(a, a, 0.5).distance === 0.3 &&
      gone.distance!(a, a, 1) === Infinity &&
      gone.nearest(a, a, 1.5).distance === Infinity,
  );

  // 3. Handback sides.
  const racket: IGrip = { subject: "actor", side: "left", start: 0, end: 2 };
  const ended: IGrip = { ...racket, end: 0.5 };
  const worn: IGrip = { ...racket, bone: "head" };
  const mounted: IGrip = { ...racket, mount: { prop: "hook", point: "tip" } };
  const handback = {
    subject: "actor",
    time: 1,
    start: 0.5,
    hands: ["right"] as const,
  };
  const sides = humanPropSweepHandsHandbackSides(
    {
      ...self,
      props: self.props.map((state) => ({
        ...state,
        grips:
          state.prop.subject === "racket"
            ? [racket]
            : state.prop.subject === "cup"
              ? [ended]
              : state.prop.subject === "ball"
                ? [worn]
                : [],
      })),
    },
    handback,
  );
  TestValidator.equals(
    "the handback's hands",
    [...sides].sort((a, b): number => a.localeCompare(b)),
    ["left", "right"],
  );
  TestValidator.equals(
    "ended, worn and mounted spans own no hand",
    humanPropSweepHandsHandbackSides(
      {
        ...self,
        props: self.props.map((state) => ({
          ...state,
          grips:
            state.prop.subject === "racket"
              ? [mounted]
              : state.prop.subject === "cup"
                ? [ended]
                : state.prop.subject === "ball"
                  ? [worn]
                  : [],
        })),
      },
      handback,
    ),
    ["right"],
  );

  // 4. Still.
  const cup: IAutoMovieMotionHumanProp = self.props.find(
    ({ prop }) => prop.subject === "cup",
  )!.prop;
  const bell: IAutoMovieMotionHumanProp = self.props.find(
    ({ prop }) => prop.subject === "bell",
  )!.prop;
  const held: IGrip = { subject: "actor", side: "right", start: 0.5, end: 3 };
  const rest = humanPropSweepHandsStill(self, cup, [], 0, 1);
  TestValidator.predicate(
    "standing still",
    rest !== undefined &&
      rest.position.x === 1 &&
      humanPropSweepHandsStill(self, cup, [held], 0, 1) === undefined &&
      humanPropSweepHandsStill(self, cup, [held], 3, 4) !== undefined &&
      humanPropSweepHandsStill(
        self,
        { ...cup, motion: (): IAutoMovieRigidTransform => cup.frame },
        [],
        0,
        1,
      ) === undefined &&
      humanPropSweepHandsStill(self, bell, [], 0, 1) ===
        undefined &&
      humanPropSweepHandsStill(self, { ...cup, fixed: true }, [held], 0, 1) !==
        undefined,
  );

  // 5. Carriers.
  const mount: IGrip = {
    subject: "hook",
    side: "right",
    mount: { prop: "hook", point: "tip" },
    start: 0.8,
    end: 5,
  };
  TestValidator.predicate(
    "the carrying grips",
    humanPropSweepHandsCarriers(self, cup, [held], 0, 1)[0] === held &&
      humanPropSweepHandsCarriers(self, cup, [held], 3, 4).length === 0 &&
      humanPropSweepHandsCarriers(self, cup, [held, mount], 0, 1).length ===
        0 &&
      humanPropSweepHandsCarriers(self, bell, [held], 0, 1)
        .length === 0 &&
      humanPropSweepHandsCarriers(
        self,
        { ...cup, motion: (): IAutoMovieRigidTransform => cup.frame },
        [held],
        0,
        1,
      ).length === 0,
  );

  // 6. A capture's approach.
  const capture: IGrip = {
    subject: "other",
    side: "left",
    start: 1.4,
    end: 3,
    caught: { launch, handContactStart: 1.2, matches: (): boolean => true },
  };
  const approach = humanPropCatchHandsForLaunch(launch, [held, capture], 1.4);
  TestValidator.predicate(
    "the capture's approach",
    approach.length === 1 &&
      approach[0]!.subject === "other" &&
      approach[0]!.side === "left" &&
      approach[0]!.start === 1.2 &&
      approach[0]!.end === 1.4 &&
      humanPropCatchHandsForLaunch(launch, [capture], undefined).length ===
        0 &&
      humanPropCatchHandsForLaunch(
        {
          prop: launch.prop,
          time: launch.time,
          point: launch.point,
          velocity: launch.velocity,
        },
        [capture],
        1.4,
      ).length === 0 &&
      humanPropCatchHandsForLaunch(launch, [capture], 1.3).length === 0,
  );

  // 7. Omitted bones.
  const readBones = prepareHumanPerformanceBones(self, "actor");
  const shown: IAutoMovieResolvedBones = readBones(0.5);
  const omit = humanPropCatchHandsPrepareOmit(approach);
  const inside: IAutoMovieResolvedBones = omit(1.3, shown);
  const outside: IAutoMovieResolvedBones = omit(1.5, shown);
  const all: number = shown.filter((bone) => bone !== undefined).length;
  const left: number = shown.filter(
    (bone) =>
      bone !== undefined &&
      (bone.bone === "leftHand" ||
        (bone.bone.startsWith("left") &&
          /Thumb|Index|Middle|Ring|Little/.test(bone.bone))),
  ).length;
  TestValidator.predicate(
    "the reserved hand omitted within its approach",
    left > 1 &&
      inside.filter((bone) => bone !== undefined).length === all - left &&
      inside[AutoMovieEngineBoneIndex.leftHand] === undefined &&
      inside[AutoMovieEngineBoneIndex.rightHand] !== undefined &&
      inside[AutoMovieEngineBoneIndex.leftLowerArm] !== undefined &&
      outside.every((bone, i) => bone === shown[i]),
  );

  // 8. A reserved hold closes only on a hand that reaches the sphere.
  const hand: IAutoMovieResolvedBone =
    readBones(1.4)[AutoMovieEngineBoneIndex.leftHand]!;
  const catching: IGrip = { ...capture, subject: "actor" };
  function placed(offset: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: hand.worldPosition.x + offset,
        y: hand.worldPosition.y,
        z: hand.worldPosition.z,
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const closes = humanPropCatchHandsPrepareCloses(self, catching);
  TestValidator.predicate(
    "a hold closes where the fitted hand reaches the ball",
    closes(placed(0)) &&
      !closes(placed(10)) &&
      humanPropCatchHandsPrepareCloses(self, held)(placed(10)),
  );
}

/** Grip type. */
type IGrip = IAutoMovieMotionHumanPerformanceState.IGrip;
