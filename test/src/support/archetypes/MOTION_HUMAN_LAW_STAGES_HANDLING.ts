import {
  AutoMovieArchetypeBall,
  AutoMovieArchetypeTool,
  AutoMovieArchetypeVessel,
  AutoMovieArchetypeWearable,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReceive,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionTargetPoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAffordance,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanWardrobe,
} from "@automovie/motions";

import { CATCH_APPROACH_REACH } from "../../../../packages/motions/src/internal/prop-interception/CATCH_APPROACH_REACH";
import { planHumanAction } from "../../../../packages/motions/src/internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { handOverLaw } from "../../../../packages/motions/src/internal/partner-exchange/handOverLaw";
import { handshakeLaw } from "../../../../packages/motions/src/internal/partner-exchange/handshakeLaw";
import { handshakeStance } from "../../../../packages/motions/src/internal/partner-exchange/handshakeStance";
import { readHandshakeGap } from "../../../../packages/motions/src/internal/partner-exchange/readHandshakeGap";
import { receiveLaw } from "../../../../packages/motions/src/internal/partner-exchange/receiveLaw";
import { prepareHumanFootOffset } from "../../../../packages/motions/src/internal/jump/prepareHumanFootOffset";
import { useTool } from "../../../../packages/motions/src/internal/tool-use/useTool";
import { wipe } from "../../../../packages/motions/src/internal/tasks/wipe";
import { release } from "../../../../packages/motions/src/internal/throwing/release";
import { motionHumanLawSweep } from "../motions/motionHumanLawSweep";

const S: typeof motionHumanLawSweep = motionHumanLawSweep;
const turnX = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const turnY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const turnZ = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });

/** A power grip on the bottle's axis `y` up it, the palm from `toward`. */
function grip(id: string, y: number, toward: number): IAutoMovieAffordance {
  return {
    id,
    kind: "handle",
    frame: {
      translation: { x: 0, y, z: 0 },
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          turnY(toward > 0 ? 180 : 0),
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(turnZ(90), turnX(-90)),
          ),
        ),
      ),
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    grip: "power",
    aperture: 0.07,
  };
}

/** An upright 70 by 190 mm bottle standing at a point. */
function bottle(at: IAutoMovieVector3): IAutoMovieMotionHumanProp {
  return {
    subject: "bottle",
    frame: { position: at, rotation: AutoMovieEngineQuaternion.identity() },
    points: {},
    shapes: [
      {
        id: "glass",
        material: "glass",
        transform: {
          position: { x: 0, y: 0.095, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "capsule",
        radius: 0.035,
        halfLength: 0.06,
      },
    ],
    affordances: [grip("low", 0.06, -1), grip("high", 0.15, 1)],
  };
}

/**
 * Where the bottle stands for a hand: on a surface 0.15 m below the elbow
 * (Grandjean's band for light standing work), its low grip 85 % of the arm's
 * reach from that hand's resting shoulder.
 */
function place(
  a: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const shoulder: IAutoMovieVector3 =
    a.rest[AutoMovieEngineBoneIndex[`${hand}UpperArm`]]!;
  const reach: number = 0.85 * (a.measure.upperArm + a.measure.forearm);
  const top: number = a.measure.shoulderHeight - a.measure.upperArm - 0.15;
  const drop: number = shoulder.y - top - 0.06;
  return {
    x: shoulder.x,
    y: top,
    z: shoulder.z + Math.sqrt(reach * reach - drop * drop) + 0.035,
  };
}

/** The distance two people shake hands and hand a thing over at. */
function meeting(
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
): number {
  return (
    readHandshakeGap(a, b) +
    handshakeStance(a, "right").sternum +
    handshakeStance(b, "right").sternum
  );
}

/** Prepare one partner's motion with its original events and cut table. */
function prepareRole<Params extends object>(
  law: Pick<IAutoMovieMotionHumanActionLaw<Params>, "plan" | "interrupts">,
  context: IAutoMovieMotionHumanActionContext<Params>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(context);
  return {
    ...prepareHumanPlan(planHumanAction(plan, context)),
    end: plan.end,
    interrupts: law.interrupts,
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  };
}

/** Settle into a stand without lateral sway before a bilateral action. */
function standing(subject: string, hold: number): AutoMovieMotionHumanChain {
  return S.chain(subject).play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold, sway: 0 },
  });
}

/**
 * `a` picks the bottle up and hands it to `b`. The receiver takes with the hand
 * of the giver's side unless the row names theirs, so a left row is the
 * mirrored scene for both people.
 */
function handing(
  pick: motionHumanLawSweep.Pick,
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
): motionHumanLawSweep.IScene {
  const hand: AutoMovieHumanSide =
    (pick("hand") ?? "right") as AutoMovieHumanSide;
  const receiverHand: AutoMovieHumanSide =
    (pick("receiverHand") ?? hand) as AutoMovieHumanSide;
  const outcome = pick(
    "outcome",
  ) as IAutoMovieMotionHumanHandoverAction.IParams["outcome"];
  const offer = {
    prop: "bottle",
    handle: "high",
    mass: 0.5,
    ...(outcome === undefined ? {} : { outcome }),
  };
  const shoulder: IAutoMovieVector3 =
    a.rest[AutoMovieEngineBoneIndex[`${hand}UpperArm`]]!;
  return S.duo(
    a,
    b,
    meeting(a, b),
    AutoMovieMotionHumanChain.together<
      [
        IAutoMovieMotionHumanHandoverAction.IParams,
        IAutoMovieMotionHumanReceive.IParams,
      ]
    >([
      {
        chain: standing("a", 0.3).play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "bottle", handle: "low", hand },
        }),
        playing: {
          name: "handOver",
          template: (context) => prepareRole(handOverLaw, context),
          params: { ...offer, to: "b", hand, receiverHand },
        },
      },
      {
        chain: standing("b", 0.3),
        playing: {
          name: "receive",
          template: (context) => prepareRole(receiveLaw, context),
          params: { ...offer, partner: "a", hand: receiverHand, giverHand: hand },
        },
      },
    ]).node,
    [bottle({ x: shoulder.x, y: a.measure.hipHeight, z: 0.3 })],
  );
}

/** `a` throws to `b`, who catches, over a style's distance. */
function throwing(
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
  style: string,
  thrower: object,
  catcher: object,
): motionHumanLawSweep.IScene {
  const distance: number =
    style === "overarm" ? 6 : style === "underarm" ? 4 : 2.5;
  const ball: ReturnType<typeof AutoMovieArchetypeBall.create> =
    AutoMovieArchetypeBall.create({ kind: "handball" });
  return S.duo(
    a,
    b,
    distance,
    [
      S.chain().act(
        "throwObject",
        {
          target: S.point(
            0,
            b.measure.chestHeight,
            distance -
              CATCH_APPROACH_REACH *
                (b.measure.upperArm + b.measure.forearm),
          ),
          style,
          ...thrower,
        },
        "throw",
      ),
      S.chain("b").act("catchObject", {
        partner: "throw",
        ball: "ball",
        ...catcher,
      }),
    ],
    [
      AutoMovieMotionHumanObject.prop("ball", ball, {
        type: "floor",
        at: { x: 0, y: 0, z: 0.3 },
        yaw: 0,
      }),
    ],
  );
}

/** A point on a wall facing the performer, on a hand's side. */
function wall(
  hand: string | undefined,
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionTargetPoint {
  return S.point(-x * S.sign(hand), y, z, {
    x: 0,
    y: 0,
    z: -1,
  }) as IAutoMovieMotionTargetPoint;
}

/**
 * The stages of the laws that handle things: picking up and putting down a
 * bottle, handing it over and receiving it, the handshake, throwing and
 * catching, operating a mechanism, kicking a ball, using a tool, wiping and
 * dressing.
 *
 * The stagings are those of the capture cases, mirrored to the left for a left
 * hand: the bottle on a surface 0.15 m below the elbow at 85 % of the arm's
 * reach; two people at the handshake's own distance; an overarm throw over 6 m,
 * an underarm one over 4 m and a toss over 2.5 m at the catcher's chest, short
 * of it by the catching reach; a button at 1.1 m, a knob at 0.95 m turned 90
 * degrees, a drawer at 0.85 m pulled 0.25 m and a door handle at 1 m swung 35
 * degrees; a football (`createBall`) 0.15 m ahead of the toes; each tool taken
 * up from a bench 0.15 m below the elbow and worked on its work point, a stir
 * in a saucepan on the bench before the body; and a table top 0.225 m below the
 * elbow wiped three times; a hat or spectacles (`createWearable`) taken up from
 * hip height before the right hand and put on; the bottle taken up and let go
 * of where the hand holds it (`release`).
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the family and each staging with its numbers.
 * @evidence contracts/development/design.md#principled-representation One stage per law, keyed by the law's name, each asking the row for the parameters it can set.
 * @evidence contracts/development/design.md#minimal-and-owned-surface Thirteen laws, the ones that handle a thing or a partner's hand.
 * @evidence contracts/development/design.md#prohibited-design-shortcuts A left row mirrors the whole staging rather than reaching across the body.
 */
export const MOTION_HUMAN_LAW_STAGES_HANDLING: Readonly<
  Record<string, motionHumanLawSweep.Stage>
> = {
  pickUp: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = (pick("hand") ?? "right") as AutoMovieHumanSide;
    return S.solo(
      a,
      S.chain()
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.4, sway: 0 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "bottle", handle: "low", hand },
        }),
      [bottle(place(a, hand))],
    );
  },
  putDown: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = (pick("hand") ?? "right") as AutoMovieHumanSide;
    const at: IAutoMovieVector3 = place(a, hand);
    return S.solo(
      a,
      S.chain()
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.4, sway: 0 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "bottle", handle: "low", hand },
        })
        .play(
          AutoMovieMotionHumanHandling.putDownPlaying({
            prop: "bottle",
            type: "world",
            to: at,
            yaw: 0,
            hand,
          }),
        ),
      [bottle(at)],
    );
  },
  // The kernel release: the bottle taken up, then let go of where the hand
  // holds it, so it drops from the open hand (#3479).
  release: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = (pick("hand") ?? "right") as AutoMovieHumanSide;
    return S.solo(
      a,
      S.chain()
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.4, sway: 0 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "bottle", handle: "low", hand },
        })
        .play({ name: "release", template: release, params: { hand } }),
      [bottle(place(a, hand))],
    );
  },
  handOver: handing,
  receive: handing,
  handshake: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
    b: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = pick("hand") as AutoMovieHumanSide | undefined;
    const side = hand === undefined ? {} : { hand };
    return S.duo(
      a,
      b,
      meeting(a, b),
      AutoMovieMotionHumanChain.together<
        [
          IAutoMovieMotionHumanHandshake.IParams,
          IAutoMovieMotionHumanHandshake.IParams,
        ]
      >([
        {
          chain: standing("a", 0.4),
          playing: {
            name: "handshake",
            template: (context) => prepareRole(handshakeLaw, context),
            params: { ...side, partner: "b" },
          },
        },
        {
          chain: standing("b", 0.4),
          playing: {
            name: "handshake",
            template: (context) => prepareRole(handshakeLaw, context),
            params: { ...side, partner: "a" },
          },
        },
      ]).node,
    );
  },
  throwObject: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
    b: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    throwing(a, b, pick("style") ?? "overarm", S.set(pick, "hand"), {}),
  catchObject: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
    b: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene =>
    throwing(a, b, "toss", {}, S.set(pick, "hands", "hand")),
  operate: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = pick("hand") as AutoMovieHumanSide | undefined;
    const kind = (pick("kind") ?? "button") as
      | "button"
      | "knob"
      | "slider"
      | "hinge";
    const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
      kind === "knob"
        ? { kind, at: wall(hand, 0.2, 0.95, 0.5), turn: 90 }
        : kind === "slider"
          ? { kind, at: wall(hand, 0.15, 0.85, 0.5), travel: 0.25 }
          : kind === "hinge"
            ? {
                kind,
                at: wall(hand, 0.2, 1.0, 0.7),
                hinge: {
                  kind: "point",
                  at: { x: -0.55 * S.sign(hand), y: 1.0, z: 0.7 },
                  frame: "world",
                },
                swing: 35,
              }
            : { kind, at: wall(hand, 0.15, 1.1, 0.5) };
    return S.solo(
      a,
      S.chain().play<IAutoMovieMotionHumanOperate.IParams>({
        name: "operate",
        template: AutoMovieMotionHumanAffordance.operate,
        params: { kind: mechanism, ...(hand === undefined ? {} : { hand }) },
      }),
    );
  },
  kickBall: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const foot: "left" | "right" = pick("foot") === "left" ? "left" : "right";
    const ankle: IAutoMovieVector3 =
      a.rest[AutoMovieEngineBoneIndex[`${foot}Foot`]]!;
    const toe: IAutoMovieVector3 = prepareHumanFootOffset(a, foot, "toe")();
    const football: ReturnType<typeof AutoMovieArchetypeBall.create> =
      AutoMovieArchetypeBall.create({
        kind: "football",
      });
    const radius: number = football.affordance("grip").aperture! / 2;
    return S.solo(
      a,
      S.chain().act("kickBall", {
        ball: "ball",
        ...S.set(pick, "foot"),
      }),
      [
        AutoMovieMotionHumanObject.prop("ball", football, {
          type: "floor",
          at: {
            x: ankle.x,
            y: 0,
            z: ankle.z + toe.z + 0.15 + radius,
          },
          yaw: 0,
        }),
      ],
    );
  },
  useTool: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = (pick("hand") ?? "right") as AutoMovieHumanSide;
    const tool = (pick("tool") ??
      "hammer") as IAutoMovieMotionHumanUseTool.IParams["tool"];
    const bench: number = a.measure.shoulderHeight - a.measure.upperArm - 0.15;
    const props: IAutoMovieMotionHumanProp[] = [
      AutoMovieMotionHumanObject.prop(
        "tool",
        AutoMovieArchetypeTool.create({
          kind:
            tool === "stir" ? "spoon" : (tool as AutoMovieArchetypeTool.Kind),
        }),
        {
          type: "rigid",
          position: {
            x: a.rest[AutoMovieEngineBoneIndex[`${hand}UpperArm`]]!.x,
            y: bench,
            z: 0.3,
          },
          rotation: turnX(90),
        },
      ),
    ];
    if (tool === "stir")
      props.push(
        AutoMovieMotionHumanObject.prop(
          "pot",
          AutoMovieArchetypeVessel.create({ kind: "saucepan" }),
          {
            type: "floor",
            at: { x: 0, y: bench, z: 0.4 },
            yaw: 0,
          },
        ),
      );
    return S.solo(
      a,
      S.chain()
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3, sway: 0 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: {
            prop: "tool",
            handle: "grip",
            hand,
            use: {
              tip: "face",
              line:
                tool === "saw" || tool === "screwdriver" ? "forearm" : "square",
            },
          },
        })
        .play({
          name: "useTool",
          template: useTool,
          params: {
            tool,
            prop: "tool",
            on:
              tool === "stir"
                ? { kind: "prop", subject: "pot", point: "inside" }
                : tool === "screwdriver"
                  ? wall(hand, 0.2, 1.15, 0.55)
                  : wall(hand, 0.2, 0.85, 0.5),
            count: 3,
            hand,
          },
        }),
      props,
    );
  },
  wipe: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const hand = pick("hand") as AutoMovieHumanSide | undefined;
    return S.solo(
      a,
      S.chain().play({
        name: "wipe",
        template: wipe,
        params: {
          on: S.point(
            0.15 * S.sign(hand),
            a.measure.shoulderHeight - a.measure.upperArm - 0.225,
            0.4,
          ) as IAutoMovieMotionTargetPoint,
          count: 3,
          ...(hand === undefined ? {} : { hand }),
        },
      }),
    );
  },
  dress: (
    pick: motionHumanLawSweep.Pick,
    a: IAutoMovieMotionHumanBody,
  ): motionHumanLawSweep.IScene => {
    const item = (pick("item") ?? "hat") as IAutoMovieMotionHumanDress.Item;
    return S.solo(
      a,
      S.chain()
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: {
            prop: "item",
            handle: "hold",
            hand: "right",
            use: {
              tip: "wear",
              line: "worn",
              at: {
                type: "region",
                region: item === "hat" ? "crown" : "noseBridge",
              },
              round: item === "hat",
            },
          },
        })
        .play({
          name: "dress",
          template: AutoMovieMotionHumanWardrobe.dress,
          params: { item, prop: "item", hand: "right" },
        }),
      [
        AutoMovieMotionHumanObject.prop(
          "item",
          AutoMovieArchetypeWearable.create({
            kind: item === "hat" ? "hat" : "spectacles",
          }),
          {
            type: "floor",
            at: { x: -0.2, y: a.measure.hipHeight, z: 0.35 },
            yaw: item === "hat" ? 0 : 180,
          },
        ),
      ],
    );
  },
};
