import { AutoMovieCoreFlame } from "@automovie/core";
import { AutoMovieFilmRenderNode } from "@automovie/film";
import type {
  IAutoMovieAffordance,
  IAutoMovieFlameCue,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import type { IFlameEmission } from "./IFlameEmission";
import { boundFlameEmission } from "./boundFlameEmission";
import { createFlameMaterial } from "./createFlameMaterial";
import { flameMeshGeometry } from "./flameMeshGeometry";
import { prepareFlameSampler } from "./prepareFlameSampler";

/**
 * Build a shot's flames once and mount each on its prop.
 *
 * Every cue becomes one mesh named `flame:<node>/<cue id>`, parented to the
 * node's model object at the emitter affordance's frame, so it follows the
 * prop's placement, object motion and carriage. It draws with
 * `createFlameMaterial`, casts no shadow so it never occludes its own
 * light, and takes render order −1, below the prop's parts, so a lantern's
 * blended globe always draws over the flame inside it.
 *
 * Its luminance comes from its light. For a cue bound to a practical light, the
 * light clip whose id is the binding id names the staged light by its intensity
 * track's pointer; the flame's colour is that light's colour and its luminance
 * `I_on / Ā`, the light's on-state intensity over the mean silhouette area of
 * `compileFlameFlicker`, so the light's mean intensity is the flame's
 * mean luminance times its mean area. An unbound cue takes its `emission`. An
 * ember's luminance also follows its glow factor.
 *
 * `apply` re-evaluates each flame's shape with `sampleFlame` at the
 * exact time, rewriting the mesh's positions and normals in place, and shows a
 * flame only inside its `on` interval. A node without a mounted object, a
 * missing emitter or an unresolvable bound light throws, after releasing what
 * was made.
 */
export function prepareFlameRendering(
  props: IAutoMovieRenderPrepareFlamesProps,
): IAutoMovieRenderFlamesObject {
  const cues: readonly IAutoMovieFlameCue[] = props.shot.flames ?? [];
  const models: Map<string, IAutoMovieModel> = new Map(
    props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
      model.id,
      model,
    ]),
  );
  const modelOfNode: Map<string, string> = new Map(
    props.scene.nodes.map(
      (node: { id: string; model: string }): [string, string] => [
        node.id,
        node.model,
      ],
    ),
  );
  const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] =
    [];
  const emissions: IFlameEmission[] = [];
  const samplers: ReturnType<typeof prepareFlameSampler>[] = [];
  function release(): void {
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }

  try {
    for (const cue of cues) {
      const name: string = AutoMovieFilmRenderNode.autoMovieFlameNodeName(
        cue.node,
        cue.id,
      );
      const model: IAutoMovieModel | undefined = models.get(
        modelOfNode.get(cue.node) ?? "",
      );
      const object: IAutoMovieRenderModelObject | undefined = props.resolveNode(
        cue.node,
      );
      const emitter: IAutoMovieAffordance | undefined =
        model?.affordances?.find(
          (entry: IAutoMovieAffordance): boolean => entry.id === cue.emitter,
        );
      if (object === undefined || emitter === undefined)
        throw new Error(`Flame "${name}" has no mounted prop or emitter`);

      const emission: IFlameEmission =
        cue.light === undefined
          ? cue.emission!
          : boundFlameEmission(cue, props);
      const sample: ReturnType<typeof prepareFlameSampler> =
        prepareFlameSampler(cue);
      const geometry: THREE.BufferGeometry = flameMeshGeometry(
        sample(cue, 0).mesh,
      );
      const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> =
        new THREE.Mesh(
          geometry,
          createFlameMaterial(emission.color, emission.luminance),
        );
      meshes.push(mesh);
      emissions.push(emission);
      samplers.push(sample);
      mesh.name = name;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = -1;
      const { translation, rotation }: typeof emitter.frame = emitter.frame;
      mesh.position.set(translation.x, translation.y, translation.z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      object.object.add(mesh);
    }
  } catch (error) {
    release();
    throw error;
  }

  let disposed: boolean = false;
  return {
    apply: (seconds: number): void => {
      cues.forEach((cue: IAutoMovieFlameCue, index: number): void => {
        const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> =
          meshes[index]!;
        mesh.visible =
          cue.on === undefined ||
          (cue.on.start <= seconds && seconds < cue.on.end);
        if (!mesh.visible) return;
        const sample: AutoMovieCoreFlame.ISampleAutoMovieFlameResult =
          samplers[index]!(cue, seconds);
        const position: THREE.BufferAttribute = readBufferAttribute(
          mesh.geometry,
          "position",
        );
        position.copyArray(sample.mesh.positions);
        position.needsUpdate = true;
        const normal: THREE.BufferAttribute = readBufferAttribute(
          mesh.geometry,
          "normal",
        );
        normal.copyArray(sample.mesh.normals ?? []);
        normal.needsUpdate = true;
        mesh.geometry.computeBoundingSphere();

        // An ember's glow factor is its area over the bare disc's.
        if (cue.size.kind === "ember") {
          const { color, luminance }: (typeof emissions)[number] =
            emissions[index]!;
          const scale: number =
            (luminance * sample.area) /
            (Math.PI * cue.size.radius * cue.size.radius);
          mesh.material.color.setRGB(
            color.r * scale,
            color.g * scale,
            color.b * scale,
          );
        }
      });
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      release();
    },
  };
}
