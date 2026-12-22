import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanVariation as Variation } from "../../../../index";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts",
  line: 14,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const SOURCE: IAutoMovieMotionHumanDefault.ISource = {
  type: "provisional",
  missing: "a measured test quantity",
};

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function range(key: string, novice: number, elite: number): IAutoMovieMotionHumanVariation.IRange {
  return { key, novice, elite, unit: "s", source: SOURCE };
}

function admitLength(length: IAutoMovieMotionHumanPhases.Length): void {
  const [action] = humanPerformer(location, "a", [{
    name: "timed",
    law: { type: "human", timing: { type: "input" }, base: { type: "entered", props: {} }, parts: [], policy: {} },
    binding: { timing: { phases: [{ name: "act", length, fixed: true }] } },
  }]).actions;
  assert.ok(action?.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
}

describe("AutoMovieMotionHumanVariation", () => {
  test("quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs", () => {
    const def = range("variation.test", 2, 4);
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "discipline",
      ranges: [def],
      faults: [{ key: "guard.drop", weight: range("fault.weight", 0.8, 0.2) }],
    };

    const lengths: readonly IAutoMovieMotionHumanPhases.Length[] = [
      Variation.quantity({ range: def, repeat: 1 }),
      Variation.between({ key: "pause", minimum: 1.5, maximum: 2.1, source: SOURCE }),
      Variation.choice({ key: "nod", options: [{ value: 1, weight: 1 }, { value: 3, weight: 2 }], source: SOURCE }),
      Variation.fault({ key: "guard.drop", discipline }),
      Variation.accuracy({ reach: 0.5, target: 0.1 }),
      Variation.transport({ reach: 0.5 }),
      Variation.anticipation({ of: "posture", discipline }),
      Variation.reaction({ sense: "heard", stimulus: "clap", repeat: 0, discipline }),
    ];
    assert.deepEqual(
      lengths.map((length) => typeof length === "number" ? "number" : length.type),
      ["range", "between", "choice", "fault", "aimed", "transport", "anticipation", "latency"],
    );
    for (const length of lengths) admitLength(length);
  });

  test("strike and offset declare scattered frame targets and refuse frame resolution as service until variation scatter is bound", () => {
    const centre = world(0, 1, 0.4);
    const struck = Variation.strike(centre, { key: "hit", radius: 0.2, scatter: 0.05, manner: { variation: 1 } });
    assert.deepEqual(struck, {
      type: "scattered",
      of: centre,
      scatter: { type: "region", key: "hit", radius: 0.2, scatter: 0.05, manner: { variation: 1 } },
    });

    const missed = Variation.offset(centre, { key: "miss", deviation: 0.05, bound: 0.03, dimensions: 3 });
    assert.deepEqual(missed, {
      type: "scattered",
      of: centre,
      scatter: { type: "deviation", key: "miss", deviation: 0.05, bound: 0.03, dimensions: 3 },
    });

    const compiler = motionSession();
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "variation-scattered",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.5)])],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    for (const target of [struck, missed]) {
      const resolved = compiler.motion.query.frame(prepared.value, "a", target, { filmSecond: 0 });
      assert.equal(resolved.success, false);
      assert.ok(resolved.errors.some((error) => error.kind === "service"));
    }
  });

  test("coordination and profile declare variation queries", () => {
    const coordination = Variation.coordination({ segments: 3, duration: 2 });
    assert.deepEqual(coordination, { type: "coordination", props: { segments: 3, duration: 2 } });

    const profile: IAutoMovieMotionHumanVariationProfile = { kind: "child", age: 8 };
    assert.deepEqual(Variation.profile(profile), { type: "profile", props: profile });
  });
});
