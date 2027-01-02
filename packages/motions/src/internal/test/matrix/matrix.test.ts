import { AutoMovieArchetypeHorse, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentDeclaration, IAutoMovieResolvedRig, IAutoMovieRigLink, IAutoMovieRigSolid, IAutoMovieRigidTransform, IAutoMovieStagingBody } from "@automovie/interface";
import { AutoMovieKinematicsReach, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";
import { LEVEL } from "../../statement/LEVEL";
import { at } from "../../statement/at";
import { during } from "../../statement/during";
import { ORIGIN } from "../../statement/ORIGIN";
import { onPart } from "../../statement/onPart";
import { GROUND } from "../staging/GROUND";
import { HORSE_INPUTS } from "../staging/HORSE_INPUTS";
import { STAGE_START } from "../staging/STAGE_START";
import { drawActs } from "../staging/drawActs";
import { placeBox } from "../staging/placeBox";
import { placeModel } from "../staging/placeModel";
import { useStageCompiler } from "../staging/useStageCompiler";
import type { IMatrixPerformer } from "./IMatrixPerformer";
import { MATRIX_ACTS } from "./MATRIX_ACTS";
import { MATRIX_GARMENTS } from "./MATRIX_GARMENTS";
import { MATRIX_MOTIONS } from "./MATRIX_MOTIONS";
import { MATRIX_PERFORMERS } from "./MATRIX_PERFORMERS";
import { girthOfLink } from "./girthOfLink";
import { loopOfGarment } from "./loopOfGarment";
import { reachOfStand } from "./reachOfStand";
import { readActErrors } from "./readActErrors";
import { readStillRigs } from "./readStillRigs";

test("Preserve decisive conditions and report ambiguous precedence", () => {
  const half = { x: 0.1, y: 0.1, z: 0.1 };
  const late = { ...placeBox({ id: "late", mass: null, half, at: ORIGIN }), exists: during(at("start", 0.7), null) };
  const option = (id: string, body: string, most: number) => ({
    id, when: { type: "within", measure: { type: "distance", from: onPart("ground", "top"), to: onPart(body, "bottom") }, within: { most } },
    statements: [{ type: "instant", id: id + " chosen", at: { type: "second", second: 0.8 } }],
  } as const);
  const yes = option("first", "ground", 2);
  const no = option("false", "ground", 0.1);
  const unknown = option("absent", "late", 1);
  const fallback = { id: "fallback", statements: [{ type: "instant", id: "fallback chosen", at: { type: "second", second: 0.8 } }] } as const;
  const run = (groups: readonly (ReturnType<typeof option> | typeof fallback)[], seed?: number) => {
    const { played, errors } = drawActs({
      bodies: [GROUND, late], seconds: 1,
      statements: [{ type: "choice", id: "takes", at: at("start", 0.5), groups, ...(seed === undefined ? {} : { seed }) }],
    });
    return {
      chosen: played.motion.instants.flatMap(({ statement, second }) =>
        second !== null && statement.path.at(-1)?.endsWith(" chosen") ? [statement.path.at(-1)] : []),
      errors: errors.map(({ kind, path, reason }) => ({ kind, path, reason })),
    };
  };
  const decisive = run([yes, unknown, fallback]);
  assert.deepEqual(run([no, fallback]), { chosen: ["fallback chosen"], errors: [] });
  assert.deepEqual(run([fallback, yes]), { chosen: ["fallback chosen"], errors: [] });
  const unresolved = run([unknown, fallback]);
  assert.deepEqual(unresolved.chosen, []);
  assert.deepEqual(unresolved.errors.map(({ kind, path }) => [kind, path]), [["undecided", "$.statements[2].groups[0].when"]]);
  for (const count of [8, 16]) {
    const later = Array.from({ length: count }, (_, i) => option("unknown" + i, "late", 1));
    assert.deepEqual(run([yes, ...later]), { chosen: ["first chosen"], errors: [] });
    const seeded = run([yes, ...later], 7);
    assert.deepEqual(seeded.chosen, []);
    assert.deepEqual(seeded.errors.map(({ kind, path }) => [kind, path]), later.map((_, i) =>
      ["undecided", `$.statements[2].groups[${i + 1}].when`]));
  }
  const weighted = { ...yes, weight: 3 };
  const drawn = run([weighted, fallback], 7);
  assert.equal(drawn.chosen.length, 1);
  assert.deepEqual(drawn.errors, []);
  assert.deepEqual(run([weighted, fallback], 7), drawn);
  assert.deepEqual(decisive, { chosen: ["first chosen"], errors: [] });
});

type Performer = keyof typeof MATRIX_PERFORMERS;
type Garment = keyof typeof MATRIX_GARMENTS;
type Motion = keyof typeof MATRIX_MOTIONS;

const performers = Object.keys(MATRIX_PERFORMERS) as Performer[];

const garments = Object.keys(MATRIX_GARMENTS) as Garment[];
const motions = Object.keys(MATRIX_MOTIONS) as Motion[];
const rotation = performers.flatMap((performer, row) =>
  garments.map((garment, column) => ({ performer, garment, motion: motions[(row + column) % motions.length]! })));

test("the rotation covers all three pairs and detects a removed fitting", () => {
  const coverage = (rows: typeof rotation) => [
    new Set(rows.map(({ performer, garment }) => performer + "/" + garment)).size,
    new Set(rows.map(({ performer, motion }) => performer + "/" + motion)).size,
    new Set(rows.map(({ garment, motion }) => garment + "/" + motion)).size,
  ];
  assert.equal(rotation.length, 20);
  const full = [performers.length * garments.length, performers.length * motions.length, garments.length * motions.length];
  assert.deepEqual(coverage(rotation), full);
  assert.notDeepEqual(coverage(rotation.slice(1)), full);
});

/** Retain the additional examples alongside the complete rotation. */
const PAIRS: readonly { readonly performer: Performer; readonly garment: Garment; readonly motion: Motion }[] = [
  { performer: "machine", garment: "bandage", motion: "brings" },
  { performer: "small", garment: "sock", motion: "holds" },
  { performer: "child", garment: "cap", motion: "putsOn" },
  { performer: "longArms", garment: "mitten", motion: "pointsAt" },
];

/** The gaits in which the staged cases show each horse. */
const GAITS = {
  horse: ["walk", "trot", "amble", "canter", "gallop", "limp", "rein-back", "two-track", "draught"],
  cob: ["walk", "trot", "canter"],
  foal: ["walk"],
} as const satisfies Readonly<Record<string, readonly AutoMovieMotionAnimal.IGaitName[]>>;

const { compiler } = useStageCompiler();

/** The performers, and the two horses that only the gaits need. */
const BODIES = {
  ...MATRIX_PERFORMERS,
  cob: () => horseOf("cob"),
  foal: () => horseOf("foal"),
} as const satisfies Readonly<Record<string, () => IMatrixPerformer>>;

/** A body and its rig, read once in the session. */
const readPerformer = (() => {
  const known: Map<keyof typeof BODIES, { readonly one: IMatrixPerformer; readonly rig: IAutoMovieResolvedRig }> = new Map();
  afterAll((): void => known.clear());
  return (name: keyof typeof BODIES) => {
    if (!known.has(name)) {
      const one: IMatrixPerformer = BODIES[name]();
      known.set(name, { one, rig: readStillRigs([one]).actor! });
    }
    return known.get(name)!;
  };
})();

/** Measure a performer's leg only when a garment calls for it, once across its four cuts. */
const girths = new Map<Performer, number>();
const stool = placeBox({ id: "stool", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: null, at: { x: 0, y: 0.2, z: -0.3 } });
let supports: ReturnType<typeof readStillRigs> | undefined;
afterAll((): void => {
  girths.clear();
  supports = undefined;
});

function horseOf(animal: keyof typeof HORSE_INPUTS): IMatrixPerformer {
  return {
    ...placeModel({ declaration: AutoMovieArchetypePart.model("actor", AutoMovieArchetypePart.use(AutoMovieArchetypeHorse.part(HORSE_INPUTS[animal]), { seed: 3 })), at: ORIGIN, heightAt: "aimShoulder" }),
    takes: "leftFore", around: ["leftForeCannon", "leftForePastern"],
  };
}

function checkPair({ performer, garment, motion }: (typeof PAIRS)[number]): void {
  const { one, rig } = readPerformer(performer);
  const girth: number = girths.get(performer) ?? girthOfLink(rig, one.around);
  girths.set(performer, girth);
  const { draft, takes, loop } = MATRIX_GARMENTS[garment];
  const declaration: IAutoMovieGarmentDeclaration = { ...draft(girth), id: "garment" };
  const cut = compiler().model.product(declaration, { type: "cut" });
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  // It closes round the limb that was measured, with no more ease than a fifth.
  const round: number = loopOfGarment(cut.value satisfies IAutoMovieGarmentCut, loop);
  assert.ok(round >= girth * (1 - 1e-6) && round <= 1.2 * girth, `${round} m of cloth round ${girth} m`);

  const worn: IAutoMovieStagingBody = {
    id: "garment", rig: { type: "reference", target: "garment", id: "garment" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  };
  const act = MATRIX_MOTIONS[motion]({ end: onPart("actor", one.takes), site: onPart("garment", `garment/${takes}`), limb: onPart("actor", one.around[0]) });
  const rigs = { ...readStillRigs([{ body: worn, declaration }]), actor: rig };
  assert.deepEqual(readActErrors({ bodies: [one.body, worn], rigs, act }), []);
}

describe("Unlike performers, garments and motions", (): void => {
  test.each(rotation)("$performer $motion a $garment in the rotation", (pair): void => checkPair(pair));

  test.each(PAIRS)("$performer $motion a $garment", (pair): void => checkPair(pair));

  test("the same motion numbers work on another accepted body", (): void => {
    checkPair({ performer: "small", garment: "sock", motion: "holds" });
    checkPair({ performer: "child", garment: "sock", motion: "holds" });
  });

  test.each(Object.entries(MATRIX_ACTS).flatMap(([name, { by }]) => by.map((performer) => [name, performer] as const)))("the parts that %s names are parts of the performer %s", (name, performer): void => {
    const { one, rig } = readPerformer(performer);
    supports ??= readStillRigs([{ body: GROUND }, { body: stool }]);
    assert.deepEqual(readActErrors({ bodies: [GROUND, stool, one.body], rigs: { ...supports, actor: rig }, act: MATRIX_ACTS[name]!.act() }), []);
  });

  test("the parts that the acts of animals name are parts of a horse", (): void => {
    const { one, rig } = readPerformer("horse");
    const size = one.height;
    assert.ok(size !== undefined && size > 0);
    supports ??= readStillRigs([{ body: GROUND }, { body: stool }]);
    const rigs = { ground: supports.ground!, actor: rig };
    const unknown = Object.keys(AutoMovieMotionAnimal.ACTS).flatMap((name) => readActErrors({
      bodies: [GROUND, one.body], rigs,
      act: AutoMovieMotionAnimal.does({
        id: "act", from: STAGE_START, body: "actor", trunk: onPart("actor"), ground: onPart("ground", "top"),
        size, feet: AutoMovieMotionAnimal.FEET, what: name as AutoMovieMotionAnimal.IActName,
      }),
    }).map((reason) => `${name}: ${reason}`));
    assert.deepEqual(unknown, []);
  });
});

describe("What a limb is asked for lies inside its rig", (): void => {
  test.each(["longArms", "small", "child"] as const)("the thumb of %s can meet each finger", (performer): void => {
    const { rig } = readPerformer(performer);
    const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const site = (id: string): IAutoMovieResolvedRig.IFixed => {
      const on = rig.rig.sites?.find((one) => one.id === id)?.on;
      assert.ok(on?.type === "link", id);
      return { link: rig.links.findIndex((link) => link.id === on.id), transform: on.frame };
    };
    for (const finger of ["Index", "Middle", "Ring", "Little"]) {
      const bound = AutoMovieKinematicsReach.bound({ rig, from: site("rightThumbPad"), to: site(`right${finger}Pad`), free: null, values });
      assert.ok(bound.success);
      // A hem of cloth between both pads is a millimetre thick.
      assert.ok(bound.value.least <= 0.001, `${finger}: ${bound.value.least} m stay open`);
    }
  });

  test.each(performers)("at rest the parts of %s keep the distances that its rig states", (performer): void => {
    const { rig } = readPerformer(performer);
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      pose: {
        body: 0,
        root: { position: ORIGIN, rotation: LEVEL },
        values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
        velocity: null,
        rates: null,
      },
      want: {},
    });
    assert.ok(swept.success);
    const { frames } = swept.value;
    const frameOf = (link: number): IAutoMovieRigidTransform => ({
      position: { x: frames[7 * link]!, y: frames[7 * link + 1]!, z: frames[7 * link + 2]! },
      rotation: { x: frames[7 * link + 3]!, y: frames[7 * link + 4]!, z: frames[7 * link + 5]!, w: frames[7 * link + 6]! },
    });
    const links: ReadonlyMap<string, IAutoMovieRigLink> = new Map(rig.rig.links.map((link) => [link.id, link]));
    const pieces: Map<string, { readonly name: string; readonly link: number; readonly solids: readonly IAutoMovieRigSolid[]; readonly drawn: number }> = new Map();
    for (const [link, { id }] of rig.links.entries()) {
      const { solids, drawn = 0 } = links.get(id)!;
      pieces.set(id, { name: id, link, solids, drawn });
    }
    for (const { link, solids, drawn } of [...pieces.values()])
      for (const solid of solids)
        pieces.set(solid.id, { name: solid.id, link, solids: [solid], drawn });
    const prepared = new Map<IAutoMovieRigSolid, AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null>();
    const bodyOf = (solid: IAutoMovieRigSolid) => {
      let body = prepared.get(solid);
      if (body === undefined) {
        body = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid).value;
        prepared.set(solid, body);
      }
      return body;
    };
    const gap = AutoMovieGeometrySurfaceGapOperations.createSurfaceGap();
    const near: string[] = [];
    for (const stated of rig.rig.relations ?? []) {
      if (stated.type !== "apart") continue;
      for (const nameA of stated.a) {
        const pieceA = pieces.get(nameA);
        if (pieceA === undefined) continue;
        for (const nameB of stated.b) {
          const pieceB = pieces.get(nameB);
          if (pieceB === undefined) continue;
          const drawn = pieceA.drawn + pieceB.drawn;
          let worst = Infinity;
          for (const solidA of pieceA.solids) {
            const bodyA = bodyOf(solidA);
            if (bodyA === null) continue;
            for (const solidB of pieceB.solids) {
              const bodyB = bodyOf(solidB);
              if (bodyB === null) continue;
              const work = AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([bodyA, bodyB]);
              if (
                !AutoMovieGeometrySurfaceGapOperations.readSurfaceGap(
                  bodyA,
                  frameOf(pieceA.link),
                  bodyB,
                  frameOf(pieceB.link),
                  stated.gap + drawn,
                  work,
                  gap,
                )
              )
                continue;
              const distance = gap.distance - drawn;
              if (distance < worst) worst = distance;
            }
          }
          if (worst < stated.gap - 0.001)
            near.push(`${pieceA.name} and ${pieceB.name}: ${worst} m of ${stated.gap}`);
        }
      }
    }
    assert.deepEqual(near, []);
  });

  test.each((["horse", "cob", "foal"] as const).flatMap((animal) => GAITS[animal].map((gait) => [animal, gait] as const)))("the legs of a %s reach its places in a %s", (animal, gait): void => {
    const { one: { body, height: size }, rig } = readPerformer(animal);
    assert.ok(size !== undefined && size > 0);
    const { rotation: stands } = body.start!.place;
    const { feet, stride: { x = 0, z = 0 }, duty, sinks = 0 }: AutoMovieMotionAnimal.IGait = AutoMovieMotionAnimal.GAITS[gait];
    // The trunk is over a foot half way through its stand, so it comes and goes by half of the way of that stand.
    for (const foot of Object.keys(feet))
      for (const half of [-duty / 2, duty / 2]) {
        const { asked, least, most } = reachOfStand({
          rig, foot, trunk: { x: half * x * size, y: -sinks * size, z: half * z * size }, stands,
        });
        assert.ok(asked >= least && asked <= most, `${foot} at ${half} of a pass: ${asked} m asked of ${least} to ${most} m`);
      }
  });
});
