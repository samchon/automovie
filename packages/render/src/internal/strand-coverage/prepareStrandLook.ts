import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import type { IStrandCells } from "./IStrandCells";
import type { IStrandLook } from "./IStrandLook";
import type { IStrands } from "./IStrands";
import { createStrandPatch } from "./createStrandPatch";

/**
 * The two materials that draw strands with one source material now.
 *
 * The copies follow every edit of the source. They are made again only when the
 * source has gained or lost a shader patch, and released with the source.
 */
export function prepareStrandLook(
  strands: IStrands,
  source: THREE.Material,
): IStrandLook {
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(source);
  let look: IStrandLook | undefined = strands.looks.get(source);
  if (look !== undefined && look.patches !== patches) {
    look.dispose();
    look = undefined;
  }
  look ??= createStrandLook(strands, source, patches);
  look.cells.automovieStrandWidth.value = strands.width;
  copyMaterial(source, look.solid);
  copyMaterial(source, look.thin);
  Object.assign(look.thin, {
    transparent: true,
    depthWrite: false,
    // The strands have no order to keep, so both faces go in one draw.
    forceSinglePass: true,
  });
  if (look.version !== source.version) {
    look.version = source.version;
    look.solid.needsUpdate = true;
    look.thin.needsUpdate = true;
  }
  return look;
}

/** Copy a material for one draw. Both read one `userData`, which a copy would write out and read again. */
function copyMaterial(source: THREE.Material, copy: THREE.Material): void {
  const { userData }: THREE.Material = source;
  source.userData = {};
  try {
    copy.copy(source);
  } finally {
    source.userData = userData;
  }
  copy.userData = userData;
}

function createStrandLook(
  strands: IStrands,
  source: THREE.Material,
  patches: readonly IAutoMovieRenderMaterialShaderPatch[],
): IStrandLook {
  const cells: IStrandCells = {
    automovieStrandWidth: { value: strands.width },
    automovieStrandViewport: { value: 1 },
  };
  const viewport: THREE.Vector4 = new THREE.Vector4();
  function make(part: "solid" | "thin"): THREE.Material {
    const made: THREE.Material = source.clone();
    for (const patch of patches) addRenderShaderPatch(made, patch);
    addRenderShaderPatch(made, createStrandPatch(part, cells));
    made.onBeforeRender = (...draw: BeforeRender): void => {
      source.onBeforeRender(...draw);
      cells.automovieStrandViewport.value =
        draw[0].getCurrentViewport(viewport).w;
    };
    return made;
  }
  const solid: THREE.Material = make("solid");
  const thin: THREE.Material = make("thin");
  function dispose(): void {
    source.removeEventListener("dispose", dispose);
    strands.looks.delete(source);
    solid.dispose();
    thin.dispose();
  }
  source.addEventListener("dispose", dispose);
  const look: IStrandLook = {
    solid,
    thin,
    cells,
    patches,
    version: source.version,
    dispose,
  };
  strands.looks.set(source, look);
  return look;
}

type BeforeRender = Parameters<THREE.Material["onBeforeRender"]>;
