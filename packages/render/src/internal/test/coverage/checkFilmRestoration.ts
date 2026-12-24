import * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IFilmIndirectStage } from "../../film-compositing/IFilmIndirectStage";
import { occludeFilmIndirectStage } from "../../film-compositing/occludeFilmIndirectStage";

/** Interrupt preparation and each draw, then compare retries with an uninterrupted pass. */
export function checkFilmRestoration(
  stage: IFilmIndirectStage,
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera,
  card: THREE.Mesh<THREE.PlaneGeometry, THREE.Material[]>,
  errors: string[],
  sample: () => number[],
  observe: () => void,
): void {
  const scene: THREE.Scene = new THREE.Scene();
  const overlay: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
  const mark: THREE.Mesh = new THREE.Mesh(card.geometry, overlay);
  mark.layers.enable(3);
  const layers: number = mark.layers.mask;
  const background: THREE.Color = new THREE.Color(0x334455);
  const plain: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const original: THREE.Material[] = card.material;
  const target: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const autoClear: boolean = renderer.autoClear;
  const interruption: Error = new Error("Interrupted film draw");
  scene.add(card, mark);
  scene.background = background;
  scene.overrideMaterial = overlay;
  try {
    renderer.autoClear = false;
    for (const masked of [false, true]) {
      const materials: THREE.Material[] = masked ? original : [plain, plain];
      card.material = materials;
      const members: THREE.Material[] = materials.slice();
      // Observe the first group's binding before the second one aborts the
      // same preparation. No mesh has been swapped or submitted at this point.
      const unreadable: THREE.Material = new Proxy(members[1]!, {
        get(source: THREE.Material, key: string | symbol): unknown {
          if (key === "alphaTest" && scene.background === null) {
            observe();
            throw interruption;
          }
          return Reflect.get(source, key);
        },
      });
      const path: string = masked ? "masked" : "plain";
      // The draws of an uninterrupted frame, counted on the first one.
      let passes: number | null = null;
      function draw(interrupt: number | null): void {
        const label: string = path + " " + (interrupt === null ? "complete" : "interruption " + interrupt);
        if (interrupt === 0) materials[1] = unreadable;
        let draws: number = 0;
        const host: IAutoMovieRenderFilmIndirectRenderer = {
          toneMapping: renderer.toneMapping,
          toneMappingExposure: renderer.toneMappingExposure,
          shadowMap: renderer.shadowMap,
          get autoClear(): boolean { return renderer.autoClear; },
          set autoClear(value: boolean) { renderer.autoClear = value; },
          getRenderTarget: (): THREE.WebGLRenderTarget | null => renderer.getRenderTarget(),
          setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => renderer.setRenderTarget(next),
          render(root: THREE.Object3D, view: THREE.Camera): void {
            if (root === scene) observe();
            renderer.render(root, view);
            ++draws;
            if (root === scene && (
              mark.layers.mask !== 0 || scene.background !== null ||
              scene.overrideMaterial !== (masked ? null : stage.normal) ||
              (card.material !== materials) !== masked ||
              renderer.getRenderTarget() !== stage.targets?.normal || !renderer.autoClear
            )) errors.push(label + " film prepass did not isolate the scene");
            if (draws === interrupt) throw interruption;
          },
        };
        let caught: boolean = false;
        try {
          occludeFilmIndirectStage(stage, host, scene, camera, { radius: 0.2 },
            { width: 64, height: 64, sample: 0 });
        } catch (error) {
          if (error !== interruption) throw error;
          caught = true;
        }
        if (interrupt === null) passes ??= draws;
        if (draws !== (interrupt ?? passes) || caught !== (interrupt !== null))
          errors.push(label + " film draw took an unexpected path");
        if (
          mark.layers.mask !== layers || scene.background !== background ||
          scene.overrideMaterial !== overlay || card.material !== materials ||
          card.material.length !== members.length ||
          members.some((member: THREE.Material, index: number): boolean =>
            card.material[index] !== (interrupt === 0 && index === 1 ? unreadable : member)) ||
          renderer.getRenderTarget() !== target || renderer.autoClear
        ) errors.push(label + " film draw leaked scene or renderer state");
        materials[1] = members[1]!;
      }
      draw(null);
      const baseline: number[] = sample();
      // Fail before submission, then after each draw of the frame.
      for (let step: number = 0; step <= passes!; ++step) {
        draw(step);
        draw(null);
        const actual: number[] = sample();
        if (actual.some((value: number, index: number): boolean => value !== baseline[index]))
          errors.push(path + " retry after step " + step + " changed normal, depth or visibility");
      }
    }
  } finally {
    renderer.setRenderTarget(target);
    renderer.autoClear = autoClear;
    card.material = original;
    scene.clear();
    plain.dispose();
    overlay.dispose();
  }
}
