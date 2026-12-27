import type {
  IAutoMovieCompiledEffect,
  IAutoMovieModel,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { ITiming } from "./ITiming.ts";
import { digest } from "./digest.ts";
import { measure } from "./measure.ts";
import { measureFrames } from "./measureFrames.ts";

/**
 * CPU controls beside the placement request. One moved joint, one raised
 * corner and one fading material use the same surface and the same clock.
 * The particles sample their own fixed-step motion on that clock.
 */
export function formationDeformation(
  source: { readonly render: typeof Render; readonly three: typeof THREE },
  camera: THREE.Camera,
  times: readonly number[],
  fps: number,
  count: number,
) {
  const model = hingedSheet();
  const effect = driftingDust(count, times.at(-1)!);
  const prepared = measure(() => source.render.AutoMovieRenderPreparedModel.prepare(model));
  const template = prepared.value;
  const build = measure(() => {
    try {
      return template.instantiate();
    } catch (error) {
      template.dispose();
      throw error;
    }
  });
  const copy = build.value;
  function play() {
    const skins: THREE.SkinnedMesh[] = [];
    copy.model.object.traverse((node) => {
      if (isSkin(node)) skins.push(node);
    });
    // Only the second triangle contains the lifted corner. The renderer
    // splits it off, retaining the shared edge in both local vertex tables.
    assert.equal(skins.length, 2);
    const fixed = skins[0]!;
    const mesh = skins[1]!;
    assert.equal(mesh.parent, fixed);
    assert.equal(mesh.skeleton, fixed.skeleton);
    assert.equal(mesh.morphTargetDictionary?.lift, 0);
    const paint = copy.model.materials?.get("paint")?.drawn[0];
    assert.ok(paint);
    assert.equal(fixed.material, paint);
    assert.equal(mesh.material, paint);
    assert.deepEqual(Array.from(fixed.geometry.getAttribute("position").array),
      [-1, 1, 0, 1, 1, 0, -1, 2, 0]);
    assert.deepEqual(Array.from(mesh.geometry.getAttribute("position").array),
      [1, 1, 0, -1, 2, 0, 1, 2, 0]);
    const corner = new source.three.Vector3();
    const edit = (coordinate: IAutoMovieRigCoordinate, scale: number) =>
      (value: number): void => {
        const faults = copy.applyPose({ root: null, values: [{ coordinate, value: value * scale }] });
        if (faults.length) throw new Error(JSON.stringify(faults));
        copy.model.object.updateMatrixWorld(true);
        mesh.skeleton.update();
        fixed.computeBoundingSphere();
        mesh.computeBoundingSphere();
        mesh.getVertexPosition(2, corner);
      };
    const rotate = edit({ of: "hinge", axis: "pitch" }, 90);
    const raise = edit({ of: "lift" }, 1);
    const fade = edit({ of: "fade" }, 1);
    const pose = () => {
      assert.ok(mesh.boundingSphere!.containsPoint(corner));
      const edge = [0, 1].map((index) => {
        const point = mesh.getVertexPosition(index, new source.three.Vector3());
        assert.deepEqual(fixed.getVertexPosition(index + 1, new source.three.Vector3()), point);
        assert.ok(fixed.boundingSphere!.containsPoint(point));
        assert.ok(mesh.boundingSphere!.containsPoint(point));
        return point.toArray();
      });
      return {
        position: corner.toArray(), edge, opacity: paint.opacity,
        palette: digest(mesh.skeleton.boneMatrices),
        weights: mesh.morphTargetInfluences?.slice(),
      };
    };
    rotate(0);
    const rest = pose();
    assert.deepEqual(rest.position, [1, 2, 0]);
    assert.deepEqual(rest.edge, [[1, 1, 0], [-1, 2, 0]]);
    const changes = [rotate, raise, fade].map((change) => {
      change(1);
      const changed = pose();
      assert.notDeepEqual(changed, rest);
      change(0);
      assert.deepEqual(pose(), rest);
      return changed;
    });
    // Independent endpoint positions for a one-metre arm and a quarter-metre lift.
    assert.ok(new source.three.Vector3(1, 1, 1).distanceTo(
      new source.three.Vector3().fromArray(changes[0]!.position),
    ) < 1e-6);
    assert.notEqual(changes[0]!.palette, rest.palette);
    assert.equal(changes[1]!.palette, rest.palette);
    assert.deepEqual(changes[1]!.position, [1, 2, 0.25]);
    assert.deepEqual(changes[1]!.edge, rest.edge);
    assert.deepEqual(changes[1]!.weights, [1]);
    assert.deepEqual(changes[2]!, { ...rest, opacity: 0.5 });
    const samples = times.map((time) => time / times.at(-1)!);
    const sample = (place: (value: number) => void) => {
      const measured = measureFrames(place, samples, 12, 1000 / fps);
      rotate(0);
      assert.deepEqual(pose(), rest);
      return measured;
    };
    const unchangedPose = sample(() => rotate(0));
    const joint = sample(rotate);
    const morph = sample(raise);
    const material = sample(fade);
    const burst = measure(() => source.render.AutoMovieRenderEffect.buildInstancedEffect(effect));
    const particles = burst.value;
    try {
      const place = (time: number): void => particles.update(camera, time);
      const read = (time: number): string => {
        place(time);
        assert.equal(particles.object.count, count);
        return digest([
          particles.stats, digest(particles.object.instanceMatrix.array),
          digest(particles.object.geometry.getAttribute("automovieOpacity").array),
        ]);
      };
      const first = read(0.25);
      const second = read(1.25);
      assert.notEqual(first, second);
      assert.equal(read(0.25), first);
      return {
        deformationInputHash: digest([model, effect, times]),
        deformationOutputHash: digest([rest, changes, first, second]),
        posePreparation: prepared.timing, poseBuild: build.timing,
        unchangedPose, joint, morph, material, particleBuild: burst.timing,
        particles: measureFrames(place, times, 12, 1000 / fps),
      };
    } finally {
      particles.dispose();
    }
  }
  let result: ReturnType<typeof play>;
  let poseRelease: ITiming;
  try {
    result = play();
  } finally {
    poseRelease = measure(() => {
      try {
        copy.dispose();
      } finally {
        template.dispose();
      }
    }).timing;
  }
  assert.equal(template.liveInstanceCount, 0);
  return { ...result, poseRelease };
}

function isSkin(node: THREE.Object3D): node is THREE.SkinnedMesh {
  return "isSkinnedMesh" in node && node.isSkinnedMesh === true;
}

function hingedSheet(): IAutoMovieModel {
  const origin = { x: 0, y: 0, z: 0 };
  const rotation = { ...origin, w: 1 };
  return {
    id: "sheet", name: "Sheet", origin: "generated", asset: null, body: null,
    rig: {
      root: { position: origin, rotation },
      rig: {
        type: "rig", id: "hinged",
        links: ["fixed", "leaf"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{
          id: "hinge", parent: "fixed", child: "leaf",
          frame: { position: { ...origin, y: 1 }, rotation },
          motion: {
            type: "axes",
            axes: [{ id: "pitch", motion: "turn", direction: { ...origin, x: 1 }, range: null, rest: 0 }],
          },
        }],
        channels: [
          { id: "lift", unit: "share", range: null, rest: 0 },
          { id: "fade", unit: "share", range: null, rest: 0 },
        ],
      },
    },
    outputs: [{
      channel: "fade", factor: -0.5,
      to: { type: "material", material: "paint", property: "opacity" },
    }],
    materials: [{
      id: "paint", name: "Paint", baseColor: { r: 0.4, g: 0.3, b: 0.2, a: 1, hex: null },
      metallic: 0, roughness: 0.5, emissive: null, opacity: 1, baseColorTexture: null,
    }],
    parts: [{
      id: "sheet-mesh", name: "Sheet", material: "paint", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: {
        positions: [-1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null, indices: [0, 1, 2, 2, 1, 3],
        skin: {
          joints: ["fixed", "leaf"],
          boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
          weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        },
        targets: [{ name: "lift", positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25], normals: null }],
      } },
    }],
  };
}

function driftingDust(count: number, duration: number): IAutoMovieCompiledEffect {
  const recipe = {
    id: "dust", kind: "particles", seed: 3, blend: "alpha",
    budget: { maxParticles: count }, emission: { burst: count, rate: 0, duration },
    motion: { wind: { x: 0.5, y: 0, z: 0 }, rise: 0.1, turbulence: 0 },
    particle: {
      lifetime: { min: duration, max: duration }, size: { min: 0.1, max: 0.1 },
      opacity: { min: 1, max: 1 }, color: "#bbbbbb",
    },
  } as const;
  return {
    version: 1, id: "dust", zone: "stage", kind: "particles", digest: digest(recipe), seed: 4,
    start: 0, end: duration, fixedStepDuration: 0.125, intensity: { from: 1, to: 1 },
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
    recipe,
  };
}
