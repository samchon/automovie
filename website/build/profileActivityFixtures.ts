import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";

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
  stage("restrain", [
    person("b", "m2", 0, 0.45, 180, [act("stand", { hold: 6 })]),
    person("a", "m1", 0, 0, 0, [act("restrain", { partner: "b", grip: "collarSleeve" })]),
  ], []);
  stage("courtGuard", [
    person("attacker", "m1", 0, 0, 0, [act("walk", { to: to(0, 2) }), act("stand", { hold: 2 })]),
    person("guard", "m2", 0, 1, 180, [
      act("courtGuard", { opponent: "attacker", protect: to(0, 6), gap: 1, seconds: 2 }),
    ]),
  ], []);

  const target = { x: 0, y: 1.1, z: 5 };
  for (const [kind, action] of [
    ["baseball", act("throwBall", { ball: "ball", side: "right", style: "overarm", target })],
    ["baseball", act("strideThrow", { ball: "ball", side: "right", stride: 0.4, target, speed: 12 })],
    ["tennis", act("juggle", { props: ["ball"], pattern: "1", height: 0.9, throws: 1, prepare: 1.5, perform: 1.2 })],
    ["basketball", act("dribble", {
      ball: "ball", hand: "right", count: 3, period: 0.6, contact: 0.25,
      palm: { x: -0.25, y: 0.1, z: 0.25 }, stroke: 0.12,
    })],
  ] as const)
    stage(action.name, [person("a", "m1", 0, 0, 0, [
      act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15 }),
      action,
    ])], [object("ball", "createSphericalBall", kind, -0.2, 0.32, 0, 0.84)]);

  // Match the trolley push bar travel after approachCart closes to the handle.
  stage("push", [person("pusher", "m1", 0, -0.91, 0, [
    act("approachCart", { cart: "cart" }),
    act("push", {
      carrier: "cart", direction: "push",
      handles: [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }],
      resistance: { type: "weight", coefficient: 0.02, load: 23 },
      to: to(0, -0.52), arrival: { position: to(0, 0.35), rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }),
  ])], [object("cart", "createCart", "trolley", 0, 0)]);

  const ladder = object("ladder", "createLadder", "fixed", 0, 0.35, 180, 0, { rungs: 8, spacing: 0.3 });
  stage("climbLadderAccess", [person("a", "m1", 0, 0, 0, [
    act("climbLadderAccess", {
      ladder: "ladder", rungs: 3, seconds: 20, landing: { prop: "deck", point: "top" },
    }),
  ])], [
    { ...ladder, fixed: true },
    { ...object("deck", "createTable", "dining", 0, 0.75, 0, 0.45, { height: 0.75 }), fixed: true },
  ]);
  // climbTree ends standing on the branch; dropFromBranch is staged from hanging in profileSportPlans.
  const tree = object("tree", "createTree", "whiteOak", 0, 0.8, 180, 0, {
    dbh: 1, branches: 1, branchHeight: 1.4, branchDiameter: 0.18,
  });
  stage("climbTree", [person("a", "m1", -0.25, 0, 90, [
    act("climbTree", { tree: "tree", to: 0, seconds: 8 }),
  ])], [{ ...tree, fixed: true }]);
  return fixtures;
}
