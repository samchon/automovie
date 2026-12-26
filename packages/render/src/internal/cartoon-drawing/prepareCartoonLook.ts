import type {
  IAutoMovieColor,
  IAutoMovieRenderStyleBands,
  IAutoMovieRenderStyleCartoon,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";
import { MATERIAL_SHADER_PATCHES } from "../material-textures/MATERIAL_SHADER_PATCHES";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import { isMeshToonMaterial } from "../three-kinds/isMeshToonMaterial";
import { CARTOON_LOOKS } from "./CARTOON_LOOKS";
import { CARTOON_TONES } from "./CARTOON_TONES";
import type { ICartoonCells } from "./ICartoonCells";
import type { ICartoonLook } from "./ICartoonLook";
import { createCartoonPatch } from "./createCartoonPatch";

/**
 * The material that draws a mesh's source material as a cartoon now.
 *
 * The copy follows every edit of the source. It is made again only when the
 * source has gained or lost a shader patch, and is released with the source. A
 * surface that takes no light, a program of its own and clear glass draw as they
 * are.
 *
 * @param mesh The mesh drawn; only a mass takes its bounds from it.
 * @param source One of its materials.
 * @param form What the mesh stands for.
 * @param smoothed Whether its geometry carries averaged normals.
 * @param style The scene's style.
 * @param line The width of its line in this view, as `readCartoonLine` gives it.
 */
export function prepareCartoonLook(
  mesh: THREE.Mesh,
  source: THREE.Material,
  form: Exclude<IAutoMovieRenderCartoonForm["form"], "omit">,
  smoothed: boolean,
  style: IAutoMovieRenderStyleCartoon,
  line: THREE.Vector4,
): THREE.Material {
  if (!isLit(source)) return source;
  let looks: Map<string, ICartoonLook> | undefined = CARTOON_LOOKS.get(source);
  if (looks === undefined) {
    looks = new Map();
    CARTOON_LOOKS.set(source, looks);
  }
  const local: IAutoMovieRenderStyleBands | undefined =
    source.userData.automovieCartoonBands;
  const bands: IAutoMovieRenderStyleBands | undefined =
    local === undefined ? style.bands : { ...style.bands, ...local };
  const count: number =
    form === "surface" || form === "mass" ? bands?.stops?.length ?? 0 : 0;
  const specular: number | null | undefined =
    form === "surface" || form === "flat" ? bands?.specular : undefined;
  const rim: IAutoMovieRenderStyleBands.IRim | null | undefined =
    form === "surface" ? bands?.rim : undefined;
  // The program depends on which operations it runs, never on their values.
  const revision: string = [
    form,
    count === 0 ? style.steps : `stops:${count}`,
    smoothed,
    typeof specular,
    typeof rim === "object" && rim !== null ? "rim" : String(rim),
  ].join(" ");
  const key: string = form === "mass" ? `${revision} ${mesh.geometry.id}` : revision;
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    MATERIAL_SHADER_PATCHES.get(source) ?? NO_PATCHES;
  let look: ICartoonLook | undefined = looks.get(key);
  if (look !== undefined && look.patches !== patches) {
    look.dispose();
    look = undefined;
  }
  if (look === undefined) {
    look = createLook(looks, key, source, patches, count, specular, rim);
    if (form === "mass") measureMass(mesh.geometry, look.cells);
    addRenderShaderPatch(
      look.material,
      createCartoonPatch(
        form, style.steps, smoothed, look.cells, revision,
        specular === null, rim === null,
      ),
    );
  }
  const { cells }: ICartoonLook = look;
  const shadow: IAutoMovieColor = bands?.shadow ?? style.shadow;
  cells.automovieCartoonShadow.value.setRGB(shadow.r, shadow.g, shadow.b);
  if (cells.automovieCartoonStops !== undefined)
    for (const [i, vector] of cells.automovieCartoonStops.value.entries()) {
      const { at, tint } = bands!.stops![i]!;
      vector.set(tint.r, tint.g, tint.b, at);
    }
  cells.automovieCartoonSoftness?.value.set(
    bands?.softness ?? CARTOON_TONES.soft.edge,
    bands?.softness ?? CARTOON_TONES.soft.spot,
  );
  if (cells.automovieCartoonSpecular !== undefined)
    cells.automovieCartoonSpecular.value = specular!;
  if (rim !== undefined && rim !== null) {
    const { color, strength, exponent } = rim;
    cells.automovieCartoonRim!.value.set(
      color.r * strength, color.g * strength, color.b * strength, exponent,
    );
  }
  cells.automovieCartoonEdge.value = style.edge ?? CARTOON_TONES.edge;
  cells.automovieCartoonBright.value = style.bright ?? CARTOON_TONES.bright;
  cells.automovieCartoonDetail.value = style.detail ?? CARTOON_TONES.detail;
  cells.automovieCartoonLine.value.copy(line);
  cells.automovieCartoonCut.value = readCut(source);
  follow(look.material, source);
  Object.assign(look.material, PLAIN);
  if (form === "mass" || form === "ink")
    // The tufts are cut by their own rule, and hold one tone.
    Object.assign(look.material, {
      vertexColors: false,
      alphaTest: 0,
      alphaToCoverage: false,
    });
  if (look.version !== source.version) {
    look.version = source.version;
    look.material.needsUpdate = true;
  }
  return look.material;
}

/** One list for every plain source, so that its copy is not made again. */
const NO_PATCHES: readonly IAutoMovieRenderMaterialShaderPatch[] = [];

/** Fine relief and gloss pictures have no place in flat colour. */
const PLAIN: Readonly<Record<string, null>> = {
  normalMap: null,
  bumpMap: null,
  clearcoatNormalMap: null,
};

/**
 * The coverage at which a material cuts its picture. One that blends or covers
 * samples instead has no such share, and is cut at the half where it covers most.
 */
function readCut(material: THREE.Material): number {
  if (material.alphaTest > 0) return material.alphaTest;
  return material.transparent || material.alphaToCoverage || material.alphaHash
    ? 0.5
    : 0;
}

function isLit(material: THREE.Material): boolean {
  return (
    isMeshStandardMaterial(material)
      ? !isMeshPhysicalMaterial(material) || material.transmission === 0
      : isMeshLambertMaterial(material) ||
        isMeshPhongMaterial(material) ||
        isMeshToonMaterial(material)
  );
}

function createLook(
  looks: Map<string, ICartoonLook>,
  key: string,
  source: THREE.Material,
  patches: readonly IAutoMovieRenderMaterialShaderPatch[],
  count: number,
  specular: number | null | undefined,
  rim: IAutoMovieRenderStyleBands.IRim | null | undefined,
): ICartoonLook {
  const cells: ICartoonCells = {
    ...(count === 0 ? {} : {
      automovieCartoonStops: {
        value: Array.from({ length: count }, () => new THREE.Vector4()),
      },
    }),
    automovieCartoonSoftness: { value: new THREE.Vector2() },
    ...(typeof specular === "number" ? { automovieCartoonSpecular: { value: specular } } : {}),
    ...(rim === undefined || rim === null ? {} : {
      automovieCartoonRim: { value: new THREE.Vector4() },
    }),
    automovieCartoonShadow: { value: new THREE.Color() },
    automovieCartoonEdge: { value: 0 },
    automovieCartoonBright: { value: 1 },
    automovieCartoonDetail: { value: 0 },
    automovieCartoonLine: { value: new THREE.Vector4() },
    automovieCartoonCut: { value: 0 },
    automovieCartoonCentre: { value: new THREE.Vector3() },
    automovieCartoonHalf: { value: new THREE.Vector3(1, 1, 1) },
  };
  const material: THREE.Material = new (source.constructor as new () => THREE.Material)();
  follow(material, source);
  for (const patch of patches) addRenderShaderPatch(material, patch);
  material.onBeforeRender = (
    ...draw: Parameters<THREE.Material["onBeforeRender"]>
  ): void => source.onBeforeRender(...draw);
  function dispose(): void {
    source.removeEventListener("dispose", dispose);
    looks.delete(key);
    material.dispose();
  }
  source.addEventListener("dispose", dispose);
  const look: ICartoonLook = {
    material,
    cells,
    patches,
    version: source.version,
    dispose,
  };
  looks.set(key, look);
  return look;
}

/**
 * Copy a material with its compile switches, which `Material.copy` resets, such
 * as the number of joints that place a vertex. The copy shares the user data,
 * because `Material.copy` would write the data out as text, with any texture that
 * it holds, at every draw.
 */
function follow(copy: THREE.Material, source: THREE.Material): void {
  const { userData }: THREE.Material = source;
  source.userData = {};
  try {
    copy.copy(source);
  } finally {
    source.userData = userData;
  }
  copy.userData = userData;
  if (source.defines !== undefined) copy.defines = { ...source.defines };
}

/** Write the bounds a mass is shaded by. A flat one keeps a millimetre. */
function measureMass(
  geometry: THREE.BufferGeometry,
  cells: ICartoonCells,
): void {
  if (geometry.boundingBox === null) geometry.computeBoundingBox();
  geometry.boundingBox!.getCenter(cells.automovieCartoonCentre.value);
  geometry
    .boundingBox!.getSize(cells.automovieCartoonHalf.value)
    .multiplyScalar(0.5)
    .max(new THREE.Vector3(1e-3, 1e-3, 1e-3));
}
