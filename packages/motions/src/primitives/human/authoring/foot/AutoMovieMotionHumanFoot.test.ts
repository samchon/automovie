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
  const compiled = motionSession().motion.program(action.program);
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
    const prepared = motionSession().motion.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const parts = prepared.value.contacts.map(({ part }) => part).sort();
    assert.deepEqual(parts, ["leftFoot", "rightFoot"]);
    assert.ok(prepared.value.contacts.every(({ kind }) => kind === "plant"));
  });

  test("pattern lays a lead footfall for Base.footwork that lifts according to clearance while keeping the trail foot planted", () => {
    const phases = [
      { name: "leave", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
      { name: "hold", length: 0.2, fixed: true },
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
      const prepared = motionSession().motion.prepare(performance, {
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

  test("plant, keep, rock, pivot, pedal, slide and bounce declare valid foot operations that admit in programs", () => {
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

    const plant = Foot.plant<"hold" | "start" | "end">({
      side: "left",
      target: world({ x: 0.1, y: 0, z: 0.1 }),
      point: "ball",
      start: "start",
      end: "end",
      fall: 0,
    });
    assert.equal(plant.type, "footPlant");
    admit(plant, hold);

    const keep = Foot.keep<"hold" | "end">({ side: "left", end: "end" });
    assert.deepEqual(keep, { type: "footPlant", props: { side: "left", start: "start", end: "end", fall: 0 } });
    admit(keep, hold);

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
    admit(rock, rockPhases);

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
    admit(pivot, pivotPhases);

    const pedal = Foot.pedal({
      side: "right",
      target: { type: "site", entity: "piano", site: "pedal" },
      articulation: "pedal",
      presses: [{ start: 0.3, end: 1.0 }, { start: 1.3, end: 1.8 }],
    });
    assert.equal(pedal.props.point, "ball");
    assert.equal(pedal.props.press?.strokes.length, 2);
    admit(pedal, hold);

    const slide = Foot.slide<"hold" | "start" | "end">({
      side: "left",
      start: "start",
      end: "end",
      along: { x: 0, y: 0, z: 0.08 },
      part: "sole",
    });
    assert.equal(slide.type, "footSlide");
    const slidePerformance = admit(slide, hold);
    assert.equal(motionSession().motion.prepare(slidePerformance).success, false);

    const bounce = Foot.bounce<"hold" | "start" | "end">({
      side: "left",
      count: 2,
      angle: 10,
      start: "start",
      end: "end",
    });
    assert.equal(bounce.type, "footBounce");
    const bouncePerformance = admit(bounce, hold);
    assert.equal(motionSession().motion.prepare(bouncePerformance).success, false);

    assert.equal(Foot.BEARING, 0.006);
    assert.ok(AutoMovieGeometryBoneIndex.leftFoot >= 0);
  });
});
