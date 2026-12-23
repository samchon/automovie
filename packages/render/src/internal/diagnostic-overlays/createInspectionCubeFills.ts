import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { COLOR } from "./COLOR";
import type { IInspectionCubeFills } from "./IInspectionCubeFills";
import { INSPECTION_CUBE_STROKES } from "./INSPECTION_CUBE_STROKES";
import { inspectionPixelShader } from "./inspectionPixelShader";

/**
 * Draw a batch of translucent boxes at motion error points, each as large in
 * pixels as the outline `sizeInspectionCubes` draws around it.
 */
export function createInspectionCubeFills(
  count: number,
  stroke: number,
): IInspectionCubeFills {
  const height: THREE.IUniform<number> = { value: 1 };
  const mesh: THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> =
    new THREE.InstancedMesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshBasicMaterial({
        color: COLOR,
        transparent: true,
        opacity: 0.16,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
      count,
    );
  const half: string = (INSPECTION_CUBE_STROKES * stroke).toFixed(6);
  addRenderShaderPatch(mesh.material, {
    key: "automovie-inspection-cube-fill",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.uniforms.uInspectionHeight = height;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uInspectionHeight;",
        )
        .replace(
          "#include <project_vertex>",
          [
            "vec4 automovieCentre = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );",
            `transformed *= ${half} * ${inspectionPixelShader("automovieCentre", "uInspectionHeight")};`,
            "#include <project_vertex>",
          ].join("\n"),
        );
    },
  });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { mesh, height };
}
