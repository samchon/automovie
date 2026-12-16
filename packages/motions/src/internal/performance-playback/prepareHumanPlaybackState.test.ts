import { AutoMovieCoreEntity } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPose,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanRest } from "../../index";

import type { IMotionTraceEvent } from "../motion-compiler/trace/IMotionTraceEvent";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { preparedCurve } from "../test/motions/preparedCurve";
import { preparedMotion } from "../test/motions/preparedMotion";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanPlaybackState } from "./prepareHumanPlaybackState";

describe("prepareHumanPlaybackState", () => {
  test("retains independent layers and reports each conflicting anchor without replacing its original cues", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const layer: IAutoMovieMotionHumanLayer = {
      name: "observer",
      prepare: (): ReturnType<typeof preparedMotion.part> => preparedMotion.part(),
    };
    const state: IHumanPerformanceState = prepareHumanPlaybackState({
      seed: "layer-collisions",
      performers: [performer("solo", body, 0)],
      composition: AutoMovieMotionHumanChain.subject("solo").play({
        name: "idle",
        params: {},
        template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared =>
          holdRoot(context),
      }).node,
      cues: { tape: [{ name: "beat", time: 0.5 }] },
      layers: {
        solo: [
          { layer, anchor: "first", start: 0, end: 0.25 },
          { layer, anchor: "first", start: 0.25, end: 0.5 },
          { layer, anchor: "tape", start: 0.5, end: 0.75 },
          { layer, anchor: "last", start: 0.75, end: 1 },
        ],
      },
    });
    assert.deepEqual(state.diagnostics?.map(({ axis, value, performer }: IAutoMovieMotionError): unknown[] =>
      [axis, value, performer]), [["layers", "first", "solo"], ["layers", "tape", "solo"]]);
    assert.equal(state.people[0]!.layers.length, 2);
    assert.equal(state.layered[0]!.layers[0]!.cues?.at(-1)?.time, 0.25);
    assert.equal(state.layered[0]!.layers[1]!.cues?.[0]?.time, 0.75);
    assert.equal(state.cues.tape?.[0]?.name, "beat");
  });

  test("records a refused force once at its played onset across provisional and final reads", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const state: IHumanPerformanceState = prepareHumanPlaybackState({
      seed: "refused-force",
      performers: [performer("solo", body, 0)],
      composition: AutoMovieMotionHumanChain.subject("solo").play({
        name: "pull",
        params: {},
        template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => ({
          ...holdRoot(context),
          forces: [{
            kind: "sustained",
            subject: "absent",
            at: "wristRight",
            start: 0.25,
            end: 0.75,
            force: { x: 0, y: 0, z: 10 },
          }],
        }),
      }).node,
    });
    assert.equal(state.forces.length, 0);
    assert.equal(state.diagnostics?.length, 1);
    assert.equal(state.diagnostics?.[0]?.axis, "forces[0].subject");
    assert.equal(state.diagnostics?.[0]?.value, "absent");
    assert.equal(state.diagnostics?.[0]?.location?.filmTime, 0.25);
  });

  test.each([false, true])("reconciles a cued entity and an exerted force in two state builds without replanning uncued entities or unaffected performers (trace %s)", async (enabled: boolean) => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const counts = {
      builds: 0,
      horsePlans: 0,
      wagonPlans: 0,
      riderPlacements: 0,
      toriPlacements: 0,
      ukePlacements: 0,
      bystanderPlacements: 0,
    };
    const horseSeen: number[] = [];
    const ukeForces: number[] = [];

    const pull: IAutoMovieMotionHumanForceSustainedInput = {
      kind: "sustained",
      subject: "uke",
      at: "wristRight",
      start: 0.25,
      end: 0.75,
      force: { x: 0, y: 0, z: 120 },
    };

    const horseModel: IAutoMovieEntity = oneLinkEntity("horse");
    const wagonModel: IAutoMovieEntity = oneLinkEntity("wagon");
    const horse: IAutoMovieMotionHumanPerformance.IEntity = {
      id: "horse",
      model: horseModel,
      plan({ cues }): IAutoMovieMotionEntityPlan {
        ++counts.horsePlans;
        return stationaryEntity(horseModel, cues.length === 0 ? 0 : 0.5);
      },
    };
    const wagon: IAutoMovieMotionHumanPerformance.IEntity = {
      id: "wagon",
      model: wagonModel,
      plan(): IAutoMovieMotionEntityPlan {
        ++counts.wagonPlans;
        return stationaryEntity(wagonModel, 3);
      },
    };

    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "joint-reconcile",
      performers: [
        performer("rider", body, 0),
        performer("tori", body, 2),
        performer("uke", body, 3),
        performer("bystander", body, 6),
      ],
      entities: [horse, wagon],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("rider").play({
            name: "cueHorse",
            params: {},
            reads: ["horse"],
            template(context): IAutoMovieMotionHumanPrepared {
              if (context.settled !== true) ++counts.riderPlacements;
              const x: number = context.entity!("horse").root(context.offset).position.x;
              if (context.settled !== true) horseSeen.push(x);
              return {
                ...holdRoot(context, x),
                cues: [{ entity: "horse", name: "trot", time: 0.5 }],
              };
            },
          }).node,
          AutoMovieMotionHumanChain.subject("tori").play({
            name: "pullPartner",
            params: {},
            template(context): IAutoMovieMotionHumanPrepared {
              if (context.settled !== true) ++counts.toriPlacements;
              return { ...holdRoot(context), forces: [pull] };
            },
          }).node,
          AutoMovieMotionHumanChain.subject("uke").play({
            name: "receivePull",
            params: {},
            template(context): IAutoMovieMotionHumanPrepared {
              if (context.settled !== true) ++counts.ukePlacements;
              const active = context.forces?.(0, 1) ?? [];
              if (context.settled !== true) ukeForces.push(active.length);
              return holdRoot(context);
            },
          }).node,
          AutoMovieMotionHumanChain.subject("bystander").play({
            name: "idleWatch",
            params: {},
            template(context): IAutoMovieMotionHumanPrepared {
              if (context.settled !== true) ++counts.bystanderPlacements;
              return holdRoot(context);
            },
          }).node,
        ],
      },
      rules: [
        {
          id: "count-state-builds",
          check({ index }): string | null {
            if (index === 0) ++counts.builds;
            return null;
          },
        },
      ],
    };

    const events: IMotionTraceEvent[] = [];
    const state = prepareHumanPlaybackState(input, enabled
      ? { root: 5, generation: 9, trace: (event) => events.push(event) }
      : undefined);
    if (enabled) {
      const placements = events.filter((item) => item.execution?.stage === "placement" && item.type === "retained");
      assert.deepEqual([...new Set(placements.map((item) => item.execution?.pass))], [0, 1]);
      assert.ok(events.some((item) => item.execution?.stage === "settlement" && item.execution.pass === 1));
      const addresses = placements.map((item) => [
        item.execution?.pass, item.slot, item.execution?.attempt,
      ].join("/"));
      assert.equal(new Set(addresses).size, addresses.length);
    }
    // Nested entity + force passes previously built 4 full states; joint
    // reconciliation converges in 2 builds.
    assert.equal(counts.builds, 2);
    // Only the cued entity replans; the uncued independent entity plans once.
    assert.equal(counts.horsePlans, 2);
    assert.equal(counts.wagonPlans, 1);
    // Affected performers (rider reading horse, uke receiving force) place twice;
    // independent bystander and unaffected force-exerting tori place once.
    assert.equal(counts.riderPlacements, 2);
    assert.equal(counts.ukePlacements, 2);
    assert.equal(counts.bystanderPlacements, 1);
    assert.equal(counts.toriPlacements, 1);
    assert.deepEqual(horseSeen, [0, 0.5]);
    assert.deepEqual(ukeForces, [0, 1]);
    assert.equal(state.entities[0]!.reader!.root(0).position.x, 0.5);
    assert.equal(state.entities[1]!.reader!.root(0).position.x, 3);
    assert.equal(state.forces.length, 1);
    assert.equal(state.placement, undefined);
  });

  test("replans only the moving support, its rider and the inherited exit pose", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const belt: IAutoMovieEntity = oneLinkEntity("belt");
    const deck: IAutoMovieEntity = oneLinkEntity("deck");
    const first: number[] = [];
    const moved: number[] = [];
    const inherited: number[] = [];
    const plans: string[] = [];
    const referencePasses: string[] = [];
    const support: IAutoMovieMotionHumanPerformance.IEntity = {
      id: "belt",
      model: belt,
      plan({ cues }: IAutoMovieMotionHumanPerformance.IEntityInput): IAutoMovieMotionEntityPlan {
        plans.push("belt");
        const speed: number = cues.length === 0 ? 0 : 0.25;
        return travel(belt, speed);
      },
    };
    const platform: IAutoMovieMotionHumanPerformance.IEntity = {
      id: "deck",
      model: deck,
      reads: ["belt"],
      plan({ entity }: IAutoMovieMotionHumanPerformance.IEntityInput): IAutoMovieMotionEntityPlan {
        plans.push("deck");
        return travel(deck, entity("belt").root(1).position.x);
      },
    };
    function travel(model: IAutoMovieEntity, speed: number): IAutoMovieMotionEntityPlan {
      return {
        ...stationaryEntity(model, 0),
        pose: (t: number): IAutoMovieMotionPose => ({
          root: {
            position: { x: speed * t, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          links: {},
          travels: {},
        }),
      };
    }

    function place(full: boolean): IHumanPerformanceState {
      const input: IAutoMovieMotionHumanPerformance.IInput = {
        seed: "moving-platform",
        performers: [performer("rider", body, 0)],
        entities: [platform, support],
        composition: AutoMovieMotionHumanChain.subject("rider")
          .play({
            name: "rest",
            params: { left: "hip" as const, right: "hip" as const, hold: 1 },
            template(context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>): ReturnType<typeof AutoMovieMotionHumanRest.rest> {
              if (full) referencePasses.push(context.settled ? "arm-settle" : "arm");
              else first.push(context.offset);
              return AutoMovieMotionHumanRest.rest(context);
            },
          })
          .play({
            name: "ride",
            params: {},
            reads: ["deck"],
            template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
              const reader: IAutoMovieMotionEntityReader = context.entity!("deck");
              const dx: number = reader.root(context.offset + 1).position.x -
                reader.root(context.offset).position.x;
              if (full) referencePasses.push(context.settled ? "ride-settle" : "ride");
              else moved.push(dx);
              const { translation } = context.entry.pose.root!;
              return {
                ...preparedMotion.of([{
                  type: "root", start: 0, end: 1,
                  position: preparedCurve.line(1,
                    [translation.x, translation.y, translation.z],
                    [translation.x + dx, translation.y, translation.z],
                  ),
                  rotation: preparedCurve.yaw(1, 0),
                }]),
                cues: [{ entity: "belt", name: "start", time: 0 }],
              };
            },
          })
          .play({
            name: "exit",
            params: {},
            template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
              if (full) referencePasses.push(context.settled ? "exit-settle" : "exit");
              else inherited.push(context.entry.pose.root!.translation.x);
              return holdRoot(context);
            },
          }).node,
      };
      return full
        ? new HumanPerformanceState(input, [platform, support].map(
            (entity: IAutoMovieMotionHumanPerformance.IEntity): IAutoMovieMotionHumanPerformanceState.IPlannedEntity => ({
              entity,
              reader: AutoMovieCoreEntity.prepareReader(travel(entity.model, 0.25)),
            }),
          ))
        : prepareHumanPlaybackState(input);
    }
    const selected: IHumanPerformanceState = place(false);
    const reference: IHumanPerformanceState = place(true);
    assert.deepEqual(selected.diagnostics, []);
    assert.deepEqual(reference.diagnostics, []);
    const actual: readonly IAutoMovieMotionHumanSegment[] = selected.people[0]!.segments;
    const expected: readonly IAutoMovieMotionHumanSegment[] = reference.people[0]!.segments;
    assert.deepEqual(referencePasses, [
      "arm", "ride", "exit", "arm-settle", "ride-settle", "exit-settle",
    ]);
    assert.equal(actual.length, 3);
    for (const [i, segment] of actual.entries()) {
      const other: IAutoMovieMotionHumanSegment = expected[i]!;
      assert.equal(segment.entryTime, other.entryTime);
      assert.equal(segment.end, other.end);
      assert.deepEqual(segment.motion.events, other.motion.events);
      for (const part of [0, 1, 0.5, 0.75, 0.5, 0]) {
        const t: number = segment.entryTime + part * (segment.end - segment.entryTime);
        assert.deepEqual(segment.composed.read(t).posture, other.composed.read(t).posture);
      }
    }
    const ride: IAutoMovieMotionHumanSegment = actual[1]!;
    const x: number = ride.context.entry.pose.root!.translation.x;
    assert.equal(ride.composed.read(ride.entryTime + 0.5).posture.root.x, x + 0.125);
    assert.equal(ride.composed.read(ride.end).posture.root.x, x + 0.25);
    assert.deepEqual(plans, ["belt", "deck", "belt", "deck"]);
    assert.deepEqual({ first, moved, inherited }, {
      first: [0], moved: [0, 0.25], inherited: [x, x + 0.25],
    });
  });

  test("refuses shifting forces even when a cued entity is present in the same take", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const horseModel: IAutoMovieEntity = oneLinkEntity("horse");
    const horse: IAutoMovieMotionHumanPerformance.IEntity = {
      id: "horse",
      model: horseModel,
      plan({ cues }): IAutoMovieMotionEntityPlan {
        return stationaryEntity(horseModel, cues.length === 0 ? 0 : 0.25);
      },
    };
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "shifting-force-with-cue",
      performers: [performer("rider", body, 0), performer("uke", body, 2)],
      entities: [horse],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("rider").play({
            name: "cueAndShift",
            params: {},
            reads: ["horse"],
            template(context): IAutoMovieMotionHumanPrepared {
              const seen = context.forces?.(0, 1) ?? [];
              const pull: IAutoMovieMotionHumanForceSustainedInput = {
                kind: "sustained",
                subject: "rider",
                at: "wristRight",
                start: 0.2,
                end: seen.length === 0 ? 0.6 : 0.8,
                force: { x: 0, y: 0, z: 50 },
              };
              return {
                ...holdRoot(context),
                cues: [{ entity: "horse", name: "trot", time: 0.5 }],
                forces: [pull],
              };
            },
          }).node,
          AutoMovieMotionHumanChain.subject("uke").play({
            name: "idle",
            params: {},
            template: (context) => holdRoot(context),
          }).node,
        ],
      },
    };

    const state = prepareHumanPlaybackState(input);
    assert.ok(state.diagnostics?.some(({ kind, axis }) => kind === "participant" && axis === "forces"));
  });

  test("takes one state build on the no-force, no-cue path", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    let builds: number = 0;
    let entityPlans: number = 0;
    const wagonModel: IAutoMovieEntity = oneLinkEntity("wagon");
    const state = prepareHumanPlaybackState({
      seed: "single-pass",
      performers: [performer("solo", body, 0)],
      entities: [
        {
          id: "wagon",
          model: wagonModel,
          plan(): IAutoMovieMotionEntityPlan {
            ++entityPlans;
            return stationaryEntity(wagonModel, 1);
          },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("solo").play({
        name: "idle",
        params: {},
        template: (context) => holdRoot(context),
      }).node,
      rules: [
        {
          id: "count-single",
          check({ index }): string | null {
            if (index === 0) ++builds;
            return null;
          },
        },
      ],
    });
    assert.equal(builds, 1);
    assert.equal(entityPlans, 1);
    assert.equal(state.entities[0]!.reader!.root(0).position.x, 1);
  });
});

function performer(
  subject: string,
  body: IAutoMovieMotionHumanBody,
  x: number,
): IAutoMovieMotionHumanPerformance.IInput["performers"][number] {
  return {
    subject,
    body,
    at: { x, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
}

function holdRoot(
  context: IAutoMovieMotionHumanActionContext,
  dx: number = 0,
): IAutoMovieMotionHumanPrepared {
  const end: number = 1;
  const { translation, rotation } = context.entry.pose.root!;
  return {
    ...preparedMotion.of([
      {
        type: "root",
        start: 0,
        end,
        position: preparedCurve.held(translation.x + dx, translation.y, translation.z),
        rotation: {
          times: [0, end],
          width: 4,
          degree: 0,
          coefficients: [0, 0, 0],
          origins: [rotation.x, rotation.y, rotation.z, rotation.w],
        },
      },
    ]),
    end,
  };
}

function oneLinkEntity(id: string): IAutoMovieEntity {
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
  };
}

function stationaryEntity(
  entity: IAutoMovieEntity,
  x: number,
): IAutoMovieMotionEntityPlan {
  return {
    entity,
    start: 0,
    end: 5,
    pose: () => ({
      root: {
        position: { x, y: 0, z: 0 },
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
