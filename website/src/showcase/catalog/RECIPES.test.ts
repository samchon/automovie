import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";
import { AutoMovieMotionAttention, AutoMovieMotionSign } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { declare } from "../runtime/declare";
import { MOTIONS, motionAt } from "./MOTIONS";
import { RECIPES } from "./RECIPES";
import { type ISceneRecipe, START, frame, mark, stand } from "./stage";

test("every card has one scene of its own and every scene has its card", (): void => {
  const ids = MOTIONS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(RECIPES).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(RECIPES)).size, ids.length);
});

test("the bodies of each scene have different names and its people and models are declared", async () => {
  for (const { id } of MOTIONS) {
    const { declarations, staging } = declare(id, await RECIPES[id]());
    const bodies = staging.bodies.map((body) => body.id);
    assert.equal(new Set(bodies).size, bodies.length, id);
    assert.deepEqual(["floor", ...declarations.map((declaration) => declaration.id)], bodies, id);
    for (const declaration of declarations) {
      assert.equal(typeof declaration.id, "string", `${id} declaration id`);
      if (declaration.type === "part-model")
        assert.ok("part" in declaration.root, `${id} part-model root must be a use`);
    }
  }
});

test("part-model showcase props compile and expose the sites their motions bind", async () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [recipeId, propId, requiredSite] of [
      ["jump", "bar", null],
      ["scarf-turn", "scarf", "wear"],
    ] as const) {
      const recipe = await RECIPES[recipeId]();
      const prop = recipe.props?.find(({ model }) => model.id === propId);
      assert.ok(prop, `${recipeId} declares prop ${propId}`);
      assert.equal(prop.model.type, "part-model");
      const compiled = compiler.model.compile(prop.model);
      assert.equal(compiled.success, true, `${recipeId}:${propId} compiles`);
      if (requiredSite !== null) {
        const sites = compiled.value.model.affordances.map((site) => site.id);
        assert.ok(sites.includes(requiredSite), `${recipeId}:${propId} exposes ${requiredSite}`);
      }
    }
  } finally {
    compiler.close();
  }
});

test("Account for all showcase declarations, omissions and historical outcomes", async () => {
  const bindings = {
    walk: ["walker", "walk/settled"], jump: ["jumper", "bar", "leap/stood"],
    "box-step": ["dancer", "box/stood"], cheer: ["performer", "sign/end"],
    bow: ["host", "bow/end"], salute: ["performer", "sign/end"],
    shrug: ["performer", "sign/end"], crouch: ["scout", "dip/end"],
    "scarf-turn": ["wearer", "scarf", "turn/end"],
  };
  const declarations = new Set<string>();
  for (const { id } of MOTIONS) {
    const card = motionAt("?motion=" + id);
    assert.equal(card?.id, id);
    const { staging } = declare(id, await RECIPES[id]());
    assert.ok(staging.end?.type === "instant");
    assert.deepEqual([...staging.bodies.slice(1).map((body) => body.id), staging.end.id], bindings[id]);
    declarations.add(JSON.stringify(staging.statements));
  }
  assert.equal(declarations.size, Object.keys(bindings).length);
  for (const omitted of [
    "duck", "jog", "lean", "high-five", "juggle", "gait-walk-brisk-fast", "gait-crowd-weave",
    "everyday-write-note", "sport-boxing-guard-jab", "perf-play-piano", "social-wave-greeting",
    "everyday-pour-drink", "prop-carry-two-hand-box", "work-sweep-mop-floor", "perf-sing-mic-stand",
  ]) assert.equal(motionAt("?motion=" + omitted), undefined, omitted);
});

/** Resolve the same prerequisites as the compiler, without calculating any poses. */
function checkSchedule(
  compiler: AutoMovieCompiler, recipe: ISceneRecipe, group: string, delay: number,
  expected: Record<string, number>, end: number,
): void {
  const { declarations, staging } = declare(group, recipe);
  assert.ok(compiler.replace(declarations).success);
  const rigs = Object.fromEntries(staging.bodies.map(({ id, rig }) => {
    const stated = rig.type === "rig" ? rig : compiler.model.product({ target: "human", id }, { type: "rig" }).value;
    assert.ok(stated, id);
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: stated });
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
    return [id, admitted.value];
  }));
  const read = AutoMovieKinematicsStagingReading.read({ staging, rigs });
  if (!read.success) assert.fail(JSON.stringify(read.errors));
  const times = AutoMovieKinematicsMomentTimes.solve({
    ...AutoMovieKinematicsTimeSetting.open(read.value),
    durations: read.value.durations, wanted: [], tolerance: staging.tolerance.time,
  });
  if (!times.success) assert.fail(JSON.stringify(times.errors));
  for (const [name, second] of Object.entries(expected)) {
    const path = group + "/" + name;
    const index = read.value.moments.findIndex(({ statement }) => statement?.path.join("/") === path);
    assert.ok(index >= 0, path);
    assert.ok(Math.abs(times.value.seconds[index]! - delay - second) <= staging.tolerance.time, path);
  }
  assert.ok(Math.abs(times.value.seconds[1]! - delay - end) <= staging.tolerance.time);
}

test("Resolve wave prerequisites and isolate missing constraints in showcase motions", async () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const delay of [0, 0.4]) {
      const recipe: ISceneRecipe = {
        actors: [
          { id: "host", x: 0, z: 0, facing: 0 },
          { id: "guest", x: 0, z: 1.8, facing: 180 },
        ],
        statements: [
          stand("host"), stand("guest"),
          AutoMovieMotionAttention.eyes({
            id: "guestGaze", from: START, body: "guest", toward: frame("host", "head"), arrives: 0.25, lasts: null,
          }),
          AutoMovieMotionSign.phrase({
            id: "greet", body: "host", from: mark("start", delay), stood: START,
            toward: frame("guest", "head"), side: "right",
            signs: [
              { sign: "wave", times: { arrives: 0.42, lasts: 0.15, back: null, passes: 2, cycle: 0.48, keep: 1 } },
              { sign: "welcome", times: { arrives: 0.5, lasts: 0.8, back: 0.6, passes: 0, cycle: 0, keep: 1 } },
            ],
          }),
        ],
        camera: { eye: { x: 3, y: 1, z: 0 }, target: { x: 0, y: 1, z: 0 } },
        end: mark("greet/end", 0.2),
      };
      checkSchedule(compiler, recipe, "greet", delay, {
        shown0: 0.42, leaves0: 1.53, shown1: 2.03, leaves1: 2.83, end: 3.43,
      }, 3.63);
    }
    for (const [id, shown, leaves, end] of [
      ["cheer", 0.71, 2.35, 3.09], ["salute", 0.65, 1.65, 2.03], ["shrug", 0.86, 1.55, 2.34],
    ] as const) {
      checkSchedule(compiler, await RECIPES[id](), "sign", 0, { shown, leaves, end }, end + 0.3);
    }
  } finally {
    compiler.close();
  }
});
