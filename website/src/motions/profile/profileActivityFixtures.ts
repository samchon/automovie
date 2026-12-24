import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";

import { PROFILE_SPECIMENS } from "./profileSpecimens";

const { act, object, person, to } = SceneBuild;

/** Give the sport and transfer roles the props and entry actions they consume. */
export function profileActivityFixtures(): Map<string, IPlaygroundComposition> {
  const fixtures: Map<string, IPlaygroundComposition> = new Map();
  function stage(
    seed: string,
    performers: SceneBuild.Performer[],
    objects: IPlaygroundComposition.IObject[],
  ): void {
    fixtures.set(seed, { version: 3, seed, performers, objects, mutuals: [] });
  }
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const world = (x: number, y: number, z: number) => ({
    type: "world" as const,
    transform: { position: { x, y, z }, rotation: identity },
  });
  stage("restrain", [
    person("b", "m2", 0, 0.45, 180, [act("stand", { hold: 6 })]),
    person("a", "m1", 0, 0, 0, [act("restrain", {
      partner: "b",
      approach: 0.4,
      hold: 1.5,
      withdraw: 0.4,
      holds: [
        { kind: "grip", effector: { type: "hand", side: "left", surface: "grip" }, on: { type: "site", entity: "b", site: "shoulderRight" } },
        { kind: "grip", effector: { type: "hand", side: "right", surface: "grip" }, on: { type: "site", entity: "b", site: "wristLeft" } },
      ],
    })]),
  ], []);
  stage("courtGuard", [
    person("attacker", "m1", 0, 0, 0, [act("walk", { to: to(0, 2) }), act("stand", { hold: 2 })]),
    person("guard", "m2", 0, 1, 180, [
      act("courtGuard", {
        opponent: "attacker",
        protect: world(0, 0, 6),
        gap: 1,
        bias: 0,
        reactionLag: 0.15,
        gait: undefined,
        armSwing: 0.2,
        guarding: 1,
        contest: 0.5,
        recover: 0.5,
      }),
    ]),
  ], []);

  const target = { x: 0, y: 1.1, z: 5 };
  const releaseSwing = {
    start: "start",
    point: world(-0.2, 1.55, 0.35),
    follow: { metres: 0.3 },
    end: "end",
  } as const;
  for (const [kind, action] of [
    ["baseball", act("throwBall", {
      ball: "ball",
      side: "right",
      angle: 12,
      target: world(target.x, target.y, target.z),
      swing: releaseSwing,
      approach: [{ name: "deliver", length: 0.35, fixed: true, event: false }],
      recover: 0.4,
    })],
    ["baseball", act("strideThrow", {
      ball: "ball",
      side: "right",
      stride: 0.4,
      strideSeconds: 0.35,
      plantSeconds: 0.2,
      target,
      speed: 12,
      swing: releaseSwing,
      recover: 0.4,
    })],
    ["tennis", act("juggle", { props: ["ball"], pattern: "1", height: 0.9, dwell: 0.75, throws: 1, prepare: 1.5, perform: 1.2 })],
    ["basketball", act("dribble", {
      ball: "ball", hand: "right", count: 3, period: 0.6, contact: 0.25,
      palm: { x: -0.25, y: 0.1, z: 0.25 }, stroke: 0.12,
    })],
  ] as const)
    stage(action.name, [person("a", "m1", 0, 0, 0, [
      act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
      action,
    ])], [object("ball", "createSphericalBall", kind, -0.2, 0.32, 0, 0.84)]);

  // The trolley's handle bar stands 0.575 m behind its origin: the pusher takes
  // it from 0.92 m back and walks the cart's 0.35 m with it.
  // @todo Waits for `kinematics` to search the station from which a body reaches
  //   both handles. Then the station and the last place are not stated.
  const cartSteps = { lead: "left" as const, length: 0.65, period: 0.55, swing: 0.4, lift: 0.08 };
  stage("push", [person("pusher", "m1", 0, -1.28, 0, [
    act("approachCart", {
      cart: "cart",
      station: world(0, 0, -0.92),
      steps: cartSteps,
      reach: 0.45,
    }),
    act("push", {
      carrier: "cart", direction: "push",
      handles: [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }],
      resistance: { type: "weight", coefficient: 0.02, load: 23 },
      steps: cartSteps,
      to: to(0, -0.57), arrival: { position: to(0, 0.35), rotation: identity },
    }),
  ])], [object("cart", "createCart", "trolley", 0, 0, 0, 0, PROFILE_SPECIMENS.trolley)]);

  const ladder = object("ladder", "createLadder", "fixed", 0, 0.35, 180, 0, {
    rungs: 8, spacing: 0.3, width: 0.41, rungDiameter: 0.03, mass: 1.5,
  });
  stage("climbLadderAccess", [person("a", "m1", 0, 0, 0, [
    act("climbLadderAccess", {
      ladder: "ladder",
      rungs: 3,
      holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
      lead: "right",
      facing: 35,
      grips: "rungs",
      seconds: 20,
      landing: { prop: "deck", point: "top" },
    }),
  ])], [
    { ...ladder, fixed: true },
    { ...object("deck", "createTable", "dining", 0, 0.75, 0, 0.45, { height: 0.75, mass: 34 }), fixed: true },
  ]);
  // climbTree ends standing on the branch; dropFromBranch is staged from hanging in profileSportPlans.
  const tree = object("tree", "createTree", "whiteOak", 0, 0.8, 180, 0, {
    dbh: 1,
    branches: 1,
    branchHeight: 1.4,
    branchGap: 0.75,
    branchLength: 2,
    branchDiameter: 0.18,
    divergence: 137.5,
    seatOut: 0.45,
    rupture: 57e6,
  });
  stage("climbTree", [person("a", "m1", -0.25, 0, 90, [
    act("climbTree", { tree: "tree", to: 0, seconds: 8 }),
  ])], [{ ...tree, fixed: true }]);
  return fixtures;
}
