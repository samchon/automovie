import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { type IPlaygroundComposition, SCENES, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionFrameTargetSite, IAutoMovieRigidTransform } from "@automovie/interface";

const { act, person, object, to } = SceneBuild;

/** The load, hand entry and destination used by the carrying and household studies. */
export function profileLoadFixtures(): Map<string, IPlaygroundComposition> {
  const fixtures: Map<string, IPlaygroundComposition> = new Map();
  function stage(
    load: IPlaygroundComposition.IObject,
    entry: SceneBuild.Action[],
    action: SceneBuild.Action,
  ): void {
    fixtures.set(action.name, {
      version: 3, seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [...entry, action])],
      objects: [load], mutuals: [],
    });
  }
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  // The m1 carry study starts 100 mm below the elbow, one forearm
  // forward. Use fixed millimetre marks so listing jobs never builds m1.
  const y: number = 1.073;
  const z: number = 0.288;
  const bands = AutoMovieArchetypeBox.BANDS;
  const destination = to(0, 1.5);
  for (const [load, leftSite, rightSite] of [
    [object("load", "createBox", undefined, 0, z, 0, y, {
      width: bands.width.minimum, height: bands.height.minimum, depth: bands.depth.minimum,
    }), "left", "right"],
    [object("load", "createTray", "tray", 0, z, 0, y), "leftHandle", "rightHandle"],
  ] as const) {
    const hands = { prop: load.subject, leftSite, rightSite };
    const entry = [
      act("pickUp", { prop: load.subject, handle: leftSite, hand: "left", lift: 0 }),
      act("pickUp", { prop: load.subject, handle: rightSite, hand: "right", lift: 0 }),
    ];
    const carry = {
      ...hands, to: destination,
      arrival: { position: { x: 0, y, z: z + destination.z }, rotation },
    };
    if (load.producer === "createBox") {
      stage(load, entry, act("carryBox", carry));
      stage(load, entry, act("carry", { ...carry, type: "box" }));
      stage(load, entry, act("turn", { ...hands, facing: { type: "yaw", yaw: 90 }, seconds: 5 }));
    } else stage(load, entry, act("carryTray", carry));
  }

  const shelf: number = y - 0.05;
  function pose(x: number, height: number, depth: number): IAutoMovieRigidTransform {
    return { position: { x, y: height, z: depth }, rotation };
  }
  const opening = act("stand", { hold: 0.3 });
  const cup = object("item", "createDrinkware", "cup", -0.25, 0.3, 0, shelf);
  stage(cup, [opening, act("pickUp", { prop: "item", handle: "body", hand: "right" })],
    act("dropObject", { prop: "item", side: "right", holdSeconds: 0.4, openSeconds: 0.45 }));
  const sponge = object("item", "createCleaning", "sponge", -0.25, 0.3, 0, shelf);
  stage(sponge, [opening, act("pickUp", { prop: "item", handle: "grip", hand: "right" })],
    act("washDish", {
      sponge: "item", side: "right",
      dish: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.35) },
      contact: pose(0, 0, -0.04), far: pose(0, 0, 0.04), clear: pose(0, 0.05, -0.04),
      approachSeconds: 0.7, outSeconds: 0.4, backSeconds: 0.4, liftSeconds: 0.5,
    }));

  fixtures.set("holdHandles", {
    version: 3, seed: "holdHandles",
    performers: [person("a", "m1", 0, -0.91, 0, [
      act("approachCart", { cart: "cart" }),
      act("stand", { hold: 3 }, {
        over: [act("holdHandles", {
          on: "cart", left: "leftHandle", right: "rightHandle", transition: 0.75, duration: 3,
        })],
      }),
    ])],
    objects: [object("cart", "createCart", "trolley", 0, 0)], mutuals: [],
  });

  // Preserve each published carrier's entry and trajectory, but exercise
  // the dedicated law on the same seat, grips and foot supports.
  function site(name: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity: "vehicle", site: name };
  }
  for (const [id, name, foot] of [
    ["a-motorcycle-ride", "rideMotorcycle", "Footrest"],
    ["a-scooter-ride", "rideScooter", "Floorboard"],
  ] as const) {
    const ride = SCENES.find((scene) => scene.id === id)!.composition!;
    const rider = ride.performers[0]!;
    fixtures.set(name, {
      ...ride,
      performers: [{
        ...rider,
        actions: [rider.actions[0]!, act(name, {
          site: site("seat"), duration: 10, approach: 0.75,
          feet: { left: site("left" + foot), right: site("right" + foot) },
          grips: { left: site("leftGrip"), right: site("rightGrip") },
        })],
      }],
    });
  }
  return fixtures;
}
