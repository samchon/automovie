import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceEntities } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceEntities";

/**
 * The performance plans its entities before its people, each after the
 * entities it reads, hands each cued entity the cues the placed actions give
 * it, and re-plans it once on that track; the aid may not depend on its own
 * effect.
 *
 * Scenarios, a horse and a cart that reads it, with a rider whose placed
 * action starts at film second 2, is active from 2 to 4, and cues the horse:
 *
 * 1. With no cue, the horse is planned before the cart, the cart reads the
 *    horse's reader, and the people are placed once.
 * 2. With cues `trot` at 0.5 s and `halt` at 1 s and an `ignored` cue at 3 s
 *    past the action's end, the people are placed twice and the horse's
 *    second plan reads the track `trot` at 2.5 s and `halt` at 3 s.
 * 3. When the second placement gives other cues, the performance is refused
 *    as `participant` on `cues`.
 * 4. A cart the rider leads is planned after the people, its plan reading the
 *    rider's reader; a person reading that cart is refused on `reads`.
 * 5. Refused: a cue to an unplaced id (`cues[0].entity`, naming the
 *    performer and action), a cycle of reads (`reads`), an entity reading an
 *    unknown id (`entities[i].reads`), a repeated id (`entities[1].id`),
 *    and a plan reading an entity it did not declare (`reads`).
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the plan order, the track, the two passes and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves probe entities and a probe placement through the planner and reads the calls, the tracks and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The track's seconds are the action's start plus each cue's second, kept inside the action's active span, by hand.
 */
export function test_motions_perform_entities(): void {
  const log: string[] = [];
  const tracks: (readonly IAutoMovieScheduleCue[])[] = [];
  const horse: IAutoMovieMotionHumanPerformance.IEntity = {
    id: "horse",
    model: body("horse"),
    plan: (input: IAutoMovieMotionHumanPerformance.IEntityInput): IAutoMovieMotionEntityPlan => {
      log.push("horse");
      tracks.push(input.cues);
      return still(body("horse"));
    },
  };
  let read: IAutoMovieMotionEntityReader | undefined;
  const cart: IAutoMovieMotionHumanPerformance.IEntity = {
    id: "cart",
    model: body("cart"),
    reads: ["horse"],
    plan: (input: IAutoMovieMotionHumanPerformance.IEntityInput): IAutoMovieMotionEntityPlan => {
      log.push("cart");
      read = input.entity("horse");
      return still(body("cart"));
    },
  };
  const input = (
    entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  ): IAutoMovieMotionHumanPerformance.IInput => ({
    seed: "unit",
    performers: [{ subject: "rider" } as never],
    composition: { nodes: [] } as never,
    entities,
  });

  let placed: number = 0;
  HumanPerformanceEntities.resolve(input([cart, horse]), (entities) => {
    ++placed;
    log.push(`place:${[...entities.keys()].join(",")}`);
    return state([]);
  });
  TestValidator.predicate(
    "entities plan before the people, the cart after the horse it reads",
    JSON.stringify(log) === JSON.stringify(["horse", "cart", "place:horse,cart"]) &&
      read?.entity === "horse" &&
      placed === 1,
  );

  log.length = 0;
  tracks.length = 0;
  placed = 0;
  const aids: IAutoMovieMotionHumanAuthoring.ICue[] = [
    { entity: "horse", name: "halt", seconds: 1 },
    { entity: "horse", name: "trot", seconds: 0.5 },
    { entity: "horse", name: "ignored", seconds: 3 },
  ];
  HumanPerformanceEntities.resolve(input([horse]), () => {
    ++placed;
    return state(aids);
  });
  TestValidator.predicate(
    "a cued entity is planned again on its track, the people placed twice",
    placed === 2 &&
      tracks.length === 2 &&
      tracks[0]!.length === 0 &&
      JSON.stringify(tracks[1]) ===
        JSON.stringify([
          { name: "trot", seconds: 2.5 },
          { name: "halt", seconds: 3 },
        ]),
  );

  const refusal = (run: () => unknown): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  // A cart the rider leads is planned after the people, on the rider's
  // placed reader; a person reading it is refused.
  log.length = 0;
  let leader: IAutoMovieMotionEntityReader | undefined;
  const ledCart: IAutoMovieMotionHumanPerformance.IEntity = {
    ...cart,
    reads: ["rider"],
    plan: (i: IAutoMovieMotionHumanPerformance.IEntityInput): IAutoMovieMotionEntityPlan => {
      log.push("cart");
      leader = i.entity("rider");
      return still(body("cart"));
    },
  };
  let given: ReadonlyMap<string, IAutoMovieMotionEntityReader> = new Map();
  HumanPerformanceEntities.resolve(input([horse, ledCart]), (entities) => {
    log.push(`place:${[...entities.keys()].join(",")}`);
    given = entities;
    return state([]);
  });
  TestValidator.predicate(
    "a performer-led entity is planned after the people, on the performer's reader",
    JSON.stringify(log) === JSON.stringify(["horse", "place:cart,horse", "cart"]) &&
      leader?.entity === "rider" &&
      given.get("cart")!.root(0).position.x === 0,
  );
  const reading = refusal(() =>
    HumanPerformanceEntities.resolve(input([ledCart]), (entities) => {
      entities.get("cart")!.root(0);
      return state([]);
    }),
  );
  TestValidator.predicate(
    "a person reading an entity a performer leads is refused",
    reading?.kind === "participant" && reading.axis === "reads",
  );
  let pass: number = 0;
  const shifting = refusal(() =>
    HumanPerformanceEntities.resolve(input([horse]), () =>
      state([{ entity: "horse", name: "trot", seconds: ++pass * 0.1 }]),
    ),
  );
  TestValidator.predicate(
    "cues that change with their entity's answer are refused",
    shifting?.kind === "participant" && shifting.axis === "cues",
  );

  const stray = refusal(() =>
    HumanPerformanceEntities.resolve(input([horse]), () =>
      state([{ entity: "dog", name: "sit", seconds: 0.5 }]),
    ),
  );
  const loop = refusal(() =>
    HumanPerformanceEntities.resolve(
      input([
        { ...horse, reads: ["cart"] },
        cart,
      ]),
      () => state([]),
    ),
  );
  const unknown = refusal(() =>
    HumanPerformanceEntities.resolve(input([{ ...horse, reads: ["mule"] }]), () => state([])),
  );
  const twice = refusal(() =>
    HumanPerformanceEntities.resolve(input([horse, horse]), () => state([])),
  );
  const sneaky = refusal(() =>
    HumanPerformanceEntities.resolve(
      input([
        horse,
        { ...cart, reads: [], plan: (i: IAutoMovieMotionHumanPerformance.IEntityInput) => (i.entity("horse"), still(body("cart"))) },
      ]),
      () => state([]),
    ),
  );
  TestValidator.equals(
    "each refusal on its axis",
    [
      [stray?.kind, stray?.axis, stray?.performer, stray?.act],
      [loop?.kind, loop?.axis],
      [unknown?.axis, twice?.axis, sneaky?.axis],
    ],
    [
      ["participant", "cues[0].entity", "rider", "wave"],
      ["participant", "reads"],
      ["entities[0].reads", "entities[1].id", "reads"],
    ],
  );
}

/*
 * A one-link entity with no sites, slots or effectors.
 */
function body(id: string): IAutoMovieEntity {
  return {
    id,
    profile: null,
    rig: {
      id,
      bones: [
        {
          bone: "body",
          parent: null,
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  } as IAutoMovieEntity;
}

/*
 * An entity standing still at the origin over the film.
 */
function still(entity: IAutoMovieEntity): IAutoMovieMotionEntityPlan {
  return {
    entity,
    from: 0,
    to: 10,
    pose: () => ({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: {},
    }),
    rate: () => null,
    cycles: [],
    instants: [],
  };
}

/*
 * A placed state whose rider performed one `wave` from film second 2 to 4,
 * giving the cues.
 */
function state(
  cues: readonly IAutoMovieMotionHumanAuthoring.ICue[],
): IAutoMovieMotionHumanPerformanceState {
  return {
    people: new Map([
      [
        "rider",
        {
          performer: { subject: "rider", body: {} },
          segments: [
            { name: "wave", start: 2, entryTime: 2, end: 4, plan: { cues } },
          ],
          overlays: [],
        },
      ],
    ]),
  } as unknown as IAutoMovieMotionHumanPerformanceState;
}
