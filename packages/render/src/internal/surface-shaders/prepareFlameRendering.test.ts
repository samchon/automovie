import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmView, IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import { AutoMovieRenderFlame, AutoMovieRenderNode } from "../../index";
import { createFilmIndirectStage } from "../film-compositing/createFilmIndirectStage";
import { disposeFilmIndirectStage } from "../film-compositing/disposeFilmIndirectStage";
import { occludeFilmIndirectStage } from "../film-compositing/occludeFilmIndirectStage";
import { readDepthOffset } from "../render-order/readDepthOffset";
import { NORMAL_PASS } from "../render-passes/NORMAL_PASS";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { maskRoots } from "../semantic-mask/maskRoots";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { prepareFlameRendering } from "./prepareFlameRendering";

const candle: IAutoMovieFilmView.IFlame = {
  id: "glow", node: "lamp", visible: true,
  frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  mesh: vertexColourMesh(),
  emission: { luminance: 1000, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null } },
  translucent: true,
};

function mounted(): IAutoMovieRenderModelObject {
  return { object: new THREE.Group(), bones: new Map(), parts: new Map() };
}

function props(flames: IAutoMovieFilmView.IFlame[], prop: IAutoMovieRenderModelObject): IAutoMovieRenderPrepareFlamesProps {
  return {
    view: { shotId: "test", flames },
    resolveNode: (id: string) => id === "lamp" ? prop : undefined,
  };
}

function flame(prop: IAutoMovieRenderModelObject): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const [mesh] = prop.object.children;
  assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshBasicMaterial);
  return mesh;
}

describe("prepareFlameRendering", (): void => {
  test("keeps slash and percent cue identities separate through emission and masking", () => {
    const scene = new THREE.Scene();
    const models = new Map(["a", "a/b", "room/lamp"].map((node) => [node, mounted()] as const));
    for (const model of models.values()) scene.add(model.object);
    const pairs = [
      ["a", "b/c", "flame:a/b%2Fc"], ["a/b", "c", "flame:a/b/c"],
      ["a", "b%2Fc", "flame:a/b%252Fc"], ["room/lamp", "wick", "flame:room/lamp/wick"],
    ] as const;
    const flames = pairs.map(([node, id], i) => ({
      ...candle, node, id, emission: { ...candle.emission, luminance: 4 * (i + 1) },
    }));
    const handle = AutoMovieRenderFlame.prepare({
      view: { shotId: "room", flames }, resolveNode: (node) => models.get(node),
    });
    try {
      for (const order of [flames, [...flames].reverse(), flames]) {
        handle.apply({ shotId: "room", flames: order });
        const roots = maskRoots({ scene, mask: {
          version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
          unaddressed: [], digest: "room",
          entries: flames.map((cue, i) => ({
            ...AutoMovieRenderNode.flame(cue), nodes: [...AutoMovieRenderNode.flame(cue).nodes],
            slot: null, color: `#00000${i + 1}`,
          })),
        } });
        assert.equal(roots.size, 4);
        for (const [i, [node, id, name]] of pairs.entries()) {
          assert.equal(AutoMovieRenderNode.autoMovieFlameNodeName(node, id), name);
          const mesh = scene.getObjectByName(name);
          assert.ok(mesh instanceof THREE.Mesh);
          assert.equal(mesh.parent, models.get(node)!.object);
          assert.deepEqual(mesh.material.color.toArray(), [4 * (i + 1), 2 * (i + 1), i + 1]);
          assert.equal(roots.get(mesh)?.id, name);
          assert.equal(roots.get(mesh)?.owner, "node:" + node);
        }
      }
    } finally {
      handle.dispose();
    }
    for (const model of models.values()) assert.equal(model.object.children.length, 0);
  });

  test("refreshes cached extents and pending writes before widening at primitive restart", (): void => {
    const prop = mounted();
    const draw = AutoMovieRenderFlame.prepare(props([candle], prop));
    const mesh = flame(prop);
    const first = mesh.geometry;
    const apply = (shape: IAutoMovieMesh): void =>
      draw.apply(props([{ ...candle, mesh: shape }], prop).view);
    try {
      first.computeBoundingBox();
      const position = first.getAttribute("position");
      assert.ok(position instanceof THREE.BufferAttribute);
      position.addUpdateRange(0, 1);
      apply({ ...candle.mesh, positions: [8, 0, 0, 9, 0, 0, 8, 1, 0] });
      assert.equal(mesh.geometry, first);
      assert.deepEqual(position.updateRanges, []);
      assert.deepEqual(new THREE.Box3().setFromObject(mesh).min.toArray(), [8, 0.2, 0]);
      assert.deepEqual(first.boundingSphere?.center.toArray(), [8.5, 0.5, 0]);

      const positions: number[] = new Array<number>(65536 * 3).fill(0);
      positions[3] = 1;
      positions[65535 * 3 + 1] = 1;
      const wide = { positions, normals: null, uvs: null, skin: null };
      apply({ ...wide, indices: [0, 1, 65534] });
      const narrow = mesh.geometry;
      assert.ok(narrow.index?.array instanceof Uint16Array);
      let released: number = 0;
      narrow.addEventListener("dispose", (): void => { ++released; });
      apply({ ...wide, indices: [0, 1, 65535] });
      assert.ok(mesh.geometry.index?.array instanceof Uint32Array);
      assert.deepEqual(Array.from(mesh.geometry.index.array), [0, 1, 65535]);
      assert.equal(released, 1);
    } finally {
      draw.dispose();
    }
  });

  test("detaches every flame and releases its resources once after a listener throws", (): void => {
    const prop = mounted();
    const draw = AutoMovieRenderFlame.prepare(props([candle, { ...candle, id: "other" }], prop));
    const events: string[] = [];
    const failure = new Error("geometry listener");
    for (const child of prop.object.children) {
      assert.ok(child instanceof THREE.Mesh);
      child.geometry.addEventListener("dispose", (): void => {
        events.push(child.name);
        if (child.name === "flame:lamp/glow") throw failure;
      });
      child.material.addEventListener("dispose", (): void => { events.push("material"); });
    }
    assert.throws(() => draw.dispose(), (error: unknown): boolean => error === failure);
    draw.dispose();
    assert.deepEqual(prop.object.children, []);
    assert.deepEqual(events, ["flame:lamp/glow", "material", "flame:lamp/other", "material"]);
  });

  test("mounts each cue on its prop at the emitter, unshadowed and in no fixed order", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    assert.deepEqual(
      [mesh.name, mesh.position.toArray(), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder],
      ["flame:lamp/glow", [0, 0.2, 0], false, false, 0],
    );
    // An unbound cue glows at its own emission.
    assert.deepEqual(mesh.material.color.toArray(), [1000, 500, 250]);
  });

  test("draws the flame before the glass that holds it, seen from every side", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const glass: THREE.Mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.5, 3),
      new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.15 }),
    );
    const beside: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      glass.material,
    );
    beside.position.x = 4;
    prop.object.add(glass, beside);
    prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Object3D | undefined = prop.object.getObjectByName("flame:lamp/glow");
    assert.ok(mesh instanceof THREE.Mesh);
    const centre = (object: THREE.Mesh): THREE.Vector3 =>
      object.geometry.boundingSphere!.center.clone().applyMatrix4(object.matrixWorld);
    for (const direction of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
      const view: THREE.Vector3 = new THREE.Vector3(...direction);
      const far = (object: THREE.Mesh): number => view.dot(centre(object)) + readDepthOffset(object);
      assert.ok(far(mesh) > far(glass));
    }
    // The part beside the flame does not hold it, so it adds nothing.
    assert.ok(readDepthOffset(mesh) < 1);
  });

  test("uses resolved visibility, mesh and emission without replacing buffers", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = AutoMovieRenderFlame.prepare(props([candle], prop));
    const mesh = flame(prop);
    const position = mesh.geometry.getAttribute("position");
    flames.apply({ shotId: "test", flames: [{ ...candle, visible: false }] });
    assert.equal(mesh.visible, false);
    const next: IAutoMovieFilmView.IFlame = {
      ...candle, emission: { ...candle.emission, luminance: 20 }, mesh: vertexColourMesh(),
    };
    next.mesh.positions[0] = 0.5;
    flames.apply({ shotId: "test", flames: [next] });
    assert.equal(mesh.visible, true);
    assert.equal(mesh.geometry.getAttribute("position"), position);
    assert.equal(position.getX(0), 0.5);
    assert.deepEqual(mesh.material.color.toArray(), [20, 10, 5]);
    assert.throws(() => flames.apply({ shotId: "other", flames: [next] }), /shot/);
    flames.dispose();
  });

  test("lets burning gas shine over what lies behind it, and a glowing bed hide it", (): void => {
    const drawn = (translucent: boolean): unknown[] => {
      const prop: IAutoMovieRenderModelObject = mounted();
      prepareFlameRendering(props([{ ...candle, translucent }], prop));
      const { transparent, depthWrite, blending } = flame(prop).material;
      return [transparent, depthWrite, blending];
    };
    assert.deepEqual(drawn(true), [true, false, THREE.AdditiveBlending]);
    assert.deepEqual(drawn(false), [false, true, THREE.NormalBlending]);
  });

  test("lists a flame without its prop and burns the others", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const { missing } = prepareFlameRendering(props([{ ...candle, node: "lost" }, candle], prop));
    assert.deepEqual(missing, ["flame:lost/glow"]);
    assert.equal(flame(prop).visible, true);
  });

  test("follows flames that appear, go out or change their mesh within the shot", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh = flame(prop);
    const { positions, normals, indices } = candle.mesh;
    const double: IAutoMovieFilmView.IFlame = { ...candle, mesh: { ...candle.mesh,
      positions: [...positions, ...positions], normals: [...normals!, ...normals!], indices: indices && [...indices] } };
    flames.apply({ shotId: "test", flames: [{ ...candle, id: "second" }, double] });
    assert.deepEqual(prop.object.children.map(({ name, visible }) => [name, visible]),
      [["flame:lamp/glow", true], ["flame:lamp/second", true]]);
    assert.equal(mesh.geometry.getAttribute("position").count, 2 * positions.length / 3);
    flames.apply({ shotId: "test", flames: [{ ...candle, id: "second" }] });
    assert.deepEqual(prop.object.children.map(({ visible }): boolean => visible), [false, true]);
    flames.dispose();
  });

  test("reads no triangles of a flame that is out and writes those of a still one once", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    let reads: number = 0;
    const lit = (visible: boolean): IAutoMovieFilmView.IFlame => ({
      ...candle, visible,
      get mesh(): IAutoMovieFilmView.IFlame["mesh"] {
        ++reads;
        return candle.mesh;
      },
    });
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([lit(false)], prop));
    assert.deepEqual([reads, prop.object.children.length, flames.missing], [0, 0, []]);
    flames.apply({ shotId: "test", flames: [lit(true)] });
    const position = flame(prop).geometry.getAttribute("position");
    assert.ok(position instanceof THREE.BufferAttribute);
    const written: number = position.version;
    flames.apply({ shotId: "test", flames: [lit(true)] });
    assert.equal(position.version, written);
    reads = 0;
    flames.apply({ shotId: "test", flames: [lit(false)] });
    assert.deepEqual([reads, flame(prop).visible], [0, false]);
    flames.dispose();
  });

  test("unmounts and retires every flame once on dispose", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    let retired: number = 0;
    mesh.geometry.addEventListener("dispose", (): void => {
      ++retired;
    });
    flames.dispose();
    flames.dispose();
    assert.deepEqual([prop.object.children.length, retired], [0, 1]);
  });

  test("preserves direct-division binary32 flame normals, through-shading bounds, and indirect/guide pass routing (#8725)", (): void => {
    const RINGS: number = 24;
    const CORNERS: number = 32;
    const INNER_VERTICES_PER_TONGUE: number = (RINGS - 1) * CORNERS;
    const VERTICES_PER_TONGUE: number = 2 + INNER_VERTICES_PER_TONGUE;
    assert.equal(INNER_VERTICES_PER_TONGUE, 736);

    function buildFlameMesh(
      tongues: number,
      sway: number,
      scale: number = 1,
    ): IAutoMovieMesh {
      const positions: number[] = new Array<number>(
        tongues * VERTICES_PER_TONGUE * 3,
      );
      const normals: number[] = new Array<number>(
        tongues * VERTICES_PER_TONGUE * 3,
      );
      const indices: number[] =
        AutoMovieGeometryMeshBuildingOperations.buildRevolvedSpineIndices(
          tongues,
          RINGS,
          CORNERS,
        );
      for (let t: number = 0; t < tongues; ++t) {
        const rx: Float64Array = new Float64Array(RINGS);
        const ry: Float64Array = new Float64Array(RINGS);
        const rz: Float64Array = new Float64Array(RINGS);
        const rr: Float64Array = new Float64Array(RINGS);
        const baseOffset: number = (t - (tongues - 1) / 2) * 0.08 * scale;
        for (let r: number = 0; r < RINGS; ++r) {
          const u: number = (r + 1) / RINGS;
          rx[r] = baseOffset + sway * u * u * scale;
          ry[r] = u * 0.4 * scale;
          rz[r] = -0.5 * sway * u * u * scale;
          rr[r] = r === RINGS - 1 ? 0 : Math.sin(u * Math.PI) * 0.09 * scale;
        }
        AutoMovieGeometryMeshBuildingOperations.writeRevolvedSpineSurface(
          positions,
          normals,
          t * VERTICES_PER_TONGUE * 3,
          baseOffset,
          0,
          0,
          rx,
          ry,
          rz,
          rr,
          RINGS,
          CORNERS,
        );
      }
      return { positions, normals, indices, uvs: null, skin: null };
    }

    // 1. Real Geometry -> Render consumer mount & in-place updates for 1 still tongue (736 interior)
    //    and 7 moving tongues (5,152 interior): exact Math.fround narrowing, separate tip normal,
    //    zero redundant buffer writes on repeat, and bit-exact return after out-of-order seek.
    const stillMesh: IAutoMovieMesh = buildFlameMesh(1, 0);
    const propStill: IAutoMovieRenderModelObject = mounted();
    const stillFlames: IAutoMovieRenderFlamesObject =
      AutoMovieRenderFlame.prepare(
        props([{ ...candle, mesh: stillMesh }], propStill),
      );
    const stillObj = flame(propStill);
    const stillNormAttr = stillObj.geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute;
    assert.ok(stillNormAttr.array instanceof Float32Array);
    assert.equal(stillNormAttr.count, VERTICES_PER_TONGUE);
    for (let i: number = 0; i < stillMesh.normals!.length; ++i)
      assert.ok(
        Object.is(stillNormAttr.array[i], Math.fround(stillMesh.normals![i]!)),
      );
    // Tip normal points upward (+Y) and repeated apply with identical mesh writes nothing.
    assert.ok(stillNormAttr.getY(VERTICES_PER_TONGUE - 1) > 0.99);
    const stillVersion: number = stillNormAttr.version;
    stillFlames.apply({ shotId: "test", flames: [{ ...candle, mesh: stillMesh }] });
    assert.equal(stillNormAttr.version, stillVersion);
    stillFlames.dispose();

    const poseA: IAutoMovieMesh = buildFlameMesh(7, 0.05);
    const poseB: IAutoMovieMesh = buildFlameMesh(7, -0.08);
    assert.equal(poseA.normals!.length, 7 * VERTICES_PER_TONGUE * 3);
    const propFire: IAutoMovieRenderModelObject = mounted();
    const fireFlames: IAutoMovieRenderFlamesObject =
      AutoMovieRenderFlame.prepare(
        props([{ ...candle, mesh: poseA }], propFire),
      );
    const fireObj = flame(propFire);
    const fireNormAttr = fireObj.geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute;
    const poseASnapshot: Float32Array = new Float32Array(
      fireNormAttr.array as Float32Array,
    );
    fireFlames.apply({ shotId: "test", flames: [{ ...candle, mesh: poseB }] });
    assert.strictEqual(fireObj.geometry.getAttribute("normal"), fireNormAttr);
    for (let i: number = 0; i < poseB.normals!.length; ++i)
      assert.ok(
        Object.is(fireNormAttr.array[i], Math.fround(poseB.normals![i]!)),
      );
    // Out-of-order seek back to poseA reproduces bit-exact binary32 normals in place.
    fireFlames.apply({ shotId: "test", flames: [{ ...candle, mesh: poseA }] });
    assert.strictEqual(fireObj.geometry.getAttribute("normal"), fireNormAttr);
    for (let i: number = 0; i < poseASnapshot.length; ++i)
      assert.ok(Object.is(fireNormAttr.array[i], poseASnapshot[i]));
    fireFlames.dispose();

    // 2. Subnormal (1e-310), extreme finite (1e150, 1e-150), and degenerate zero/tip inputs:
    //    subnormal denominators would overflow a naive 1/len reciprocal, while scaled norm + direct
    //    division retains finite unit normals through Render's Float32Array normal attribute.
    for (const scale of [1e150, 1e-150, 1e-310]) {
      const extremeMesh: IAutoMovieMesh = buildFlameMesh(1, 0.02, scale);
      const tol: number = scale < 1e-300 ? 1e-11 : 1e-12;
      for (let v: number = 0; v < VERTICES_PER_TONGUE; ++v) {
        const off: number = v * 3;
        const len: number = Math.hypot(
          extremeMesh.normals![off]!,
          extremeMesh.normals![off + 1]!,
          extremeMesh.normals![off + 2]!,
        );
        assert.ok(Math.abs(len - 1) <= tol, `scale=${scale} v=${v} len=${len}`);
      }
      // Mount the extreme-scale normals on unit-scale positions so Three's binary32
      // bounding sphere stays finite while testing exact Float32Array normal narrowing.
      const mountedExtreme: IAutoMovieMesh = {
        ...stillMesh,
        normals: extremeMesh.normals,
      };
      const propExtreme: IAutoMovieRenderModelObject = mounted();
      const extremeFlames: IAutoMovieRenderFlamesObject =
        AutoMovieRenderFlame.prepare(
          props([{ ...candle, mesh: mountedExtreme }], propExtreme),
        );
      const normAttr = flame(propExtreme).geometry.getAttribute(
        "normal",
      ) as THREE.BufferAttribute;
      for (let v: number = 0; v < normAttr.count; ++v) {
        const len: number = Math.hypot(
          normAttr.getX(v),
          normAttr.getY(v),
          normAttr.getZ(v),
        );
        assert.ok(Math.abs(len - 1) <= 1e-5, `scale=${scale} v=${v} len=${len}`);
      }
      extremeFlames.dispose();
    }

    // 2b. Area-only / extinguished frames skip mesh reads completely for both 1 and 7 tongues,
    //     and mounted triangle winding matches mounted binary32 vertex normals across interior + tip.
    for (const tongues of [1, 7]) {
      const built: IAutoMovieMesh = buildFlameMesh(tongues, tongues === 1 ? 0 : 0.05);
      let getterReads: number = 0;
      const lazyCue = (visible: boolean): IAutoMovieFilmView.IFlame => ({
        ...candle,
        visible,
        get mesh(): IAutoMovieMesh {
          ++getterReads;
          return built;
        },
      });
      const propLazy: IAutoMovieRenderModelObject = mounted();
      const lazyFlames: IAutoMovieRenderFlamesObject = AutoMovieRenderFlame.prepare(
        props([lazyCue(false)], propLazy),
      );
      assert.equal(getterReads, 0, `area-only/off frame must trigger 0 mesh reads (${tongues} tongues)`);
      lazyFlames.apply({ shotId: "test", flames: [lazyCue(false)] });
      assert.equal(getterReads, 0);
      lazyFlames.apply({ shotId: "test", flames: [lazyCue(true)] });
      assert.equal(getterReads, 1);
      // Verify outward triangle winding agrees with mounted binary32 normals across every non-degenerate face.
      const geom = flame(propLazy).geometry;
      const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
      const normAttr = geom.getAttribute("normal") as THREE.BufferAttribute;
      const idx = geom.getIndex()!;
      const p0 = new THREE.Vector3();
      const p1 = new THREE.Vector3();
      const p2 = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const faceN = new THREE.Vector3();
      const avgV = new THREE.Vector3();
      let checkedFaces: number = 0;
      for (let t: number = 0; t < idx.count; t += 3) {
        const a: number = idx.getX(t);
        const b: number = idx.getX(t + 1);
        const c: number = idx.getX(t + 2);
        p0.fromBufferAttribute(posAttr, a);
        p1.fromBufferAttribute(posAttr, b);
        p2.fromBufferAttribute(posAttr, c);
        e1.subVectors(p1, p0);
        e2.subVectors(p2, p0);
        faceN.crossVectors(e1, e2);
        if (faceN.lengthSq() <= 1e-12) continue;
        avgV.set(
          normAttr.getX(a) + normAttr.getX(b) + normAttr.getX(c),
          normAttr.getY(a) + normAttr.getY(b) + normAttr.getY(c),
          normAttr.getZ(a) + normAttr.getZ(b) + normAttr.getZ(c),
        );
        assert.ok(faceN.dot(avgV) > 0, `inward winding on face ${t / 3} (${tongues} tongues)`);
        ++checkedFaces;
      }
      assert.ok(checkedFaces > 0);
      // Closest-view (0.25 m camera distance) float32 transform, barycentric interpolation,
      // renormalization, and additive glow factor stay finite and within [0, 0.5] across rest and motion.
      const closeCam = new THREE.PerspectiveCamera(45, 1, 0.05, 10);
      closeCam.position.set(0, 0.2, 0.25);
      closeCam.lookAt(0, 0.2, 0);
      closeCam.updateMatrixWorld(true);
      const mv = new THREE.Matrix4().multiplyMatrices(closeCam.matrixWorldInverse, flame(propLazy).matrixWorld);
      const nm = new THREE.Matrix3().getNormalMatrix(mv);
      const vN = new THREE.Vector3();
      const vP = new THREE.Vector3();
      const vView = new THREE.Vector3();
      for (let v: number = 0; v < Math.min(normAttr.count, 64); ++v) {
        vN.fromBufferAttribute(normAttr, v).applyMatrix3(nm).normalize();
        vP.fromBufferAttribute(posAttr, v).applyMatrix4(mv);
        vView.copy(vP).negate().normalize();
        const glow: number = Math.fround(0.5 * Math.abs(vN.dot(vView)));
        assert.ok(Number.isFinite(glow) && glow >= 0 && glow <= 0.500001);
      }
      lazyFlames.dispose();
    }
    const degeneratePositions: number[] = new Array<number>((2 + 3) * 3);
    const degenerateNormals: number[] = new Array<number>((2 + 3) * 3);
    AutoMovieGeometryMeshBuildingOperations.writeRevolvedSpineSurface(
      degeneratePositions,
      degenerateNormals,
      0,
      0,
      0,
      0,
      Float64Array.from([0, 0]),
      Float64Array.from([0, 0]),
      Float64Array.from([0, 0]),
      Float64Array.from([0, 0]),
      2,
      3,
    );
    assert.ok(Object.is(degenerateNormals[3], NaN));
    assert.ok(Object.is(degenerateNormals[degenerateNormals.length - 1], NaN));

    // 3. Binary32 storage preserves the midpoint counterexample (render-independent-study.md #8725):
    //    direct x / 49 narrows to the upper even binary32 while x * (1 / 49) narrows to the lower one.
    const twoPowNeg25: number = 1 / 33_554_432;
    const mid: number = 0.75 + 3 * twoPowNeg25;
    const x: number = 49 * mid;
    const directNx: number = x / 49;
    const recipNx: number = x * (1 / 49);
    const directNy: number = Math.sqrt(1 - directNx * directNx);
    const recipNy: number = Math.sqrt(1 - recipNx * recipNx);
    const directMesh: IAutoMovieMesh = {
      ...vertexColourMesh(),
      normals: [directNx, directNy, 0, directNx, directNy, 0, directNx, directNy, 0],
    };
    const recipMesh: IAutoMovieMesh = {
      ...vertexColourMesh(),
      normals: [recipNx, recipNy, 0, recipNx, recipNy, 0, recipNx, recipNy, 0],
    };
    const propMid: IAutoMovieRenderModelObject = mounted();
    const midFlames: IAutoMovieRenderFlamesObject = AutoMovieRenderFlame.prepare(
      props([{ ...candle, mesh: directMesh }], propMid),
    );
    const midAttr = flame(propMid).geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute;
    const mountedDirectX: number = midAttr.getX(0);
    midFlames.apply({ shotId: "test", flames: [{ ...candle, mesh: recipMesh }] });
    const mountedRecipX: number = midAttr.getX(0);
    assert.equal(mountedDirectX, 0.75 + 4 * twoPowNeg25);
    assert.equal(mountedRecipX, 0.75 + 2 * twoPowNeg25);
    assert.ok(mountedDirectX > mountedRecipX);
    midFlames.dispose();

    // 4. Through-shading (createGlowMaterial) shader contract and analytical error bounds:
    //    vertex error <= 2||A||e/a, fragment error <= 4||A||e/(ab), absolute glow error <= 2||A||e/(ab),
    //    while relative glow error grows unbounded near grazing incidence.
    const propGlow: IAutoMovieRenderModelObject = mounted();
    const glowFlames: IAutoMovieRenderFlamesObject = AutoMovieRenderFlame.prepare(
      props(
        [
          { ...candle, id: "gas", translucent: true },
          { ...candle, id: "bed", translucent: false },
        ],
        propGlow,
      ),
    );
    const gasMesh = propGlow.object.getObjectByName("flame:lamp/gas") as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshBasicMaterial
    >;
    const bedMesh = propGlow.object.getObjectByName("flame:lamp/bed") as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshBasicMaterial
    >;
    const gasShader = compileMaterialShaderSource(
      gasMesh.material,
      THREE.ShaderLib.basic,
    );
    assert.ok(
      gasShader.vertexShader.includes(
        "vGlowNormal = normalize( normalMatrix * normal );",
      ),
    );
    assert.ok(
      gasShader.vertexShader.includes(
        "vGlowView = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : -mvPosition.xyz;",
      ),
    );
    assert.ok(
      gasShader.fragmentShader.includes(
        "outgoingLight *= 0.5 * abs( dot( normalize( vGlowNormal ), normalize( vGlowView ) ) );",
      ),
    );
    const bedShader = compileMaterialShaderSource(
      bedMesh.material,
      THREE.ShaderLib.basic,
    );
    assert.equal(bedShader.fragmentShader.includes("vGlowNormal"), false);

    // Numerical bound verification through a non-uniform normal matrix A = diag(2, 0.5, 1)
    // (||A||_2 = 2), two barycentrically interpolated vertices (weights 0.6, 0.4), and view vectors
    // from head-on to grazing incidence.
    const modelView: THREE.Matrix4 = new THREE.Matrix4().makeScale(0.5, 2, 1);
    const normalMatrix: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(
      modelView,
    );
    const opNormA: number = 2;
    const n0Direct: THREE.Vector3 = new THREE.Vector3(
      mountedDirectX,
      Math.fround(directNy),
      0,
    );
    const n0Recip: THREE.Vector3 = new THREE.Vector3(
      mountedRecipX,
      Math.fround(recipNy),
      0,
    );
    const n1: THREE.Vector3 = new THREE.Vector3(0.4, 0.8, Math.sqrt(1 - 0.8));
    const inputErrorE: number = n0Direct.distanceTo(n0Recip);
    assert.ok(inputErrorE > 0);
    const an0Direct: THREE.Vector3 = n0Direct.clone().applyMatrix3(normalMatrix);
    const an0Recip: THREE.Vector3 = n0Recip.clone().applyMatrix3(normalMatrix);
    const an1: THREE.Vector3 = n1.clone().applyMatrix3(normalMatrix);
    const minTransformedA: number = Math.min(
      an0Direct.length(),
      an0Recip.length(),
      an1.length(),
    );
    const v0Direct: THREE.Vector3 = an0Direct.clone().normalize();
    const v0Recip: THREE.Vector3 = an0Recip.clone().normalize();
    const v1: THREE.Vector3 = an1.clone().normalize();
    const vertexErr: number = v0Direct.distanceTo(v0Recip);
    assert.ok(vertexErr <= (2 * opNormA * inputErrorE) / minTransformedA);

    const interpDirect: THREE.Vector3 = v0Direct
      .clone()
      .multiplyScalar(0.6)
      .addScaledVector(v1, 0.4);
    const interpRecip: THREE.Vector3 = v0Recip
      .clone()
      .multiplyScalar(0.6)
      .addScaledVector(v1, 0.4);
    const minInterpB: number = Math.min(
      interpDirect.length(),
      interpRecip.length(),
    );
    const fragDirect: THREE.Vector3 = interpDirect.clone().normalize();
    const fragRecip: THREE.Vector3 = interpRecip.clone().normalize();
    const fragErr: number = fragDirect.distanceTo(fragRecip);
    assert.ok(
      fragErr <= (4 * opNormA * inputErrorE) / (minTransformedA * minInterpB),
    );
    const maxAbsGlowErr: number =
      (2 * opNormA * inputErrorE) / (minTransformedA * minInterpB);
    // Construct a grazing view nearly orthogonal to fragDirect to verify absolute bound holds
    // even as relative glow error grows large near grazing incidence.
    const tangent: THREE.Vector3 = new THREE.Vector3(
      -fragDirect.y,
      fragDirect.x,
      0,
    ).normalize();
    const grazingView: THREE.Vector3 = tangent
      .clone()
      .addScaledVector(fragDirect, 1e-6)
      .normalize();
    for (const viewDir of [fragDirect.clone(), grazingView]) {
      const glowDirect: number = 0.5 * Math.abs(fragDirect.dot(viewDir));
      const glowRecip: number = 0.5 * Math.abs(fragRecip.dot(viewDir));
      assert.ok(Math.abs(glowDirect - glowRecip) <= maxAbsGlowErr);
    }
    const grazingDirect: number = 0.5 * Math.abs(fragDirect.dot(grazingView));
    const grazingRecip: number = 0.5 * Math.abs(fragRecip.dot(grazingView));
    assert.ok(
      Math.abs(grazingDirect - grazingRecip) / grazingDirect > 1e-3,
      "relative glow error grows near grazing incidence",
    );

    // 5. Indirect normal prepass omits translucent gas flames while including opaque glowing beds;
    //    guide NORMAL_PASS overrides mounted flame meshes to read their binary32 normals directly.
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(propGlow.object);
    const stage = createFilmIndirectStage();
    let target: THREE.WebGLRenderTarget | null = null;
    let autoClear: boolean = true;
    let gasVisibleInPrepass: boolean | undefined;
    let bedMaterialInPrepass: THREE.Material | THREE.Material[] | undefined;
    const fakeRenderer: IAutoMovieRenderFilmIndirectRenderer = {
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      shadowMap: { autoUpdate: true },
      get autoClear(): boolean {
        return autoClear;
      },
      set autoClear(value: boolean) {
        autoClear = value;
      },
      getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
      setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
        target = next;
      },
      render: (root: THREE.Object3D): void => {
        if (root !== scene) return;
        gasVisibleInPrepass = (gasMesh.material as THREE.Material).visible;
        bedMaterialInPrepass = bedMesh.material;
      },
    };
    const originalGasMat: THREE.MeshBasicMaterial = gasMesh.material;
    const originalBedMat: THREE.MeshBasicMaterial = bedMesh.material;
    try {
      occludeFilmIndirectStage(
        stage,
        fakeRenderer,
        scene,
        new THREE.PerspectiveCamera(),
        { radius: 0.4 },
        { width: 16, height: 16, sample: 0 },
      );
      assert.equal(gasVisibleInPrepass, false);
      assert.strictEqual(bedMaterialInPrepass, stage.normal);
      assert.strictEqual(gasMesh.material, originalGasMat);
      assert.strictEqual(bedMesh.material, originalBedMat);

      const guideHandle = applyRenderPass(scene, NORMAL_PASS, {});
      try {
        assert.ok(
          (gasMesh.material as THREE.Material) instanceof
            THREE.MeshNormalMaterial ||
            scene.overrideMaterial instanceof THREE.MeshNormalMaterial,
        );
      } finally {
        guideHandle.restore();
      }
      assert.strictEqual(gasMesh.material, originalGasMat);
      assert.strictEqual(bedMesh.material, originalBedMat);
    } finally {
      disposeFilmIndirectStage(stage);
      glowFlames.dispose();
    }
  });
});
