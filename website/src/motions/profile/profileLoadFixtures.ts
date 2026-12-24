import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { PROFILE_SPECIMENS } from "./profileSpecimens";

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
  // @todo Waits for `kinematics` to search the place from which a body reaches
  //   the sites of a load. Then the load stands anywhere, and both marks go.
  const y: number = 1.073;
  const z: number = 0.288;
  const destination = to(0, 1.5);
  function prepareLoad(load: IPlaygroundComposition.IObject, leftSite: string, rightSite: string) {
    const hands = { prop: load.subject, leftSite, rightSite };
    const entry = [
      act("pickUp", { prop: load.subject, handle: leftSite, hand: "left", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
      act("pickUp", { prop: load.subject, handle: rightSite, hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
    ];
    const carry = {
      performer: "a",
      ...hands,
      seconds: 2.5,
      hold: 0.4,
      route: { target: { type: "world" as const, transform: { position: destination, rotation } } },
      arrival: { position: { x: 0, y, z: z + destination.z }, rotation },
    };
    return { load, entry, hands, carry };
  }

  const box = prepareLoad(object("load", "createBox", undefined, 0, z, 0, y, {
    width: 0.43, height: 0.33, depth: 0.36, mass: 0.65,
  }), "left", "right");
  stage(box.load, box.entry, act("carryBox", box.carry));
  stage(box.load, box.entry, act("carry", { ...box.carry, type: "box" }));
  stage(box.load, box.entry, act("turn", { performer: "a", ...box.hands, facing: 90, seconds: 5, hold: 0.4 }));

  const tray = prepareLoad(object("load", "createTray", "tray", 0, z, 0, y, {
    mass: 0.4, wall: 0.004,
  }), "leftHandle", "rightHandle");
  stage(tray.load, tray.entry, act("carryTray", tray.carry));

  const shelf: number = y - 0.05;
  function pose(x: number, height: number, depth: number): IAutoMovieRigidTransform {
    return { position: { x, y: height, z: depth }, rotation };
  }
  const opening = act("stand", { hold: 0.3 });
  const cup = object("item", "createDrinkware", "cup", -0.25, 0.3, 0, shelf, {
    wall: 0.003, handleLoop: 0.03, handleOpening: 0.018, handleDiameter: 0.008, mass: 0.18,
  });
  stage(cup, [opening, act("pickUp", { prop: "item", handle: "body", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") })],
    act("dropObject", { prop: "item", side: "right", holdSeconds: 0.4, openSeconds: 0.45 }));
  const sponge = object("item", "createCleaning", "sponge", -0.25, 0.3, 0, shelf, { mass: 0.03 });
  stage(sponge, [opening, act("pickUp", { prop: "item", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") })],
    act("washDish", {
      sponge: "item", side: "right",
      from: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.31) },
      to: { type: "world", transform: pose(-0.15, shelf - 0.055, 0.39) },
      count: 1, clear: 0.05, pace: { approach: 0.7, scrub: 0.8, lift: 0.5 },
    }));

  fixtures.set("holdHandles", {
    version: 3, seed: "holdHandles",
    // The study starts at the cart: `holdHandles` closes and opens its own grips.
    performers: [person("a", "m1", 0, -0.55, 0, [
      act("holdHandles", {
        on: "cart", left: "leftHandle", right: "rightHandle", transition: 0.75, duration: 3,
      }),
    ])],
    objects: [object("cart", "createCart", "trolley", 0, 0, 0, 0, PROFILE_SPECIMENS.trolley)], mutuals: [],
  });

  return fixtures;
}
