import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";

const { act, object, person, seat, to } = SceneBuild;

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

  // One event supplies both roles. The receiver meets the same held mug.
  stage("handOver", [
    person("a", "m1", 0, 0, 0, [
      act("pickUp", { prop: "cup", handle: "handle" }),
      act("handOver", { prop: "cup", handle: "handle", to: "b" }, { anchor: "offer" }),
    ]),
    person("b", "m2", 0, 0.8, 180, [
      act("stand", { hold: 0.4 }),
      act("receive", { prop: "cup", handle: "handle", partner: "a" }, { sync: { of: "offer" } }),
    ]),
  ], [object("cup", "createDrinkware", "mug", -0.25, 0.3, 0, 0.9)]);

  stage("lieOnSurface", [person("a", "m1", -0.72, 0, 270, [
    act("everydaySit", { seat: { ...seat("bed", "rightSide"), retainSupport: true }, hold: 0.5 }),
    act("lieOnSurface", { prop: "bed", edge: "rightSide", hold: 1 }),
  ])], [object("bed", "createBed", "single", 0, 0, 0, 0, { height: 0.49 })]);

  stage("slideOff", [person("a", "m1", 0, 0.3, 0, [
    act("everydaySit", { seat: { ...seat("bench", "seat"), retainSupport: true }, hold: 0.5 }),
    act("slideOff", { on: { kind: "prop", subject: "bench", point: "seat" } }),
  ])], [{ ...object("bench", "createBench", "flat", 0, 0, 90), fixed: true }]);
  stage("push", [person("pusher", "m1", 0, -0.91, 0, [
    act("approachCart", { cart: "cart" }),
    act("push", {
      carrier: "cart", direction: "push",
      handles: [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }],
      resistance: { type: "weight", coefficient: 0.02, load: 23 },
      to: to(0, -0.56), arrival: { position: to(0, 0.35), rotation: { x: 0, y: 0, z: 0, w: 1 } },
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
  const tree = object("tree", "createTree", "whiteOak", 0, 0.38, 0, 0, { branches: 3, branchHeight: 1.8 });
  stage("climbTree", [person("a", "m1", 0, 0, 0, [
    act("climbTree", { tree: "tree", to: 1, seconds: 10 }),
    act("dropFromBranch", { holdSeconds: 0.5, dropSeconds: 0.5, landingRootHeight: 0 }),
  ])], [{ ...tree, fixed: true }]);

  function station(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: { position: to(x, z), rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }
  stage("floorHold", [person("a", "m1", 0, 0, 0, [
    act("plank", { hold: 0.5 }),
    act("floorHold", {
      kind: "plank", approach: 0.5, hold: 2,
      palms: { left: station(0.21, 0.49), right: station(-0.21, 0.49) },
      feet: { left: station(0.15, -0.96), right: station(-0.15, -0.96) },
    }),
  ])], []);
  return fixtures;
}
