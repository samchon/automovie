import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeRunnerSled,
} from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanScene,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { compositionIntents } from "../../internal/compositionIntents";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The stock scene templates realize their cue, outcome and outgoing state as
 * shipped actions, and their admission laws refuse impossible staging before
 * any motion is planned.
 *
 * Scenarios:
 *
 * 1. A look-back keeps its route as a head overlay on the walk, keeps the feet for
 *    a planted look, and turns the feet before settling for a step-turn.
 * 2. A retarget cuts the first pickup before its grip and takes the second. A
 *    novice rehearsal swing adds a stumble step the composed one lacks.
 * 3. A passage gives the priority actor the passage first and syncs the yielder's
 *    resumption to the passer's arrival; reversing priority swaps the roles
 *    only. A still listener answers the cue without a look.
 * 4. A held doorway starts with the helper's opening and syncs the rider's first
 *    stroke to it; an aid route pauses with an optional helper.
 * 5. Winter runs bind, ride and dismount on the named board, and sit, ride and
 *    rise on the sled.
 * 6. Household beats sit, open the lid only when closed and type; clear a mug into
 *    a receptacle; and wipe then stow a cloth.
 * 7. The doorway, snowboard and sled laws refuse an occupied pushing hand, feet
 *    off the bindings, a flat edge, an edge outside the ride, a carrier deck
 *    narrower than the hips, a carrier without rails, and an occupied gripping
 *    hand on a runner sled.
 */
export async function test_motions_scene_templates(): Promise<void> {
  const target: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "caller",
    region: "face",
  };
  const here: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const glance: string[] = capabilities(
    AutoMovieMotionHumanScene.lookBack(actor(), {
      type: "glance",
      target,
      cue: "signal",
      travel: { kind: "walk", params: { to: { x: 0, y: 0, z: 4 } } },
    }),
  );
  TestValidator.equals(
    "a glance rides the walk",
    glance.sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)),
    ["look", "walk"],
  );
  TestValidator.equals(
    "a planted look keeps the feet",
    capabilities(
      AutoMovieMotionHumanScene.lookBack(actor(), { type: "planted", target }),
    ),
    ["look"],
  );
  const turn: string[] = capabilities(
    AutoMovieMotionHumanScene.lookBack(actor(), {
      type: "stepTurn",
      target,
      cue: "seen",
      at: here,
      face: 180,
    }),
  );
  TestValidator.equals(
    "a step-turn turns the feet under a leading look, then settles",
    [
      turn.filter((name: string): boolean => name === "walk").length,
      turn.at(-1),
    ],
    [1, "look"],
  );

  const retarget: IAutoMovieIntent[] = intents(
    AutoMovieMotionHumanScene.retarget(actor(), {
      first: { prop: "cup", handle: "grip" },
      second: { prop: "glass", handle: "grip" },
      change: 0.3,
    }),
  );
  TestValidator.equals(
    "the corrected reach takes only the second prop",
    retarget.map((intent: IAutoMovieIntent): unknown => [
      intent.capability,
      (intent.parameters?.params as { prop?: string } | undefined)?.prop,
      intent.until,
    ]),
    [
      ["pickUp", "cup", { type: "share", share: 0.3 }],
      ["pickUp", "glass", undefined],
    ],
  );
  TestValidator.predicate(
    "a change outside the first reach refuses",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.retarget(actor(), {
          first: { prop: "cup", handle: "grip" },
          second: { prop: "glass", handle: "grip" },
          change: 1,
        }),
      "change",
    ),
  );
  function swing(style: "novice" | "composed"): string[] {
    return capabilities(
      AutoMovieMotionHumanScene.rehearsalSwing(actor(), {
        style,
        air: { x: 0.4, y: 1.4, z: 0.6 },
        cue: { of: "slate", event: "go" },
        settle: 0.5,
      }),
    );
  }
  TestValidator.equals("the novice stumbles before settling", swing("novice"), [
    "punch",
    "step",
    "stand",
  ]);
  TestValidator.equals(
    "the composed swing settles in place",
    swing("composed"),
    ["punch", "stand"],
  );

  function roles(
    priority: "first" | "second",
  ): IAutoMovieMotionHumanScene.IPassage {
    return {
      id: "door",
      priority,
      acknowledge: true,
      first: {
        subject: "ana",
        hold: { x: -1, y: 0, z: -1 },
        through: [
          { x: 0, y: 0, z: -0.5 },
          { x: 0, y: 0, z: 0.5 },
        ],
        exit: { x: 0, y: 0, z: 2 },
      },
      second: {
        subject: "ben",
        hold: { x: 1, y: 0, z: 1 },
        through: [
          { x: 0, y: 0, z: 0.5 },
          { x: 0, y: 0, z: -0.5 },
        ],
        exit: { x: 0, y: 0, z: -2 },
      },
    };
  }
  const [ana, ben] = AutoMovieMotionHumanScene.passage(roles("first"));
  TestValidator.equals(
    "the priority actor walks straight through",
    capabilities(ana),
    ["walk"],
  );
  TestValidator.equals(
    "the yielder holds, nods and resumes on the passer's arrival",
    [capabilities(ben), anchors(ben).at(-1)],
    [["walk", "gesture", "stand", "walk"], "door/ben/pass"],
  );
  // Ben holds at (1, 0, 1) and enters at (0, 0, 0.5): the direction
  // (-1, 0, -0.5) lies at atan2(-1, -0.5) = -116.565 05 degrees about +Y.
  const facing: number | undefined = (
    intents(ben)[0]!.parameters?.params as { face?: number } | undefined
  )?.face;
  TestValidator.predicate(
    "the yielder arrives facing the passage entry",
    facing !== undefined && Math.abs(facing - -116.56505117707799) < 1e-9,
  );
  const [anaYields] = AutoMovieMotionHumanScene.passage(roles("second"));
  TestValidator.equals(
    "reversed priority makes the first actor yield",
    capabilities(anaYields),
    ["walk", "gesture", "stand", "walk"],
  );
  TestValidator.equals(
    "a still listener answers without a look",
    capabilities(
      AutoMovieMotionHumanScene.respond(actor(), {
        speaker: "host",
        cue: { of: "lines", event: "toCarla" },
        response: { type: "still", hold: 1 },
      }),
    ),
    ["stand"],
  );

  const route: AutoMovieMotionHumanScene.IAssisted<AutoMovieMotionHumanChain> =
    AutoMovieMotionHumanScene.wheelchairRoute(actor(), {
      id: "office",
      doorway: {
        on: "chair",
        rims: { left: "leftRim", right: "rightRim" },
        approach: 0.3,
        push: 0.4,
        recovery: 0.4,
        through: "wall",
      },
      strokes: 2,
      leaf: {
        type: "held",
        helper: "porter",
        door: "door",
        handle: "lever",
        duration: 1.2,
      },
    });
  TestValidator.equals(
    "a helper opens the held leaf before the doorway stroke",
    [capabilities(route.helper!), capabilities(route.actor)],
    [["openDoor"], ["wheelchairDoorway", "handrimStroke", "handrimStroke"]],
  );
  const aid: AutoMovieMotionHumanScene.IAssisted<AutoMovieMotionHumanChain> =
    AutoMovieMotionHumanScene.aidRoute(actor(), {
      id: "hall",
      before: {
        kind: "cane",
        prop: "cane",
        stations: [{ x: 0, z: 1, seconds: 1 }],
      },
      pause: 0.8,
      after: {
        kind: "cane",
        prop: "cane",
        stations: [{ x: 0, z: 2, seconds: 1 }],
      },
      helper: { subject: "friend", from: "left" },
    });
  TestValidator.equals(
    "the aid route pauses between its legs and the helper comes at the pause",
    [capabilities(aid.actor), capabilities(aid.helper!)],
    [
      ["aidWalk", "stand", "aidWalk"],
      ["approach", "gesture"],
    ],
  );

  TestValidator.equals(
    "a snowboard run binds, rides and steps off the named board",
    capabilities(
      AutoMovieMotionHumanScene.snowboardRun(actor(), {
        id: "run",
        mount: here,
        ride: {
          on: "board",
          duration: 3,
          edge: "leftEdge",
          edgeAt: 1.5,
          snow: 0,
        },
        dismount: { x: 0.6, y: 0, z: 3 },
      }),
    ),
    ["supportStep", "snowboardRide", "supportStep"],
  );
  TestValidator.equals(
    "a sled run sits, rides and rises",
    capabilities(
      AutoMovieMotionHumanScene.sledRun(actor(), {
        id: "hill",
        ride: {
          seat: { at: here, yaw: 0, carrier: "sled" },
          hold: 4,
          deck: "top",
        },
      }),
    ),
    ["sledRide", "rise"],
  );

  const seat = { at: here, yaw: 0 };
  TestValidator.equals(
    "a closed laptop opens before typing; an open one does not",
    [
      capabilities(
        AutoMovieMotionHumanScene.laptopSession(actor(), {
          seat,
          laptop: "laptop",
          closed: 110,
          text: "fj",
        }),
      ),
      capabilities(
        AutoMovieMotionHumanScene.laptopSession(actor(), {
          seat,
          laptop: "laptop",
          closed: 0,
          text: "fj",
        }),
      ),
    ],
    [
      ["sit", "operate", "typeText"],
      ["sit", "typeText"],
    ],
  );
  const cleared: IAutoMovieIntent[] = intents(
    AutoMovieMotionHumanScene.clearMug(actor(), {
      mug: "mug",
      handle: "handle",
      walk: { to: { x: 1, y: 0, z: 0 } },
      deposit: { type: "receptacle", onto: { prop: "rack", point: "peg" } },
    }),
  );
  TestValidator.equals(
    "the mug is carried and set into the rack's socket",
    [
      cleared.map((intent: IAutoMovieIntent): string => intent.capability),
      (cleared.at(-1)!.parameters?.params as { type?: string }).type,
    ],
    [["pickUp", "walk", "putDown"], "socket"],
  );
  TestValidator.equals(
    "the cleanup contrast wipes with the cloth and stows it",
    capabilities(
      AutoMovieMotionHumanScene.wipeAndStow(actor(), {
        item: "cloth",
        handle: "grip",
        on: { kind: "point", at: { x: 0, y: 0.9, z: 0.4 }, frame: "world" },
        stow: { type: "mark", to: { x: 0.3, y: 0.9, z: 0.4 } },
      }),
    ),
    ["pickUp", "wipe", "putDown"],
  );

  await verifyAdmission();
}

function actor(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a");
}

function intents(chain: AutoMovieMotionHumanChain): IAutoMovieIntent[] {
  return compositionIntents(chain.node);
}

function capabilities(chain: AutoMovieMotionHumanChain): string[] {
  return intents(chain).map(
    (intent: IAutoMovieIntent): string => intent.capability,
  );
}

function anchors(chain: AutoMovieMotionHumanChain): (string | undefined)[] {
  return intents(chain).map(
    (intent: IAutoMovieIntent): string | undefined => intent.anchor,
  );
}

function refused(run: () => unknown, axis: string, value?: unknown): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === axis &&
      (value === undefined || error.value === value)
    );
  }
}

/** The admission laws refuse impossible staging before planning motion. */
async function verifyAdmission(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const doorway: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway> =
    motionActionContext(
      body,
      {
        on: "chair",
        rims: { left: "leftRim", right: "rightRim" },
        approach: 0.3,
        push: 0.4,
        recovery: 0.4,
        through: "wall",
      },
      { holds: { right: "cup" } },
    );
  TestValidator.predicate(
    "an occupied pushing hand refuses the doorway stroke",
    refused(
      (): unknown => AutoMovieMotionHumanScene.wheelchairDoorway.plan(doorway),
      "hand",
      "right",
    ),
  );

  const ride: IAutoMovieMotionHumanScene.ISnowboardRide = {
    on: "board",
    duration: 2,
    edge: "leftEdge",
    edgeAt: 1,
    snow: 0,
  };
  const base: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide> =
    motionActionContext(body, ride);
  function board(
    sites: Readonly<Record<string, IAutoMovieVector3>>,
    params: IAutoMovieMotionHumanScene.ISnowboardRide = ride,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide> {
    const rest: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    return {
      ...base,
      params,
      prop: (): IAutoMovieMotionHumanPropReader => ({
        prop: { subject: "board", frame: rest, points: {} },
        frame: (): IAutoMovieRigidTransform => rest,
        site: (id: string): IAutoMovieRigidTransform => {
          const point: IAutoMovieVector3 | undefined = sites[id];
          // As the performance's reader does, an undeclared point is refused.
          if (point === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "affordance",
              axis: "point",
              value: id,
              reason: `the prop board names no point ${id}`,
              fix: "name one of the prop's own points",
            });
          return { ...rest, position: point };
        },
      }),
    };
  }
  const left: IAutoMovieVector3 = base.entry.feet.left.ankle;
  const right: IAutoMovieVector3 = base.entry.feet.right.ankle;
  const bound: Readonly<Record<string, IAutoMovieVector3>> = {
    frontBinding: { ...left, y: 0 },
    rearBinding: { ...right, y: 0 },
  };
  TestValidator.predicate(
    "feet off the bindings refuse the ride",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.snowboardRide.plan(
          board({
            frontBinding: { x: 2, y: 0, z: 0 },
            rearBinding: { x: 2.4, y: 0, z: 0 },
          }),
        ),
      "on",
      "frontBinding",
    ),
  );
  TestValidator.predicate(
    "a flat board sets no edge",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.snowboardRide.plan(
          board({
            ...bound,
            leftEdge: { x: -0.12, y: 0, z: 0 },
            rightEdge: { x: 0.12, y: 0, z: 0 },
          }),
        ),
      "edge",
      "leftEdge",
    ),
  );
  TestValidator.predicate(
    "an edge after the ride ends refuses",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.snowboardRide.plan(
          board(bound, { ...ride, edgeAt: 3 }),
        ),
      "edgeAt",
    ),
  );

  // The runner sled seats its rider on the deck's top, `SEAT` ahead of the
  // deck's rear edge. A plain box carrier stands in only for the defects no
  // runner sled has: a deck narrower than the hips and missing side rails.
  const flyer: (typeof AutoMovieArchetypeRunnerSled.MODELS)["flexibleFlyer54"] =
    AutoMovieArchetypeRunnerSled.MODELS.flexibleFlyer54;
  function sled(
    carrier: IAutoMovieMotionHumanObject.IModel,
    deck: string,
    seat: IAutoMovieVector3,
    grip: IAutoMovieMotionHumanScene.ISledRide["grip"],
    holds?: { left?: string; right?: string },
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISledRide> {
    return motionActionContext(
      body,
      {
        seat: { at: seat, yaw: 0, carrier: "sled" },
        hold: 3,
        deck,
        ...(grip === undefined ? {} : { grip }),
      },
      {
        props: [
          AutoMovieMotionHumanObject.prop("sled", carrier, {
            at: { x: 0, y: 0, z: 0.5 },
            yaw: 0,
          }),
        ],
        ...(holds === undefined ? {} : { holds }),
      },
    );
  }
  // A carton's width band starts above the seated hips, so no carton is
  // narrower than them: the narrow deck keeps a carton's colliders and narrows
  // its top alone.
  const carton: IAutoMovieMotionHumanObject.IModel =
    AutoMovieArchetypeBox.create();
  const narrow: IAutoMovieMotionHumanObject.IModel = {
    hasArticulations: false,
    affordances: (carton.affordances ?? []).map(
      (site: IAutoMovieAffordance): IAutoMovieAffordance =>
        site.id === "top" ? { ...site, width: 0.2 } : site,
    ),
    shapes: (): IAutoMoviePhysicalShape[] => carton.shapes?.() ?? [],
  };
  TestValidator.predicate(
    "a deck narrower than the seated hips refuses",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.sledRide.plan(
          sled(narrow, "top", { x: 0, y: 0.2, z: 0.5 }, undefined),
        ),
      "deck",
      "top",
    ),
  );
  TestValidator.predicate(
    "a carrier without side rails cannot be gripped",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.sledRide.plan(
          sled(carton, "top", { x: 0, y: 0.2, z: 0.5 }, ["left"]),
        ),
      "grip",
      "leftRail",
    ),
  );
  TestValidator.predicate(
    "an occupied gripping hand refuses",
    refused(
      (): unknown =>
        AutoMovieMotionHumanScene.sledRide.plan(
          sled(
            AutoMovieArchetypeRunnerSled.create({ model: "flexibleFlyer54" }),
            "deck",
            {
              x: 0,
              y: flyer.height,
              z: 0.5 - flyer.length / 2 + AutoMovieArchetypeRunnerSled.SEAT,
            },
            ["right"],
            { right: "flask" },
          ),
        ),
      "grip",
      "right",
    ),
  );
}
