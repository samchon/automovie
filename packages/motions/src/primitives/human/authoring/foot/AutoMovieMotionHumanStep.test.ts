import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring, actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanStep as Step,
} from "../../../../index";
import { supportedPlay } from "../../../../internal/play/supportedPlay";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const location = here();

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation } };
}

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  options: { asBase?: boolean; props?: readonly IAutoMovieMotionPerformance.IProp[] } = {},
): IAutoMovieMotionPerformance {
  const asBase = options.asBase ?? true;
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `step-${operation.type}`,
    location,
    ...(options.props === undefined ? {} : { props: options.props }),
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: asBase
            ? { type: "input", operation: operation.type, name: "step" }
            : { type: "entered", props: {} },
          parts: asBase ? [] : [{ type: "input", operation: operation.type, name: "step" }],
          policy: {},
        },
        binding: { timing: { phases }, operands: { step: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

const BODIES = ["m-average", "f-small"] as const;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const ROOT: IMotionFeaturePoint = { type: "root" };
const SOLE_LEFT: IMotionFeaturePoint = { type: "socket", socket: "soleLeft" };
const SOLE_RIGHT: IMotionFeaturePoint = { type: "socket", socket: "soleRight" };
const soleOf = (side: AutoMovieHumanSide): IMotionFeaturePoint => (side === "left" ? SOLE_LEFT : SOLE_RIGHT);
const AHEAD = { x: 0, y: 0, z: 1 } as const;
/** The performer faces +Z, so their left is +X. */
const LEFT = { x: 1, y: 0, z: 0 } as const;

/** Play one step as what moves the whole body, twice, and list every promise it breaks. */
function stepped(
  name: string,
  body: (typeof BODIES)[number],
  base: IAutoMovieMotionHumanOperand<string>,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[],
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand.feature({
    name: `step-${name}-${body}`, location, promises,
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      ...supportedPlay({ name, phases, base, work: [], decisive: "end" }), id: "act", location,
    }),
  });
}

describe("AutoMovieMotionHumanStep", () => {
  test("over and measureOver cross a kerb and land both feet beyond it", () => {
    const kerb = AutoMovieMotionHumanObject.prop({
      id: "kerb",
      location,
      subject: AutoMovieArchetypeKerb.create({ location, kind: "kerb", height: 0.1 }),
      frame: { position: { x: 0, y: 0, z: 0.405 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) },
      fixed: true,
    });
    const over = Step.over<"leadToeOff" | "leadContact" | "trailToeOff" | "trailContact">({
      obstacle: "kerb",
      lead: "left",
      advance: 0.7,
      timing: { prepare: 0.1, leadSwing: 0.4, transfer: 0.2, trailSwing: 0.4, settle: 0.2 },
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    const phases = [
      { name: "leadToeOff", length: Step.measureOver(over, { start: "leadToeOff", end: "leadContact" }), fixed: true, event: false },
      { name: "leadContact", length: 0.2, fixed: true, event: false },
      { name: "trailToeOff", length: Step.measureOver(over, { start: "trailToeOff", end: "trailContact" }), fixed: true, event: false },
      { name: "trailContact", length: 0.2, fixed: true, event: false },
    ] as const;
    const performance = admit(over, phases, { props: [kerb] });
    const prepared = motionSession().motion.author.prepare(performance, {
      frames: [
        { type: "site", performer: "a", path: ["soleLeft"] },
        { type: "site", performer: "a", path: ["soleRight"] },
      ],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    const sample = readPerformance(prepared.value, prepared.value.interval.end);
    for (const site of ["soleLeft", "soleRight"] as const) {
      const frame = sample.performers[0]!.frames.find((row) => row.type === "site" && row.path[0] === site);
      assert.ok(frame !== undefined && frame.world.translation.z > 0.55, `${site}: ${frame?.world.translation.z}`);
    }
  });

  test("cross lands the chosen foot as far across and behind the other as it is told, on both sides", () => {
    for (const body of BODIES)
      for (const side of ["left", "right"] as const)
        for (const behind of [1, 0.4]) {
          const operation = Step.cross<"ready" | "leave" | "land" | "start" | "end">({
            side, by: 0.12, behind, lift: 0.015, start: "start", leave: "leave", time: "land",
          });
          const moved: IMotionFeaturePoint = soleOf(side);
          const planted: IMotionFeaturePoint = soleOf(side === "left" ? "right" : "left");
          assert.deepEqual(stepped(`cross-${side}-${behind}`, body, operation, [
            // The weight goes some 0.1 m to the side. Within a second that takes 0.6 m/s2 at most, and the pressure
            // under the feet then lies some 6 cm beyond the centre of mass, still inside the standing foot.
            { name: "ready", length: 1 }, { name: "leave", length: 0.6 }, { name: "land", length: 0.4 },
          ], [
            // The performer's left is +X, so the left foot crosses toward -X.
            {
              type: "past", point: moved, of: planted, along: { x: side === "left" ? -1 : 1, y: 0, z: 0 },
              during: actingDuring("land", "end"), minimum: 0.12 - SITE, maximum: 0.12 + SITE,
            },
            {
              type: "past", point: moved, of: planted, along: { x: 0, y: 0, z: -1 }, per: { measures: ["footLength"] },
              during: actingDuring("land", "end"), minimum: behind - 0.02, maximum: behind + 0.02,
            },
            { type: "travel", point: planted, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
          ]), [], `${body}, ${side}, ${behind}`);
        }
  });

  test("prepareWalk goes by the places on the way to its place and turns there as told", () => {
    for (const body of BODIES) {
      const { operation, clock } = Step.prepareWalk({
        to: { x: 0, y: 0, z: 2 }, via: [{ x: 0.6, y: 0, z: 1 }], face: 90, pace: { speed: 0.8, hipHeight: 0.9 },
      });
      assert.deepEqual(stepped("walk", body, operation, clock.phases, [
        { type: "travel", point: ROOT, along: AHEAD, from: actingEvent("start"), to: actingEvent("end"), minimum: 1.95, maximum: 2.05 },
        { type: "travel", point: ROOT, along: LEFT, from: actingEvent("start"), to: actingEvent("end"), minimum: -0.05, maximum: 0.05 },
        // Half way it is out toward the place it passes.
        {
          type: "travel", point: ROOT, along: LEFT, from: actingEvent("start"),
          to: { type: "share", from: actingEvent("start"), to: actingEvent("end"), share: 0.5 }, minimum: 0.3, maximum: 0.65,
        },
        // At 90 degrees the toes point to +X, ahead of the heel.
        {
          type: "past", as: "share", point: { type: "socket", socket: "toeLeft" }, of: { type: "socket", socket: "heelLeft" },
          along: LEFT, during: actingAt("end"), minimum: Math.cos(15 * Math.PI / 180),
        },
        { type: "end", base: "standing" },
      ]), [], body);
    }
    // A frame of the scene is the place itself, not a copy of where it stands.
    const mark = { type: "site", entity: "stage", site: "mark" } as const;
    const door = { type: "site", entity: "stage", site: "door" } as const;
    const { operation } = Step.prepareWalk({ to: mark, via: [door] });
    assert.deepEqual([operation.props.target, operation.props.via], [mark, [door]]);
  });

  test("approach stops the stated gap short of a point, and nearer when told so", () => {
    for (const body of BODIES)
      for (const gap of [0.5, 0.9]) {
        const { operation, clock } = Step.approach({
          target: { kind: "point", at: { x: 0, y: 0.9, z: 2 }, frame: "world" }, at: gap,
        });
        assert.deepEqual(stepped(`approach-${gap}`, body, operation, clock.phases, [
          {
            // The gap is measured from the front of the chest.
            type: "apart", on: "floor", a: { type: "region", region: "sternum" }, b: { type: "world", point: { x: 0, y: 0.9, z: 2 } },
            during: actingAt("end"), minimum: gap - 0.05, maximum: gap + 0.05,
          },
          { type: "end", base: "standing" },
        ]), [], `${body}, ${gap}`);
      }
  });

  test("lunge lands the leading foot ahead and brings it back, or keeps the lunge", () => {
    for (const body of BODIES)
      for (const side of ["left", "right"] as const)
        for (const back of [true, false]) {
          const leading: IMotionFeaturePoint = soleOf(side);
          const trailing: IMotionFeaturePoint = soleOf(side === "left" ? "right" : "left");
          const operation = Step.lunge<"go" | "landed" | "home" | "start" | "end">({
            side, travel: 0.4, start: "start", time: "landed", ...(back ? { back: "home" } : {}),
          });
          assert.deepEqual(stepped(`lunge-${side}-${back}`, body, operation, [
            { name: "go", length: 0.6 }, { name: "landed", length: 0.7 }, { name: "home", length: 0.4 },
          ], [
            { type: "travel", point: leading, along: AHEAD, from: actingEvent("start"), to: actingEvent("landed"), minimum: 0.4 - SITE, maximum: 0.4 + SITE },
            { type: "travel", point: leading, along: AHEAD, from: actingEvent("start"), to: actingEvent("home"), minimum: (back ? 0 : 0.4) - SITE, maximum: (back ? 0 : 0.4) + SITE },
            { type: "travel", point: { type: "joint", bone: "hips" }, along: AHEAD, from: actingEvent("start"), to: actingEvent("landed"), minimum: 0.1 },
            { type: "travel", point: trailing, along: AHEAD, from: actingEvent("start"), to: actingEvent("landed"), minimum: -SITE, maximum: SITE },
          ]), [], `${body}, ${side}, ${back}`);
        }
  });

  test("shuffle takes both feet the stated way without crossing them", () => {
    for (const body of BODIES)
      for (const way of [1, -1]) {
        const operation = Step.shuffle<"lead" | "landed" | "closed" | "start" | "end">({
          travel: { x: 0.3 * way, y: 0, z: 0 }, first: way > 0 ? "left" : "right", start: "start", end: "landed",
          follow: { type: "step", start: "landed", end: "closed" },
        });
        assert.deepEqual(stepped(`shuffle-${way}`, body, operation, [
          { name: "lead", length: 0.5 }, { name: "landed", length: 0.5 }, { name: "closed", length: 0.3 },
        ], [
          ...[SOLE_LEFT, SOLE_RIGHT].map((point): IMotionFeaturePromise => ({
            type: "travel", point, along: LEFT, from: actingEvent("start"), to: actingEvent("closed"),
            minimum: 0.3 * way - SITE, maximum: 0.3 * way + SITE,
          })),
          { type: "past", point: SOLE_LEFT, of: SOLE_RIGHT, along: LEFT, during: actingDuring("start", "end"), minimum: 0.05 },
        ]), [], `${body}, ${way}`);
      }
  });

  test("slip slides both soles down the incline as gravity and friction have it", () => {
    const tilt = 12;
    const friction = 0.1;
    const [sine, cosine] = [Math.sin(tilt * Math.PI / 180), Math.cos(tilt * Math.PI / 180)];
    // From rest over one second: half of g (sin - mu cos), seen from above.
    const ahead = 9.80665 * (sine - friction * cosine) / 2 * cosine;
    for (const body of BODIES) {
      const operation = Step.slip<"slide" | "start" | "end">({
        plane: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(tilt),
        },
        friction, start: "start", end: "end",
      });
      assert.deepEqual(stepped("slip", body, operation, [{ name: "slide", length: 1 }], [
        ...[SOLE_LEFT, SOLE_RIGHT].map((point): IMotionFeaturePromise => ({
          type: "travel", point, along: AHEAD, from: actingEvent("start"), to: actingEvent("end"), minimum: ahead - 0.02, maximum: ahead + 0.02,
        })),
      ]), [], body);
    }
  });

  test("climb takes the body up the flight's height and stands on its last tread", () => {
    for (const body of BODIES)
      for (const lead of ["left", "right"] as const) {
        const climb = Step.climb<"ascend" | "arrived" | "end">({
          count: 4, riser: 0.17, tread: 0.28, direction: "up", pattern: "stepOverStep", lead,
          steps: { period: 0.6, swing: 0.4, settle: 0.3, clearance: 0.03, edge: 0.02 }, end: "arrived",
        });
        assert.deepEqual(stepped(`climb-${lead}`, body, climb, [
          { name: "ascend", length: Step.climbing(climb, { end: "arrived" }), fixed: true },
          { name: "arrived", length: Step.climbing(climb, { start: "arrived" }), fixed: true },
        ], [
          ...[SOLE_LEFT, SOLE_RIGHT].map((point): IMotionFeaturePromise => ({
            type: "travel", point, measure: "height", from: actingEvent("start"), to: actingEvent("end"),
            minimum: 4 * 0.17 - SITE, maximum: 4 * 0.17 + SITE,
          })),
          // Four treads and the foot that is brought beside the other on the last one take 0.6 s each.
          { type: "last", from: actingEvent("start"), to: actingEvent("arrived"), minimum: 5 * 0.6 - 0.05, maximum: 5 * 0.6 + 0.05 },
          { type: "end", base: "standing" },
        ]), [], `${body}, ${lead}`);
      }
  });

  test("prepareLocomote covers the stated distance the stated way", () => {
    for (const body of BODIES)
      for (const [azimuth, along] of [[0, AHEAD], [180, { x: 0, y: 0, z: -1 }]] as const) {
        const { operation, clock } = Step.prepareLocomote({ mode: "walk", straight: { azimuth, distance: 1.2 } });
        assert.deepEqual(stepped(`locomote-${azimuth}`, body, operation, clock.phases, [
          { type: "travel", point: ROOT, along, from: actingEvent("start"), to: actingEvent("end"), minimum: 1.15, maximum: 1.25 },
          { type: "end", base: "standing" },
        ]), [], `${body}, ${azimuth}`);
      }
  });

  test("toward travels straight to a world frame with explicit step dimensions", () => {
    const target = world({ x: 0, y: 0, z: 1.2 });
    const operation = Step.toward<"walk" | "start" | "end">({
      target,
      start: "start",
      end: "end",
    });
    const performance = admit(operation, [
      { name: "walk", length: { type: "operation", operation }, fixed: true, event: false },
    ]);
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    assert.ok(prepared.value.footfalls.length > 0);
    const end = readPerformance(prepared.value, prepared.value.interval.end).performers[0]!.root.position;
    assert.ok(AutoMovieGeometryVector3.horizontalDistance(end, target.transform.position) <= 0.05);
  });

  test("climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations", () => {
    const climb = Step.climb<"ascend" | "arrived" | "end">({
      count: 4,
      riser: 0.17,
      tread: 0.28,
      direction: "up",
      pattern: "stepOverStep",
      lead: "left",
      steps: { period: 0.6, swing: 0.4, settle: 0.3, clearance: 0.03, edge: 0.02 },
      end: "arrived",
    });
    assert.equal(climb.type, "stepClimb");
    assert.deepEqual(Step.climbing(climb, { end: "arrived" }), {
      type: "operation",
      operation: climb,
      end: "arrived",
    });
    admit(climb, [
      { name: "ascend", length: Step.climbing(climb, { end: "arrived" }), fixed: true },
      { name: "arrived", length: Step.climbing(climb, { start: "arrived" }), fixed: true },
    ]);

    const walk = Step.prepareWalk({ to: { x: 0, y: 0, z: 1.2 }, face: 90, pace: { speed: 0.8, hipHeight: 0.9 } });
    assert.equal(walk.operation.type, "travel");
    assert.deepEqual(walk.operation.props.arrivalFacing, { type: "yaw", yaw: 90 });
    admit(walk.operation, walk.clock.phases);

    const approached = Step.approach({
      target: { kind: "point", at: { x: 0, y: 0.9, z: 2 }, frame: "world" },
      at: 0.5,
    });
    assert.equal(approached.operation.type, "travel");
    assert.equal(approached.operation.props.gap?.distance, 0.5);
    admit(approached.operation, approached.clock.phases);

    const follow = Step.follow<"walk" | "start" | "end">({
      partner: "b",
      anchor: "walkB",
      start: "start",
      end: "end",
    });
    assert.equal(follow.type, "stepLocomote");
    assert.deepEqual(follow.props.entrain, { partner: "b", anchor: "walkB" });
    admit(follow, [{ name: "walk", length: 2, fixed: true }], { asBase: false });

    const lunge = Step.lunge<"lunge" | "back" | "start" | "end">({
      side: "left",
      travel: 0.3,
      start: "start",
      time: "lunge",
      back: "back",
    });
    assert.equal(lunge.type, "stepLunge");
    admit(lunge, [
      { name: "lunge", length: 0.5, fixed: true },
      { name: "back", length: 0.5, fixed: true },
    ], { asBase: false });

    const capture = Step.capture<"disturbed" | "end">({
      impulse: { x: 0, y: 0, z: 5 },
      time: "disturbed",
      end: "end",
    });
    assert.equal(capture.type, "answerForce");
    assert.equal(capture.props.outcome, "resist");
    admit(capture, [{ name: "disturbed", length: 1, fixed: true }], { asBase: false });

    const shuffle = Step.shuffle<"leadStart" | "step" | "start" | "end">({
      travel: { x: 0.5, y: 0, z: 0 },
      first: "left",
      start: "start",
      end: "step",
      follow: { type: "step", start: "step", end: "end" },
    });
    assert.equal(shuffle.type, "stepShuffle");
    admit(shuffle, [
      { name: "leadStart", length: 0.4, fixed: true },
      { name: "step", length: 0.4, fixed: true },
    ], { asBase: false });

    const locomoted = Step.prepareLocomote({ mode: "walk", cycles: 2 });
    assert.equal(locomoted.operation.type, "stepLocomote");
    assert.deepEqual(Step.measureLocomote(locomoted.operation), { type: "operation", operation: locomoted.operation });
    admit(locomoted.operation, locomoted.clock.phases);

    const slip = Step.slip<"slide" | "start" | "end">({
      plane: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(12),
      },
      friction: 0.1,
      start: "start",
      end: "end",
    });
    assert.equal(slip.type, "glide");
    admit(slip, [{ name: "slide", length: 1, fixed: true }]);

    const board = Step.board<"step" | "boarded" | "start" | "end">({
      lead: "left",
      start: "start",
      time: "step",
      end: "end",
      onto: {
        left: { type: "site", entity: "deck", site: "left" },
        right: { type: "site", entity: "deck", site: "right" },
      },
    });
    assert.equal(board.type, "board");
    admit(board, [
      { name: "step", length: 0.4, fixed: true },
      { name: "boarded", length: 0.4, fixed: true },
    ]);
  });
});
