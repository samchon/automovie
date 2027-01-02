import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHousehold } from "../../../../templates/everyday/tasks/AutoMovieMotionHousehold";
import { AutoMovieMotionGesture } from "../../../../templates/expression/expressive/AutoMovieMotionGesture";
import { AutoMovieMotionTraversal } from "../../../../templates/locomotion/walking/AutoMovieMotionTraversal";
import { AutoMovieMotionWalk } from "../../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { createBipedRig } from "./createBipedRig";
import { createDeckRig } from "./createDeckRig";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

function singleActorStaging(
  id: string,
  endSecond: number,
  actStatement: IAutoMovieStagingStatement,
  extraStatements: readonly IAutoMovieStagingStatement[] = [],
): IAutoMovieStaging {
  return {
    type: "staging",
    id,
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("stop"),
    bodies: [
      {
        id: "floor",
        fixed: true,
        rig: createDeckRig("floor", 12),
        start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } },
      },
      {
        id: "actor",
        rig: createBipedRig("actor"),
        start: {
          in: { type: "world" },
          place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
        },
      },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: endSecond } },
      actStatement,
      ...extraStatements,
    ],
  };
}

export interface IDeclarativeScenario {
  readonly name: string;
  readonly staging: IAutoMovieStaging;
  readonly actors: readonly string[];
  readonly endSecond: number;
}

/**
 * Staged verification scenarios exercising every locomotion-manipulation, daily work-loop,
 * and conversational gesture template added in Issue #9581.
 */
export function buildDeclarativeTemplateScenarios(): readonly IDeclarativeScenario[] {
  const start = instantRef("start");
  const traversalScenarios: readonly IDeclarativeScenario[] = [
    {
      name: "traversal.trayCarry",
      endSecond: 2.4,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-tray-carry",
        2.4,
        AutoMovieMotionTraversal.trayCarry({
          id: "tray",
          from: start,
          body: "actor",
          distance: 1.2,
          steps: 4,
          duration: 2.4,
        }),
      ),
    },
    {
      name: "traversal.stairCarry",
      endSecond: 2.6,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-stair-carry",
        2.6,
        AutoMovieMotionTraversal.stairCarry({
          id: "stair",
          from: start,
          body: "actor",
          distance: 1.0,
          rise: 0.14,
          steps: 4,
          duration: 2.6,
        }),
      ),
    },
    {
      name: "traversal.stridePick",
      endSecond: 2.4,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-stride-pick",
        2.4,
        AutoMovieMotionTraversal.stridePick({
          id: "pick",
          from: start,
          body: "actor",
          distance: 1.1,
          steps: 3,
          duration: 2.4,
        }),
      ),
    },
    {
      name: "traversal.passBy",
      endSecond: 2.4,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-pass-by",
        2.4,
        AutoMovieMotionTraversal.passBy({
          id: "pass",
          from: start,
          body: "actor",
          distance: 1.2,
          sidestep: 0.3,
          duration: 2.4,
        }),
      ),
    },
    {
      name: "traversal.duckWalk",
      endSecond: 2.4,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-duck-walk",
        2.4,
        AutoMovieMotionTraversal.duckWalk({
          id: "duck",
          from: start,
          body: "actor",
          distance: 1.1,
          steps: 4,
          duration: 2.4,
        }),
      ),
    },
    {
      name: "traversal.aboutFace",
      endSecond: 1.8,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-about-face",
        1.8,
        AutoMovieMotionTraversal.aboutFace({
          id: "turn",
          from: start,
          body: "actor",
          duration: 1.8,
          direction: "left",
        }),
      ),
    },
    {
      name: "traversal.balanceStep",
      endSecond: 2.5,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-balance-step",
        2.5,
        AutoMovieMotionTraversal.balanceStep({
          id: "balance",
          from: start,
          body: "actor",
          distance: 1.1,
          steps: 4,
          duration: 2.5,
          bank: 10,
        }),
      ),
    },
    {
      name: "traversal.vaultStep",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-vault-step",
        2.0,
        AutoMovieMotionTraversal.vaultStep({
          id: "vault",
          from: start,
          body: "actor",
          distance: 1.1,
          clearance: 0.32,
          duration: 2.0,
        }),
      ),
    },
  ];

  const householdScenarios: readonly IDeclarativeScenario[] = [
    {
      name: "household.wipeSurface",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-wipe-surface",
        2.0,
        AutoMovieMotionHousehold.wipeSurface({
          id: "wipe",
          from: start,
          body: "actor",
          period: 0.8,
          count: 2,
        }),
      ),
    },
    {
      name: "household.stirVessel",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-stir-vessel",
        2.0,
        AutoMovieMotionHousehold.stirVessel({
          id: "stir",
          from: start,
          body: "actor",
          period: 0.8,
          count: 2,
        }),
      ),
    },
    {
      name: "household.rollDough",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-roll-dough",
        2.0,
        AutoMovieMotionHousehold.rollDough({
          id: "roll",
          from: start,
          body: "actor",
          period: 0.9,
          count: 2,
        }),
      ),
    },
    {
      name: "household.chopBoard",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-chop-board",
        2.0,
        AutoMovieMotionHousehold.chopBoard({
          id: "chop",
          from: start,
          body: "actor",
          period: 0.6,
          count: 3,
        }),
      ),
    },
    {
      name: "household.rakeSweep",
      endSecond: 2.2,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-rake-sweep",
        2.2,
        AutoMovieMotionHousehold.rakeSweep({
          id: "rake",
          from: start,
          body: "actor",
          period: 1.0,
          count: 2,
        }),
      ),
    },
    {
      name: "household.handPump",
      endSecond: 2.0,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-hand-pump",
        2.0,
        AutoMovieMotionHousehold.handPump({
          id: "pump",
          from: start,
          body: "actor",
          period: 0.8,
          count: 2,
        }),
      ),
    },
    {
      name: "household.drawerReach",
      endSecond: 2.8,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-drawer-reach",
        2.8,
        AutoMovieMotionHousehold.drawerReach({
          id: "drawer",
          from: start,
          body: "actor",
          duration: 2.8,
        }),
      ),
    },
    {
      name: "household.tablePass",
      endSecond: 1.8,
      actors: ["giver", "receiver"],
      staging: {
        type: "staging",
        id: "scenario-table-pass",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef("stop"),
        bodies: [
          {
            id: "giver",
            fixed: true,
            rig: createBipedRig("giver"),
            start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } },
          },
          {
            id: "receiver",
            fixed: true,
            rig: createBipedRig("receiver"),
            start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 1.0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } } },
          },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "stop", at: { type: "second", second: 1.8 } },
          AutoMovieMotionHousehold.tablePass({
            id: "pass",
            from: start,
            giver: "giver",
            receiver: "receiver",
            duration: 1.8,
          }),
        ],
      },
    },
    {
      name: "household.highSeat.mount",
      endSecond: 1.6,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-high-seat-mount",
        1.6,
        AutoMovieMotionHousehold.highSeat({
          id: "mount",
          from: start,
          body: "actor",
          mode: "mount",
          duration: 1.6,
        }),
      ),
    },
    {
      name: "household.highSeat.dismountWalk",
      endSecond: 2.5,
      actors: ["actor"],
      staging: singleActorStaging(
        "scenario-high-seat-dismount",
        2.5,
        AutoMovieMotionHousehold.highSeat({
          id: "dismount",
          from: start,
          body: "actor",
          mode: "dismountWalk",
          duration: 2.5,
          distance: 1.0,
          steps: 3,
        }),
      ),
    },
  ];

  const gestureScenarios: readonly IDeclarativeScenario[] = (
    ["openPalm", "enumerate", "emphasize", "decline", "indicate", "offer"] as const
  ).map((kind) => ({
    name: `gesture.converse.${kind}`,
    endSecond: 2.2,
    actors: ["actor"],
    staging: singleActorStaging(
      `scenario-converse-${kind}`,
      2.2,
      AutoMovieMotionWalk.flat({
        id: "walkBase",
        from: start,
        body: "actor",
        distance: 1.0,
        steps: 4,
        duration: 2.2,
      }),
      [
        AutoMovieMotionGesture.converse({
          id: `say_${kind}`,
          from: start,
          body: "actor",
          kind,
          duration: 1.8,
        }),
      ],
    ),
  }));

  return [...traversalScenarios, ...householdScenarios, ...gestureScenarios];
}
