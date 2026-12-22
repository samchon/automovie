import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";
import type { IAutoMovieExpression, IAutoMovieHumanVisemeWeights } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../index";
import { applySceneExpression } from "./applySceneExpression";
import { buildImportedModel } from "./buildImportedModel";
import { prepareApplySceneExpression } from "./prepareApplySceneExpression";

describe("applySceneExpression", (): void => {
  /** Products of binary fractions such as 0.35 and 0.75 round once. */
  const WEIGHT_TOLERANCE: number = 1e-12;

  /** The last value an expression sink received for each name. */
  function sink(
    expression: IAutoMovieExpression | null,
    visemes?: IAutoMovieHumanVisemeWeights,
    object: THREE.Group = new THREE.Group(),
  ): Map<string, number> {
    const values: Map<string, number> = new Map();
    const model: IAutoMovieRenderModelObject = {
      object,
      bones: new Map(),
      parts: new Map(),
      expressionTargets: [{ setExpressionValue: (name: string, weight: number): void => void values.set(name, weight) }],
    };
    applySceneExpression(model, expression, visemes);
    return values;
  }

  function close(actual: number | undefined, expected: number, name: string): void {
    assert.ok(actual !== undefined && Math.abs(actual - expected) <= WEIGHT_TOLERANCE, `${name}: ${actual}`);
  }

  test("writes a preset and its scaled channels at the clamped intensity, then blendshapes over them", (): void => {
    const values: Map<string, number> = sink({
      preset: "happy",
      intensity: 2,
      blendshapes: [{ channel: "cheekSquintLeft", weight: 0.1 }],
    });
    close(values.get("happy"), 1, "preset");
    close(values.get("mouthSmileLeft"), 1, "smile");
    close(values.get("cheekSquintRight"), 0.35, "scaled");
    // A blendshape replaces the preset's value, even when lower.
    close(values.get("cheekSquintLeft"), 0.1, "blendshape");
  });

  test("resets every preset and ARKit name a sink may hold", (): void => {
    const values: Map<string, number> = sink({ preset: "neutral", intensity: 1, blendshapes: null });
    assert.equal(values.get("happy"), 0);
    assert.equal(values.get("jawOpen"), 0);
    assert.equal(values.get("blink"), 0);
    assert.ok([...values.values()].every((weight: number): boolean => weight === 0));
  });

  test("lets the dialogue mouth take the jaw as far as it speaks and keeps the rest", (): void => {
    function speak(visemes: IAutoMovieHumanVisemeWeights): Map<string, number> {
      return sink({ preset: "surprised", intensity: 1, blendshapes: null }, visemes);
    }
    // Surprise alone opens the jaw to 0.75. A quarter of an aa takes a quarter
    // of it and adds its own 0.25, so a line begins without a jump.
    const quarter: Map<string, number> = speak({ aa: 0.25, sil: 0.75 });
    close(quarter.get("jawOpen"), 0.75 * 0.75 + 0.25, "jaw");
    close(quarter.get("browInnerUp"), 1, "brows");
    close(speak({ sil: 1 }).get("jawOpen"), 0.75, "silent jaw");
    close(speak({ PP: 1 }).get("jawOpen"), 0, "closed jaw");
  });

  test("weighs a model's own viseme targets and yields the channels of the joints its visemes own", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.morphTargetDictionary = { viseme_aa: 0, viseme_PP: 1, jawLeft: 2, mouthSmileLeft: 3 };
    mesh.morphTargetInfluences = [0, 0, 0, 0];
    const model: IAutoMovieRenderModelObject = {
      object: new THREE.Group().add(mesh),
      bones: new Map(),
      parts: new Map(),
      expressionJoints: [{ channel: "jawLeft", joint: "jaw", flexion: 0, abduction: 0, twist: 4 }],
      visemeJoints: [{ viseme: "aa", joint: "jaw", flexion: 20, abduction: 0, twist: 0 }],
      visemeTargets: true,
    };
    const authored: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 1,
      blendshapes: [
        { channel: "jawLeft", weight: 1 },
        { channel: "mouthSmileLeft", weight: 0.5 },
      ],
    };
    applySceneExpression(model, authored, { aa: 0.75, sil: 0.25 });
    // The viseme's own target, never a preset; the jaw's channel yields by
    // the speaking share 0.75 and the smile stays.
    assert.deepEqual(mesh.morphTargetInfluences, [0.75, 0, 0.25, 0.5]);
    applySceneExpression(model, authored, { aa: 1 });
    // A held viseme owns the jaw alone.
    assert.deepEqual(mesh.morphTargetInfluences, [1, 0, 0, 0.5]);
    applySceneExpression(model, authored, { sil: 1 });
    // Outside a line the viseme targets clear and the authored jaw returns.
    assert.deepEqual(mesh.morphTargetInfluences, [0, 0, 1, 0.5]);
  });

  test("drives imported morph targets by exact or case-folded name within the influences", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.morphTargetDictionary = { JawOpen: 0, browInnerUp: 1, custom: 2, mouthFunnel: 3 };
    mesh.morphTargetInfluences = [0.5, 0.5, 0.5];
    sink({ preset: "neutral", intensity: 1, blendshapes: [{ channel: "jawOpen", weight: 0.4 }] }, undefined, new THREE.Group().add(mesh));
    // jawOpen reaches JawOpen, browInnerUp resets, an unknown name keeps its
    // value and an index past the influences is not written.
    assert.deepEqual(mesh.morphTargetInfluences, [0.4, 0, 0.5]);
  });

  test("plays an extra channel on the mesh's own target, or on its neighbour where the mesh has none", (): void => {
    const raised: IAutoMovieExpression = {
      preset: "neutral", intensity: 1, blendshapes: [{ channel: "browInnerUpLeft", weight: 0.8 }],
    };
    function face(dictionary: Record<string, number>): [IAutoMovieRenderModelObject, THREE.Mesh] {
      const mesh: THREE.Mesh = new THREE.Mesh();
      mesh.morphTargetDictionary = dictionary;
      mesh.morphTargetInfluences = [0, 0];
      return [buildImportedModel({ object: new THREE.Group().add(mesh), bones: {} }), mesh];
    }
    const [shaped, own] = face({ browInnerUp: 0, BrowInnerUpLeft: 1 });
    applySceneExpression(shaped, raised);
    assert.deepEqual(own.morphTargetInfluences, [0, 0.8]);
    applySceneExpression(shaped, null);
    assert.deepEqual(own.morphTargetInfluences, [0, 0]);

    const [plain, base] = face({ browInnerUp: 0, jawOpen: 1 });
    applySceneExpression(plain, raised);
    assert.deepEqual(base.morphTargetInfluences, [0.4, 0]);
  });

  test("starts a new pose for a skinned mesh, whose bounds follow its morphs", (): void => {
    const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh();
    skinned.boundingBox = new THREE.Box3();
    skinned.boundingSphere = new THREE.Sphere();
    sink(null, undefined, new THREE.Group().add(skinned));
    assert.equal(skinned.boundingBox, null);
    assert.equal(skinned.boundingSphere, null);
  });

  test("invalidates cached dictionary lookups when morphTargetDictionary is mutated in place", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    const dictionary: Record<string, number> = {
      JawOpen: 0,
      browInnerUp: 1,
      custom: 2,
    };
    mesh.morphTargetDictionary = dictionary;
    mesh.morphTargetInfluences = [0.5, 0.5, 0.77];
    const group: THREE.Group = new THREE.Group().add(mesh);

    // Populate cache on the initial dictionary snapshot.
    sink(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [{ channel: "jawOpen", weight: 0.4 }],
      },
      undefined,
      group,
    );
    assert.deepEqual(mesh.morphTargetInfluences, [0.4, 0, 0.77]);

    // Mutate the same dictionary object in place: delete JawOpen, remap
    // browInnerUp from 1 -> 2, custom from 2 -> 1, and add MouthSmileLeft at 0.
    delete dictionary.JawOpen;
    dictionary.MouthSmileLeft = 0;
    dictionary.custom = 1;
    dictionary.browInnerUp = 2;
    mesh.morphTargetInfluences = [0.9, 0.77, 0.8];

    sink(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [
          { channel: "jawOpen", weight: 0.4 },
          { channel: "mouthSmileLeft", weight: 0.25 },
        ],
      },
      undefined,
      group,
    );
    // Index 0 gets mouthSmileLeft (not stale JawOpen), index 1 keeps custom
    // untouched (not zeroed by stale browInnerUp sink), and index 2 resets browInnerUp.
    assert.deepEqual(mesh.morphTargetInfluences, [0.25, 0.77, 0]);
  });

  test("invalidates cached dictionary when mutated in place and then frozen", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    const dictionary: Record<string, number> = { MouthSmileLeft: 0, custom: 1 };
    mesh.morphTargetDictionary = dictionary;
    mesh.morphTargetInfluences = [0, 0.6];
    const group: THREE.Group = new THREE.Group().add(mesh);

    // Populate cache before mutation + freeze.
    sink(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [{ channel: "mouthSmileLeft", weight: 0.3 }],
      },
      undefined,
      group,
    );
    assert.deepEqual(mesh.morphTargetInfluences, [0.3, 0.6]);

    // Mutate in place (MouthSmileLeft: 0 -> 1, custom: 1 -> 0) and freeze before next call.
    dictionary.MouthSmileLeft = 1;
    dictionary.custom = 0;
    Object.freeze(dictionary);
    mesh.morphTargetInfluences = [0.6, 0];

    sink(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [{ channel: "mouthSmileLeft", weight: 0.8 }],
      },
      undefined,
      group,
    );
    // Index 0 (custom) must remain untouched, and index 1 (MouthSmileLeft) must receive 0.8.
    assert.deepEqual(mesh.morphTargetInfluences, [0.6, 0.8]);
  });

  test("ignores non-integer, negative, out-of-range, and 32-bit-overflow dictionary indices without corrupting influences", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.morphTargetDictionary = {
      jawOpen: Number.NaN,
      mouthSmileLeft: 4_294_967_296,
      browDownLeft: 2_147_483_648,
      cheekPuff: -1,
      browInnerUp: 1.5,
      custom: 0,
    };
    mesh.morphTargetInfluences = [0.42, 0.55];
    sink(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [{ channel: "jawOpen", weight: 0.9 }],
      },
      undefined,
      new THREE.Group().add(mesh),
    );
    // Neither NaN, 2^32 (must not wrap to 0), 2^31 (must not turn negative), -1, nor 1.5 may alter influences[0..1].
    assert.deepEqual(mesh.morphTargetInfluences, [0.42, 0.55]);
    assert.equal(Object.keys(mesh.morphTargetInfluences).length, 2);
  });

  test("reuses compiled morph dictionaries with single snapshot pass on repeated frames, isolates unrelated meshes, and recompiles once on mutation", (): void => {
    const buildCountedMesh = (
      initialIndex: number,
    ): {
      readonly mesh: THREE.Mesh;
      readonly group: THREE.Group;
      readonly setIndex: (next: number) => void;
      readonly getReads: () => number;
    } => {
      let currentIndex: number = initialIndex;
      let reads: number = 0;
      const dictionary: Record<string, number> = {};
      Object.defineProperty(dictionary, "JawOpen", {
        enumerable: true,
        configurable: true,
        get(): number {
          reads += 1;
          return currentIndex;
        },
      });
      dictionary.mouthSmileLeft = 1;
      const mesh: THREE.Mesh = new THREE.Mesh();
      mesh.morphTargetDictionary = dictionary;
      mesh.morphTargetInfluences = [0, 0, 0];
      return {
        mesh,
        group: new THREE.Group().add(mesh),
        setIndex: (next: number): void => {
          currentIndex = next;
        },
        getReads: (): number => reads,
      };
    };

    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished(() => compiler.close());
    const a = buildCountedMesh(0);
    const b = buildCountedMesh(2);
    const applyA = prepareApplySceneExpression(compiler.motion.author, {
      object: a.group,
      bones: new Map(),
      parts: new Map(),
    });
    const applyB = prepareApplySceneExpression(compiler.motion.author, {
      object: b.group,
      bones: new Map(),
      parts: new Map(),
    });
    const expr: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 1,
      blendshapes: [{ channel: "jawOpen", weight: 0.5 }],
    };

    // Frame 0 compiles dictionary A (1 read of JawOpen during initial compile).
    applyA(expr);
    assert.equal(a.getReads(), 1);
    assert.equal(a.mesh.morphTargetInfluences![0], 0.5);

    // 20 repeated frames hit the cached snapshot (exact 1 snapshot read per frame, 0 recompiles).
    for (let i: number = 0; i < 20; ++i) applyA(expr);
    assert.equal(a.getReads(), 21);

    // Unrelated mesh B compiles independently and causes 0 reads on A.
    applyB(expr);
    assert.equal(b.getReads(), 1);
    assert.equal(a.getReads(), 21);
    applyA(expr);
    assert.equal(a.getReads(), 22);

    // Mutating A's dictionary triggers snapshot mismatch (+1 read) + recompile (+1 read = +2 total),
    // then returns to 1 read per frame on subsequent cache hits.
    a.setIndex(2);
    applyA(expr);
    assert.equal(a.getReads(), 24);
    assert.equal(a.mesh.morphTargetInfluences![2], 0.5);
    applyA(expr);
    assert.equal(a.getReads(), 25);
  });

  test("applySceneExpression traverses once per call and prepareApplySceneExpression traverses zero times per frame", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.morphTargetDictionary = { JawOpen: 0, mouthSmileLeft: 1 };
    mesh.morphTargetInfluences = [0, 0];
    const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh();
    skinned.morphTargetDictionary = { JawOpen: 0, mouthSmileLeft: 1 };
    skinned.morphTargetInfluences = [0, 0];

    let sentinelVisits: number = 0;
    const sentinel: THREE.Object3D = new THREE.Object3D();
    const emptyChildren: THREE.Object3D[] = [];
    Object.defineProperty(sentinel, "children", {
      configurable: true,
      get(): THREE.Object3D[] {
        sentinelVisits += 1;
        return emptyChildren;
      },
    });
    const root: THREE.Group = new THREE.Group();
    root.add(mesh, skinned, sentinel);

    const sinkValues: Map<string, number> = new Map();
    const model: IAutoMovieRenderModelObject = {
      object: root,
      bones: new Map(),
      parts: new Map(),
      expressionTargets: [
        {
          setExpressionValue: (name: string, weight: number): void =>
            void sinkValues.set(name, weight),
        },
      ],
    };

    // Standalone applySceneExpression performs exactly 1 scene traversal per
    // call (not 2: morph targets + skinned invalidation share a single pass).
    skinned.boundingBox = new THREE.Box3();
    skinned.boundingSphere = new THREE.Sphere();
    applySceneExpression(model, {
      preset: "neutral",
      intensity: 1,
      blendshapes: [{ channel: "jawOpen", weight: 0.35 }],
    });
    assert.equal(sentinelVisits, 1);
    assert.equal(mesh.morphTargetInfluences[0], 0.35);
    assert.equal(skinned.morphTargetInfluences[0], 0.35);
    assert.equal(skinned.boundingBox, null);
    assert.equal(skinned.boundingSphere, null);

    // Prepared expression writer traverses once during prepare and 0 times
    // across 25 subsequent varied expression + viseme frames.
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const applyPrepared: ReturnType<typeof prepareApplySceneExpression> =
      prepareApplySceneExpression(compiler.motion.author, model);
    assert.equal(sentinelVisits, 2);

    for (let frame: number = 0; frame < 25; ++frame) {
      skinned.boundingBox = new THREE.Box3();
      skinned.boundingSphere = new THREE.Sphere();
      const smile: number = ((frame % 5) + 1) * 0.15;
      const aa: number = frame % 2 === 0 ? 0.4 : 0.7;
      applyPrepared(
        {
          preset: "neutral",
          intensity: 1,
          blendshapes: [{ channel: "mouthSmileLeft", weight: smile }],
        },
        { aa },
      );
      close(mesh.morphTargetInfluences[0], aa, `frame ${frame} mesh jawOpen`);
      close(
        mesh.morphTargetInfluences[1],
        smile,
        `frame ${frame} mesh mouthSmileLeft`,
      );
      close(
        skinned.morphTargetInfluences[0],
        aa,
        `frame ${frame} skinned jawOpen`,
      );
      close(
        sinkValues.get("mouthSmileLeft"),
        smile,
        `frame ${frame} sink mouthSmileLeft`,
      );
      assert.equal(skinned.boundingBox, null);
      assert.equal(skinned.boundingSphere, null);
    }
    assert.equal(sentinelVisits, 2);
  });

  test("prepareApplySceneExpression observes live expressionTargets, viseme routing, and object replacement without extra traversals", (): void => {
    const meshA: THREE.Mesh = new THREE.Mesh();
    meshA.morphTargetDictionary = { viseme_aa: 0, jawOpen: 1, mouthSmileLeft: 2 };
    meshA.morphTargetInfluences = [0, 0, 0];
    let sentinelAVisits: number = 0;
    const sentinelA: THREE.Object3D = new THREE.Object3D();
    const emptyA: THREE.Object3D[] = [];
    Object.defineProperty(sentinelA, "children", {
      configurable: true,
      get(): THREE.Object3D[] {
        sentinelAVisits += 1;
        return emptyA;
      },
    });
    const rootA: THREE.Group = new THREE.Group();
    rootA.add(meshA, sentinelA);

    const sinkAValues: Map<string, number> = new Map();
    const sinkBValues: Map<string, number> = new Map();
    let sinkACalls: number = 0;
    let sinkBCalls: number = 0;
    const model: IAutoMovieRenderModelObject = {
      object: rootA,
      bones: new Map(),
      parts: new Map(),
      expressionTargets: [
        {
          setExpressionValue: (name: string, weight: number): void => {
            sinkACalls += 1;
            sinkAValues.set(name, weight);
          },
        },
      ],
    };

    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const applyPrepared: ReturnType<typeof prepareApplySceneExpression> =
      prepareApplySceneExpression(compiler.motion.author, model);
    assert.equal(sentinelAVisits, 1);

    const smileExpr: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 1,
      blendshapes: [{ channel: "mouthSmileLeft", weight: 0.6 }],
    };

    // Initial call drives sinkA.
    applyPrepared(smileExpr, { aa: 0.5 });
    assert.ok(sinkACalls > 0);
    close(sinkAValues.get("mouthSmileLeft"), 0.6, "initial sinkA smile");
    close(meshA.morphTargetInfluences[1], 0.5, "initial meshA jawOpen");
    assert.equal(sentinelAVisits, 1);

    // Replace expressionTargets: sinkA stops receiving calls, sinkB receives them, 0 extra traversals.
    const callsAfterFirst: number = sinkACalls;
    model.expressionTargets = [
      {
        setExpressionValue: (name: string, weight: number): void => {
          sinkBCalls += 1;
          sinkBValues.set(name, weight);
        },
      },
    ];
    applyPrepared(
      {
        preset: "neutral",
        intensity: 1,
        blendshapes: [{ channel: "mouthSmileLeft", weight: 0.25 }],
      },
      { aa: 0.4 },
    );
    assert.equal(sinkACalls, callsAfterFirst);
    assert.ok(sinkBCalls > 0);
    close(sinkBValues.get("mouthSmileLeft"), 0.25, "replaced sinkB smile");
    assert.equal(sentinelAVisits, 1);

    // Remove expressionTargets: neither sink is written, morphs still update, 0 extra traversals.
    const sinkBCallsBeforeRemove: number = sinkBCalls;
    model.expressionTargets = undefined;
    applyPrepared(smileExpr, { aa: 0.8 });
    assert.equal(sinkACalls, callsAfterFirst);
    assert.equal(sinkBCalls, sinkBCallsBeforeRemove);
    close(meshA.morphTargetInfluences[1], 0.8, "removed-sink meshA jawOpen");
    assert.equal(sentinelAVisits, 1);

    // Toggle visemeTargets live: routes aa to viseme_aa instead of jawOpen, 0 extra traversals.
    model.visemeTargets = true;
    applyPrepared(smileExpr, { aa: 0.75 });
    close(meshA.morphTargetInfluences[0], 0.75, "toggled viseme_aa");
    close(meshA.morphTargetInfluences[1], 0, "toggled jawOpen cleared");
    assert.equal(sentinelAVisits, 1);

    // Replacing model.object re-indexes the new root exactly once and never re-traverses rootA.
    const meshB: THREE.Mesh = new THREE.Mesh();
    meshB.morphTargetDictionary = { viseme_aa: 0, mouthSmileLeft: 1 };
    meshB.morphTargetInfluences = [0, 0];
    let sentinelBVisits: number = 0;
    const sentinelB: THREE.Object3D = new THREE.Object3D();
    const emptyB: THREE.Object3D[] = [];
    Object.defineProperty(sentinelB, "children", {
      configurable: true,
      get(): THREE.Object3D[] {
        sentinelBVisits += 1;
        return emptyB;
      },
    });
    const rootB: THREE.Group = new THREE.Group();
    rootB.add(meshB, sentinelB);
    model.object = rootB;

    applyPrepared(smileExpr, { aa: 0.9 });
    assert.equal(sentinelAVisits, 1);
    assert.equal(sentinelBVisits, 1);
    close(meshB.morphTargetInfluences[0], 0.9, "swapped rootB viseme_aa");
    close(meshB.morphTargetInfluences[1], 0.6, "swapped rootB smile");

    applyPrepared(smileExpr, { aa: 0.3 });
    assert.equal(sentinelBVisits, 1);
    close(meshB.morphTargetInfluences[0], 0.3, "second rootB viseme_aa");
  });
});
