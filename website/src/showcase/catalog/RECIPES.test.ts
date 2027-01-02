import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingBody,
  IAutoMovieStagingCondition, IAutoMovieStagingMeasure, IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsRigMaking,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";
import { AutoMovieMotionAttention, AutoMovieMotionSign } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { collectMotion } from "../runtime/collectMotion";
import { declare } from "../runtime/declare";
import { describeMotion } from "../runtime/describeMotion";
import { compileMotion } from "../runtime/prepareMotion";
import { MOTIONS, motionAt } from "./MOTIONS";
import { RECIPES } from "./RECIPES";
import { FLOOR, type ISceneRecipe, START, frame, mark, place, stand } from "./stage";

test("every card has one scene of its own and every scene has its card", (): void => {
  const ids = MOTIONS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  assert.deepEqual(Object.keys(RECIPES).sort(compare), [...ids].sort(compare));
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
      if (recipeId === "jump") {
        const extent = compiler.model.product(prop.model, { type: "restExtent" });
        if (!extent.success || extent.value === null) assert.fail(JSON.stringify(extent.success ? [] : extent.errors));
        assert.ok(Math.abs(extent.value.max.y - 0.2) <= 1e-6, `hurdle bar top ${extent.value.max.y}`);
        assert.ok(Math.abs(extent.value.max.x - extent.value.min.x - 1.15) <= 1e-6,
          `hurdle width ${extent.value.max.x - extent.value.min.x}`);
      }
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

/** Resolve body rigs through the public geometry and kinematics routes, including part-model props. */
function resolveRigs(
  compiler: AutoMovieCompiler,
  declarations: readonly { id: string; type: string; root?: unknown }[],
  staging: IAutoMovieStaging,
): Record<string, IAutoMovieResolvedRig> {
  return Object.fromEntries(staging.bodies.map(({ id, rig }) => {
    let stated: Parameters<typeof AutoMovieKinematicsRigAdmission.admit>[0]["rig"] | undefined;
    if (rig.type === "rig") stated = rig;
    else if (rig.target === "human") {
      stated = compiler.model.product({ target: "human", id: rig.id }, { type: "rig" }).value ?? undefined;
    } else if (rig.target === "part-model") {
      const declaration = declarations.find((entry) => entry.id === rig.id);
      if (declaration === undefined || declaration.type !== "part-model" || declaration.root === undefined)
        assert.fail(`${staging.id}:${id}: part-model declaration ${rig.id} is missing`);
      const assembled = AutoMovieGeometryModel.assemblePart({
        id: declaration.id,
        root: declaration.root as Parameters<typeof AutoMovieGeometryModel.assemblePart>[0]["root"],
      });
      if (!assembled.success) assert.fail(`${staging.id}:${id}: ${JSON.stringify(assembled.errors)}`);
      const made = AutoMovieKinematicsRigMaking.partModel(assembled.value);
      if (!made.success) assert.fail(`${staging.id}:${id}: ${JSON.stringify(made.errors)}`);
      stated = made.value;
    } else if (rig.target === "skin") {
      stated = compiler.model.product({ target: "skin", id: rig.id }, { type: "rig" }).value ?? undefined;
    } else {
      assert.fail(`${staging.id}:${id}: unsupported rig reference target ${rig.target}`);
    }
    assert.ok(stated, `${staging.id}:${id}: rig is available`);
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: stated! });
    if (!admitted.success) assert.fail(`${staging.id}:${id}: ${JSON.stringify(admitted.errors)}`);
    return [id, admitted.value!];
  }));
}

/** Resolve the same prerequisites as the compiler, without calculating any poses. */
function checkSchedule(
  compiler: AutoMovieCompiler, recipe: ISceneRecipe, group: string, delay: number,
  expected: Record<string, number>, end: number,
): void {
  const { declarations, staging } = declare(group, recipe);
  assert.ok(compiler.replace(declarations).success);
  const rigs = resolveRigs(compiler, declarations, staging);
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

const span = { type: "interval", from: START, to: mark("start", 0.2) } as const;

/** Exercise the same compiler and check reader as a baked example, on the links in question alone. */
function play(bodies: IAutoMovieStagingBody[], statements: IAutoMovieStagingStatement[]) {
  const { staging } = declare("constraint", {
    actors: [], end: span.to, statements,
    camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = collectMotion((take) => compileMotion(compiler, {
      ...staging, bodies: [...staging.bodies, ...bodies],
    }, take));
    const report = describeMotion(result.findings, result.value?.checks);
    assert.ok(result.value, report.text);
    return { ...result.value, report };
  } finally {
    compiler.close();
  }
}

function demand(id: string, measure: IAutoMovieStagingMeasure, within: { least?: number; most?: number }): IAutoMovieStagingCondition {
  return {
    id, type: "condition", required: true, when: { type: "moment", at: mark("start", 0.1) },
    that: { type: "within", measure, within, tolerance: 0.0001 },
  };
}

const mass = {
  mass: 4, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 },
};
const link = { id: "root", mass, solids: [] };
const inverted = { x: 1, y: 0, z: 0, w: 0 };

/** Keep the two palms or the four floor contacts, independently of a whole-body pose solve. */
function bearing(crawl: boolean, offset: number, weighed = true) {
  const sites = crawl ? ["leftPalm", "rightPalm", "leftKnee", "rightKnee"] : ["leftPalm", "rightPalm"];
  const rig: IAutoMovieRig = {
    id: "support", type: "rig",
    links: [{ ...link, mass: weighed ? { ...mass, centre: { x: offset, y: 0, z: 0 } } : null }],
    sites: sites.map((id, i) => ({
      id, surface: { type: "point" },
      on: { type: "link", id: "root", frame: {
        position: { x: i % 2 ? 0.2 : -0.2, y: crawl ? -0.5 : 0.5, z: crawl ? (i < 2 ? 0.3 : -0.3) : 0 },
        rotation: crawl ? inverted : place(0, 0, 0).place.rotation,
      } },
    })),
  };
  const start = place(0, 0.5, 0);
  return play([{
    id: "body", rig, start: crawl ? start : { ...start, place: { ...start.place, rotation: inverted } },
  }], [
    ...sites.map((id): IAutoMovieStagingStatement => ({
      id, type: "relation", meet: "surfaces", during: span, friction: 0.6, a: FLOOR, b: frame("body", id),
    })),
    crawl
      ? demand("palmLoad", { type: "load", relation: "leftPalm", part: "normal" }, { least: 5 })
      : demand("balance", { type: "support", bodies: ["body"] }, { least: -0.001 }),
  ]);
}

test("every showcase recipe resolves a feasible schedule with named moments and independent times", async () => {
  const compiler = new AutoMovieCompiler();
  try {
    const expectedTimes: Readonly<Record<string, Readonly<Record<string, number>>>> = {
      bow: { "bow/still": 0.45, "bow/low": 1.50, "bow/left": 2.40, "bow/risen": 3.55 },
      jump: {
        "leap/still": 0.38, "leap/low": 0.96, "leap/takeoff": 1.23, "leap/air": 1.51,
        "leap/land": 1.79, "leap/absorbed": 2.09, "leap/stood": 2.59,
      },
    };
    for (const { id, still } of MOTIONS) {
      const recipe = await RECIPES[id]();
      const { declarations, staging } = declare(id, recipe);
      assert.deepEqual(staging.tolerance, { distance: 0.001, angle: 0.5, time: 0.001 }, id);
      assert.equal(staging.clearance, null, id);
      assert.ok(Number.isFinite(still) && still > 0 && still < 10, id);
      assert.ok(compiler.replace(declarations).success, id);
      const rigs = resolveRigs(compiler, declarations, staging);
      const read = AutoMovieKinematicsStagingReading.read({ staging, rigs });
      if (!read.success) assert.fail(`${id}: ${JSON.stringify(read.errors)}`);
      assert.ok(read.value.moments.length >= 2, `${id}: named moments`);
      const times = AutoMovieKinematicsMomentTimes.solve({
        ...AutoMovieKinematicsTimeSetting.open(read.value),
        durations: read.value.durations, wanted: [], tolerance: staging.tolerance.time,
      });
      if (!times.success) assert.fail(`${id}: ${JSON.stringify(times.errors)}`);
      assert.equal(times.value.seconds.length, read.value.moments.length, id);
      assert.ok(times.value.seconds.every((second: number): boolean => Number.isFinite(second) && second >= 0), id);
      const startIndex = read.value.moments.findIndex(({ statement }) => statement?.path.at(-1) === "begin");
      if (startIndex !== -1) assert.ok(Math.abs(times.value.seconds[startIndex]!) <= staging.tolerance.time, `${id}: begin at zero`);
      const expected = expectedTimes[id] ?? {};
      for (const [path, second] of Object.entries(expected)) {
        const index = read.value.moments.findIndex(({ statement }) => statement?.path.join("/") === path);
        assert.ok(index >= 0, `${id}: moment ${path}`);
        assert.ok(Math.abs(times.value.seconds[index]! - second) <= staging.tolerance.time,
          `${id}/${path}: ${times.value.seconds[index]} vs ${second}`);
      }
      const serialized: string = JSON.stringify(staging.statements);
      assert.equal(serialized.includes('"type":"support"'), false, `${id} declares no support-balance physics`);
      assert.equal(serialized.includes('"type":"mass"'), false, `${id} declares no center-of-mass physics`);
      if (id === "bow") {
        assert.ok(Math.abs(times.value.seconds[1]! - 3.95) <= staging.tolerance.time, `bow end ${times.value.seconds[1]}`);
      }
      if (id === "scarf-turn") {
        const endIndex = read.value.moments.findIndex(({ statement }) => statement?.path.join("/") === "turn/end");
        assert.ok(endIndex >= 0, "scarf-turn names its end");
        assert.ok(Math.abs(times.value.seconds[endIndex]! - 3) <= staging.tolerance.time);
        const hold = staging.statements.find((statement) => statement.id === "collar");
        assert.ok(hold !== undefined && JSON.stringify(hold).includes('"wear"') && JSON.stringify(hold).includes('"neck"'));
      }
    }
  } finally {
    compiler.close();
  }
});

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
              { sign: "wave", times: { arrives: 0.42, lasts: 0.15, back: null, passes: 2, cycle: 0.48, keep: 1, overlap: 0.2 } },
              { sign: "welcome", times: { arrives: 0.5, lasts: 0.8, back: 0.6, passes: 0, cycle: 0, keep: 1, overlap: 0 } },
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

test("Support equilibrium and relation force loads report their pure-animator exclusion while surface contacts stay planted", () => {
  const balance = bearing(false, 0);
  assert.match(balance.report.text, /balance, .*0\.1.*untested, missing mass-support equilibrium is excluded from Kinematics/);
  const crawl = bearing(true, 0);
  assert.match(crawl.report.text, /palmLoad, .*0\.1.*untested, missing relation force loads are excluded from Kinematics/);
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: crawl.motion }).value;
  for (const second of [0.2, 0, 0.1]) {
    const sample = reader.read({ second }).bodies[1]!;
    assert.ok(sample.type === "present");
    assert.ok(Math.abs(sample.frames[1]! - 0.5) < 1e-8);
  }
});

test("A crossing ankle must clear the other knee between the two foot placements", () => {
  const knee = { type: "offset", from: FLOOR, by: place(0, 0.5, 0).place } as const;
  for (const lift of [0.06, 0.02]) {
    const start = place(-0.1, 0.5 + lift, 0);
    const rig: IAutoMovieRig = {
      id: "ankle", type: "rig", materials: [{ id: "shoe", friction: 0.6 }],
      links: [{ ...link, solids: [{
        id: "foot", kind: "box", material: "shoe", transform: place(0, 0, 0).place,
        halfExtents: { x: 0.02, y: 0.025, z: 0.05 },
      }] }],
    };
    const result = play([{ id: "ankle", rig, start }], [
      { id: "cross", type: "base", body: "ankle", during: span, keys: [], pace: { type: "eased" },
        root: { in: FLOOR, keys: [
          { at: START, place: start.place }, { at: span.to, place: place(0.1, 0.5 + lift, 0).place },
        ] } },
      { ...demand("knee", { type: "distance", from: frame("ankle"), to: knee }, { least: 0.05 }), when: span },
    ]);
    // The showcase has no general pair margin. This never decides the explicit ankle-to-knee distance.
    assert.ok(result.checks.includes("floor and ankle, 0–0.2 s: untested, missing clearance"), result.report.text);
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.motion }).value;
    for (const second of [0, 0.1, 0.2]) {
      const ankle = reader.read({ second }).bodies[1]!;
      assert.ok(ankle.type === "present");
      const distance = Math.hypot(ankle.frames[0]!, ankle.frames[1]! - 0.5);
      assert.equal(distance >= 0.05, second !== 0.1 || lift >= 0.05);
    }
    if (lift > 0.05) assert.equal(result.checks.length, 1, result.report.text);
    else {
      const miss = /knee, .*worst at ([\d.]+) s.*short by ([\d.]+) m/.exec(result.report.text);
      assert.ok(miss && Math.abs(Number(miss[1]) - 0.1) <= 0.001, result.report.text);
      assert.ok(Math.abs(Number(miss[2]) - 0.03) <= 0.0001, result.report.text);
    }
  }
});

test("A rigid tip follows its authored curve on arbitrary seeks while loose dynamics simulation is excluded", () => {
  const rigidRig: IAutoMovieRig = {
    id: "tail", type: "rig", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "fibre" }],
    sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "root", frame: place(0.2, 0, 0).place } }],
  };
  const held = play([{ id: "tail", rig: rigidRig, start: place(0, 1, 0), fixed: true }], [
    demand("heldTip", {
      type: "distance", from: FLOOR, to: frame("tail", "tip"), along: { x: 0, y: 1, z: 0 },
    }, { least: 0.999 }),
  ]);
  assert.deepEqual(held.checks, [], held.report.text);
  const heldReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: held.motion }).value;
  for (const second of [0.2, 0, 0.1]) {
    const sample = heldReader.read({ second }).bodies[1]!;
    assert.ok(sample.type === "present");
    assert.ok(Math.abs(sample.frames[1]! - 1) < 1e-8);
  }

  const dipped = play([{ id: "tail", rig: rigidRig, start: place(0, 1, 0) }], [
    { id: "dip", type: "base", body: "tail", during: span, keys: [], pace: { type: "eased" },
      root: { in: FLOOR, keys: [
        { at: START, place: place(0, 1, 0).place },
        { at: span.to, place: place(0, 0.85, 0).place },
      ] } },
    demand("heldTip", {
      type: "distance", from: FLOOR, to: frame("tail", "tip"), along: { x: 0, y: 1, z: 0 },
    }, { least: 0.999 }),
  ]);
  const dipReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: dipped.motion }).value;
  const forwardMid = dipReader.read({ second: 0.1 }).bodies[1]!;
  const seekEnd = dipReader.read({ second: 0.2 }).bodies[1]!;
  const seekMid = dipReader.read({ second: 0.1 }).bodies[1]!;
  assert.ok(forwardMid.type === "present" && seekEnd.type === "present" && seekMid.type === "present");
  assert.ok(Math.abs(forwardMid.frames[1]! - 0.925) < 1e-8);
  assert.ok(Math.abs(seekMid.frames[1]! - forwardMid.frames[1]!) < 1e-12);
  assert.ok(Math.abs(seekEnd.frames[1]! - 0.85) < 1e-8);
  const miss = /heldTip, .*short by ([\d.]+) m/.exec(dipped.report.text);
  assert.ok(miss && Math.abs(Number(miss[1]) - (0.999 - 0.925)) < 0.0001, dipped.report.text);

  const looseRig: IAutoMovieRig = {
    id: "tail", type: "rig", links: [link], materials: [{ id: "fibre" }],
    loose: [{
      type: "cord", id: "cord", material: "fibre", damping: 0.5, closed: false,
      fixed: [{ link: "root", points: Uint32Array.of(0) }], rest: Float64Array.of(0, 0, 0, 0.2, 0, 0),
      radius: 0.005, density: 0.2, stretch: null, bend: 0, twist: 0,
    }],
    sites: [{ id: "tip", surface: { type: "point" }, on: { type: "loose", id: "cord", points: [{ index: 1, weight: 1 }] } }],
  };
  const { staging } = declare("constraint", {
    actors: [], end: span.to, statements: [],
    camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const simulated = compiler.staging.compile({
      staging: { ...staging, bodies: [...staging.bodies, { id: "tail", rig: looseRig, start: place(0, 1, 0), fixed: true, simulates: ["cord"] }] },
    });
    assert.equal(simulated.success, false);
    assert.ok(
      simulated.errors.some(({ reason }) => reason.includes('Loose dynamics simulation of "cord" is excluded from Kinematics')),
      JSON.stringify(simulated.errors),
    );
  } finally {
    compiler.close();
  }
});
