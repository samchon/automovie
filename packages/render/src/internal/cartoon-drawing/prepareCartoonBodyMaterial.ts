import * as THREE from "three";

import type { IBaseColorSource } from "../material-textures/IBaseColorSource";
import { applyGuideCoverage } from "../material-textures/applyGuideCoverage";
import { editShader } from "../shader-program/editShader";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";
import { identifyVertexDeformations } from "../vertex-deformation/identifyVertexDeformations";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { CARTOON_BODY_MATERIALS } from "./CARTOON_BODY_MATERIALS";
import { CARTOON_PAINT_GLSL } from "./CARTOON_PAINT_GLSL";
import { cartoonTuftGlsl } from "./cartoonTuftGlsl";
import { readCartoonCut } from "./readCartoonCut";

/**
 * The material that writes a mesh's view depth, its body number and the slope of
 * the depth on its facet, a pixel right and a pixel up.
 *
 * It places every vertex where beauty does and cuts what beauty cuts, a mass by
 * its tufts. The number is read from `numbers` as each mesh is drawn, so meshes
 * that share a source share a program. It is released with the source.
 *
 * @param line The width of the line in this view, as `readCartoonLine` gives it.
 */
export function prepareCartoonBodyMaterial(
  mesh: THREE.Mesh,
  source: IBaseColorSource,
  mass: boolean,
  numbers: ReadonlyMap<THREE.Object3D, number>,
  line: THREE.Vector4,
  ink: boolean,
): THREE.ShaderMaterial {
  let entry:
    | {
        readonly materials: Map<string, THREE.ShaderMaterial>;
        readonly deformationIds: Map<IVertexDeformation, number>;
      }
    | undefined = CARTOON_BODY_MATERIALS.get(source);
  if (entry === undefined) {
    entry = { materials: new Map(), deformationIds: new Map() };
    CARTOON_BODY_MATERIALS.set(source, entry);
  }
  const { materials, deformationIds } = entry;
  const deformations: readonly IVertexDeformation[] =
    readVertexDeformations(mesh);
  const cut: number = mass ? readCartoonCut(source) : source.alphaTest;
  const key: string = [
    identifyVertexDeformations(deformations, deformationIds),
    mass,
    cut > 0,
    source.version,
  ].join(" ");
  let material: THREE.ShaderMaterial | undefined = materials.get(key);
  if (material === undefined) {
    // An edited source leaves the materials of its earlier version behind.
    for (const [old, stale] of materials)
      if (!old.endsWith(` ${source.version}`)) {
        materials.delete(old);
        stale.dispose();
      }
    material = create(source, mass, cut);
    installVertexDeformations(material, deformations);
    // Both the cutout and the deformations fill their uniforms before a draw.
    material.userData.cartoonUniforms = material.onBeforeRender;
    materials.set(key, material);
    if (materials.size === 1) source.addEventListener("dispose", release);
  }
  const own: THREE.ShaderMaterial & IBaseColorSource = material;
  if (cut > 0) {
    own.map = source.map ?? null;
    own.alphaMap = source.alphaMap ?? null;
  }
  const fill: THREE.Material["onBeforeRender"] =
    own.userData.cartoonUniforms;
  own.onBeforeRender = (...draw): void => {
    fill.call(own, ...draw);
    const first: number = numbers.get(draw[4]) ?? 0;
    // Three passes the geometry group here, or null on a single material.
    const group = draw[5] as THREE.Group & { materialIndex?: number };
    own.uniforms.uBody!.value = ink
      ? first + Math.sign(first) * (group?.materialIndex ?? 0)
      : first;
    // Changes between two positive cutoffs do not advance Material.version.
    own.uniforms.automovieCartoonCut!.value = cut;
    if (own.uniforms.alphaTest !== undefined) {
      own.uniforms.alphaTest.value = source.alphaTest;
      own.uniforms.opacity!.value = source.opacity;
    }
    own.uniforms.automovieCartoonLine!.value = line;
    own.uniformsNeedUpdate = true;
  };
  return own;
}

function release({ target }: { target: THREE.Material }): void {
  target.removeEventListener("dispose", release);
  for (const material of CARTOON_BODY_MATERIALS.get(target)?.materials.values() ?? [])
    material.dispose();
  CARTOON_BODY_MATERIALS.delete(target);
}

function create(
  source: IBaseColorSource,
  mass: boolean,
  cut: number,
): THREE.ShaderMaterial {
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    clipping: true,
    uniforms: {
      uBody: { value: 0 },
      automovieCartoonLine: { value: new THREE.Vector4() },
      automovieCartoonDetail: { value: 0 },
      automovieCartoonCut: { value: cut },
    },
    vertexShader: createSurfaceVertexShader(
      "varying float vViewZ;",
      "",
      "vViewZ = -mvPosition.z;",
    ),
    fragmentShader: `
      uniform float uBody;
      varying float vViewZ;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        gl_FragColor = vec4( vViewZ, uBody, dFdx( vViewZ ), dFdy( vViewZ ) );
      }`,
  });
  applyGuideCoverage(source, material, cut > 0);
  if (mass) {
    // As in beauty, only the tuft sample decides which fragments survive.
    material.alphaTest = 0;
    material.vertexColors = false;
    // A mass that is not cut out has no picture to read.
    material.fragmentShader = editShader(material.fragmentShader, [
      {
        place: "main",
        before: `uniform float automovieCartoonCut;\n${CARTOON_PAINT_GLSL.replaceAll("vViewPosition.z", "vViewZ")}`,
      },
      { place: "map_fragment", replace: cartoonTuftGlsl("mass"), optional: true },
    ]);
  }
  return material;
}
