import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanBase as Base,
  AutoMovieMotionHumanFoot as Foot,
} from "../../../../index";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts",
  line: 19,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  asBase: boolean = false,
): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `foot-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: asBase
            ? { type: "input", operation: operation.type, name: "op" }
            : { type: "entered", props: {} },
          parts: asBase ? [] : [{ type: "input", operation: operation.type, name: "op" }],
          policy: {},
        },
        binding: { timing: { phases }, operands: { op: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanFoot", () => {
  test("entryContact names a bearing foot for Base.support and plants both feet through the hold", () => {
    const phases = [{ name: "hold", length: 0.5, fixed: true }] as const;
    const operation = Base.support<"start" | "end">({
      contacts: [
        { ...Foot.entryContact("left", "ball"), start: "start", end: "end" },
        { ...Foot.entryContact("right"), start: "start", end: "end" },
      ],
    });
    const performance = admit(operation, phases, true);
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const parts = prepared.value.contacts.map(({ part }) => part).sort();
    assert.deepEqual(parts, ["leftFoot", "rightFoot"]);
    assert.ok(prepared.value.contacts.every(({ kind }) => kind === "plant"));
  });

  test("pattern lays a lead footfall for Base.footwork that lifts according to clearance while keeping the trail foot planted", () => {
    const phases = [
      { name: "hold", length: 0.4, fixed: true, event: false },
      { name: "leave", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.2, fixed: true },
    ] as const;
    const run = (clearance: number, lead: "left" | "right") => {
      const operation = Base.footwork<"start" | "leave" | "land" | "hold" | "end">({
        start: "start",
        end: "end",
        ...Foot.pattern({
          lead,
          pattern: [[true, 0, 0.5]],
          windows: [{ leave: "leave", time: "land" }],
          clearance,
        }),
      });
      const performance = admit(operation, phases, true);
      const prepared = motionSession().motion.author.prepare(performance, {
        frames: [
          { type: "site", performer: "a", path: ["soleLeft"] },
          { type: "site", performer: "a", path: ["soleRight"] },
        ],
      });
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      return prepared.value;
    };
    const soleOf = (reader: ReturnType<typeof run>, second: number, site: "soleLeft" | "soleRight"): IAutoMovieVector3 => {
      const sample = readPerformance(reader, second);
      const frame = sample.performers[0]!.frames.find((row) => row.type === "site" && row.path[0] === site);
      assert.ok(frame !== undefined);
      return frame.world.translation;
    };

    const low = run(0.02, "left");
    const leftStart = soleOf(low, 0, "soleLeft");
    const rightStart = soleOf(low, 0, "soleRight");
    const leftMid = soleOf(low, 0.6, "soleLeft");
    const leftEnd = soleOf(low, 0.9, "soleLeft");
    const rightEnd = soleOf(low, 0.9, "soleRight");
    assert.ok(leftMid.y > leftStart.y + 0.005, `${leftMid.y} vs ${leftStart.y}`);
    assert.ok(leftEnd.z > leftStart.z + 0.05, `${leftEnd.z} vs ${leftStart.z}`);
    assert.ok(
      AutoMovieGeometryVector3.distance(rightEnd, rightStart) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `trail foot moved ${AutoMovieGeometryVector3.distance(rightEnd, rightStart)} m`,
    );

    const lowRight = run(0.02, "right");
    const highRight = run(0.08, "right");
    const lowLift = soleOf(lowRight, 0.6, "soleRight").y - soleOf(lowRight, 0, "soleRight").y;
    const highLift = soleOf(highRight, 0.6, "soleRight").y - soleOf(highRight, 0, "soleRight").y;
    assert.ok(highLift > lowLift + 0.02, `high ${highLift} m vs low ${lowLift} m`);
  });

  const hold = [{ name: "hold", length: 1, fixed: true }] as const;
  const rockPhases = [
      { name: "rise", length: 0.4, fixed: true, event: false },
      { name: "peak", length: 0.2, fixed: true, event: false },
      { name: "fall", length: 0.4, fixed: true },
    ] as const;
  const pivotPhases = [
      { name: "turn", length: 0.6, fixed: true, event: false },
      { name: "back", length: 0.4, fixed: true },
    ] as const;

  test("plant holds the measured ball at its world target", () => {
    const plant = Foot.plant<"hold" | "start" | "end">({
      side: "left",
      target: world({ x: 0.1, y: 0, z: 0.1 }),
      point: "ball",
      start: "start",
      end: "end",
      fall: 0,
    });
    assert.equal(plant.type, "footPlant");
    const planted = motionSession().motion.author.prepare(admit(plant, hold), {
      frames: [{ type: "site", performer: "a", path: ["ballLeft"] }],
    });
    if (!planted.success) assert.fail(JSON.stringify(planted.errors));
    for (const second of [0.5, 1, 0.25]) {
      const ball = readPerformance(planted.value, second).performers[0]!.frames[0]!.world.translation;
      assert.ok(AutoMovieGeometryVector3.distance(ball, { x: 0.1, y: 0, z: 0.1 }) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    }

  });

  test("keep retains the entry support", () => {
    const keep = Foot.keep<"hold" | "end">({ side: "left", end: "end" });
    assert.deepEqual(keep, { type: "footPlant", props: { side: "left", start: "start", end: "end", fall: 0 } });
    const kept = motionSession().motion.author.prepare(admit(keep, hold));
    if (!kept.success) assert.fail(JSON.stringify(kept.errors));
    assert.ok(kept.value.contacts.some((c) => c.part === "leftFoot" && c.start === 0 && c.end === 1));

  });

  test("rock raises the heel about the held ball", () => {
    const rock = Foot.rock<"rise" | "peak" | "fall" | "start" | "end">({
      side: "left",
      point: "ball",
      angle: 15,
      start: "start",
      peak: "peak",
      holdEnd: "fall",
      end: "end",
    });
    assert.equal(rock.props.turns?.length, 4);
    assert.equal(rock.props.turns?.[1]?.rise, 15);
    const rocked = motionSession().motion.author.prepare(admit(rock, rockPhases), {
      frames: ["ballLeft", "heelLeft"].map((site) => ({ type: "site", performer: "a", path: [site] })),
    });
    if (!rocked.success) assert.fail(JSON.stringify(rocked.errors));
    const level = readPerformance(rocked.value, 0).performers[0]!.frames;
    const raised = readPerformance(rocked.value, 0.5).performers[0]!.frames;
    assert.ok(AutoMovieGeometryVector3.distance(level[0]!.world.translation, raised[0]!.world.translation) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert.ok(raised[1]!.world.translation.y > level[1]!.world.translation.y + 0.01);

  });

  test("pivot turns outward on the bearing point", () => {
    const pivot = Foot.pivot<"turn" | "back" | "start" | "end">({
      side: "left",
      point: "ball",
      yaw: 20,
      heel: 10,
      start: "start",
      end: "back",
      back: "end",
    });
    assert.equal(pivot.props.turns?.[1]?.yaw, 20);
    assert.equal(pivot.props.turns?.[1]?.rise, 10);
    const pivoted = motionSession().motion.author.prepare(admit(pivot, pivotPhases), {
      frames: ["ballLeft", "heelLeft"].map((site) => ({ type: "site", performer: "a", path: [site] })),
    });
    if (!pivoted.success) assert.fail(JSON.stringify(pivoted.errors));
    const level = readPerformance(pivoted.value, 0).performers[0]!.frames;
    const turned = readPerformance(pivoted.value, 0.6).performers[0]!.frames;
    assert.ok(AutoMovieGeometryVector3.distance(level[0]!.world.translation, turned[0]!.world.translation) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert.ok(turned[1]!.world.translation.x < level[1]!.world.translation.x);
  });

  test("pedal declares the authored strokes", () => {
    const pedal = Foot.pedal({
      side: "right",
      target: { type: "site", entity: "piano", site: "pedal" },
      articulation: "pedal",
      presses: [{ start: 0.3, end: 1.0 }, { start: 1.3, end: 1.8 }],
    });
    assert.equal(pedal.props.point, "ball");
    assert.equal(pedal.props.press?.strokes.length, 2);
    admit(pedal, hold);

  });

  test("slide travels along the floor and refuses movement off it", () => {
    const slide = Foot.slide<"hold" | "start" | "end">({
      side: "left",
      start: "start",
      end: "end",
      along: { x: 0, y: 0, z: 0.08 },
      part: "sole",
    });
    assert.equal(slide.type, "footSlide");
    const slidePerformance = admit(slide, hold);
    const sliding = motionSession().motion.author.prepare(slidePerformance, {
      frames: [{ type: "site", performer: "a", path: ["soleLeft"] }],
    });
    if (!sliding.success) assert.fail(JSON.stringify(sliding.errors));
    const sole = (time: number) => readPerformance(sliding.value, time).performers[0]!.frames[0]!.world.translation;
    const start = sole(0);
    for (const second of [1, 0.5]) {
      assert.ok(AutoMovieGeometryVector3.distance(sole(second), { ...start, z: start.z + second * 0.08 }) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    }
    assert.ok(sliding.value.contacts.some((c) => c.part === "leftFoot" && c.start === 0 && c.end === 1));
    const invalid = admit(Foot.slide({ ...slide.props, along: { x: 0, y: 0.01, z: 0 } }), hold);
    assert.equal(motionSession().motion.author.prepare(invalid).success, false);

  });

  test("bounce declares the counted operation", () => {
    const bounce = Foot.bounce<"hold" | "start" | "end">({
      side: "left",
      count: 2,
      angle: 10,
      start: "start",
      end: "end",
    });
    assert.equal(bounce.type, "footBounce");
    const bouncePerformance = admit(bounce, hold);
    assert.equal(motionSession().motion.author.prepare(bouncePerformance).success, false);

    assert.equal(Foot.BEARING, 0.006);
    assert.ok(AutoMovieGeometryBoneIndex.leftFoot >= 0);
  });
});
