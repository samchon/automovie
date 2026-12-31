import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { UNSTATED } from "../../statement/UNSTATED";
import { facing } from "../../statement/facing";
import { measured } from "../../statement/measured";
import { onPart } from "../../statement/onPart";
import { GROUND } from "./GROUND";
import { STAGE_START } from "./STAGE_START";
import { assertNear } from "./assertNear";
import { placeBox } from "./placeBox";
import { stageMoments } from "./stageMoments";
import { useStageCompiler } from "./useStageCompiler";
import { withStageCompiler } from "./withStageCompiler";

const executions = new Map<string, number>();
const { compiler } = useStageCompiler({
  observe({ name, type }) {
    if (type === "execute" && name.startsWith("stagingCompilation."))
      executions.set(name, (executions.get(name) ?? 0) + 1);
  },
});

test("a sole load survives reverse seeks, a neighbouring edit, failure and undo without solving on read", () => {
  const release = AutoMovieMotionContact.hold({
    id: "stands", from: STAGE_START, a: onPart("ground", "top"), b: facing(onPart("sole", "bottom")),
    lasts: 1, stance: UNSTATED,
  });
  const stage = (mass: number): IAutoMovieStaging => ({
    type: "staging", id: "support", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "close" },
    bodies: [GROUND, placeBox({ id: "sole", half: { x: 0.05, y: 0.05, z: 0.1 }, at: { x: 0, y: 0.05, z: 0 }, mass })],
    statements: [...stageMoments(1.5), release],
  });
  const session = compiler().staging;
  const times = [[1.25, "right"], [1, "left"], [1, "right"], [0.5, "left"], [1, "left"]] as const;
  const reference = (mass: number) => withStageCompiler.fresh(() => {
    const result = withStageCompiler.current()!.staging.prepareLoads({ staging: stage(mass) });
    assert.ok(result.success);
    return [...times].reverse().map(([second, side]) => result.value.read({ second, side })).reverse();
  });
  const before = reference(2), after = reference(3);
  const work = () => ["played", "loadReader"].map((name) => executions.get("stagingCompilation." + name) ?? 0);
  executions.clear();
  const original = stage(2);
  const first = session.prepareLoads({ staging: original });
  assert.ok(first.success);
  assert.deepEqual(work(), [1, 1]);
  const spare = placeBox({ id: "unused", half: { x: 1, y: 1, z: 1 }, mass: 1, at: { x: 4, y: 0, z: 0 } });
  assert.ok(spare.rig.type === "rig" && session.replace([spare.rig]).success);
  const reviewed = session.prepareLoads({ staging: { ...original, report: ["corrections"] } });
  assert.ok(reviewed.success);
  assert.deepEqual(work(), [1, 1]);
  const next = session.prepareLoads({ staging: stage(3) });
  assert.ok(next.success);
  assert.deepEqual(work(), [2, 2]);
  const wish = measured("wish", STAGE_START, { type: "distance", from: onPart("ground", "top"), to: onPart("ground", "bottom") }, { least: 2 });
  const warned = session.compile({ staging: { ...original, statements: [...original.statements, wish] } });
  assert.ok(warned.success);
  assert.deepEqual(warned.warnings?.map(({ kind }) => kind), ["missed"]);
  const failed = session.compile({ staging: { ...original, statements: [...original.statements, { ...wish, required: true }] } });
  assert.ok(!failed.success && failed.value !== null);
  assert.deepEqual(failed.errors.map(({ kind }) => kind), ["missed"]);
  const undone = session.prepareLoads({ staging: original });
  assert.ok(undone.success);
  const settled = work();
  const readers = [[first.value, before, 2], [next.value, after, 3], [reviewed.value, before, 2], [undone.value, before, 2]] as const;
  for (const [i, [second, side]] of times.entries()) {
    for (const [reader, expected, mass] of readers) {
      const loads: (typeof before)[number] = reader.read({ second, side });
      assert.deepEqual(loads, expected[i]);
      if (second > 1 || (second === 1 && side === "right")) assert.deepEqual(loads, [null]);
      else {
        const [load] = loads;
        assert.ok(load?.type === "loaded");
        assertNear(load.force.y, mass * 9.81, "weight before liftoff", 0.02);
      }
    }
  }
  assert.deepEqual(work(), settled);
});
