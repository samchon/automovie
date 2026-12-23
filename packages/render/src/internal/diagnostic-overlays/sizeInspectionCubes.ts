import * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { EDGES } from "./EDGES";
import { INSPECTION_CUBE_STROKES } from "./INSPECTION_CUBE_STROKES";
import { VIEW_SPACE_ENDS } from "./VIEW_SPACE_ENDS";
import { inspectionPixelShader } from "./inspectionPixelShader";

/**
 * Open the outlines of `count` witness cubes, whose segment ends all lie on
 * their centres, to a size in pixels at the centre's depth, square to the
 * world's axes.
 */
export function sizeInspectionCubes(
  strokes: LineSegments2,
  count: number,
  stroke: number,
): void {
  const starts: Float32Array = new Float32Array(count * EDGES.length * 3);
  const ends: Float32Array = new Float32Array(starts.length);
  for (let segment: number = 0; segment < count * EDGES.length; ++segment) {
    const edge: (typeof EDGES)[number] = EDGES[segment % EDGES.length]!;
    starts.set(edge.slice(0, 3), segment * 3);
    ends.set(edge.slice(3), segment * 3);
  }
  strokes.geometry.setAttribute(
    "instanceCornerStart",
    new THREE.InstancedBufferAttribute(starts, 3),
  );
  strokes.geometry.setAttribute(
    "instanceCornerEnd",
    new THREE.InstancedBufferAttribute(ends, 3),
  );
  const half: string = (INSPECTION_CUBE_STROKES * stroke).toFixed(6);
  addRenderShaderPatch(strokes.material, {
    key: "automovie-inspection-cube-size",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.vertexShader = shader.vertexShader
        .replace(
          "attribute vec3 instanceEnd;",
          [
            "attribute vec3 instanceEnd;",
            "attribute vec3 instanceCornerStart;",
            "attribute vec3 instanceCornerEnd;",
          ].join("\n"),
        )
        .replace(
          VIEW_SPACE_ENDS,
          [
            VIEW_SPACE_ENDS,
            `float automovieHalfSide = ${half} * ${inspectionPixelShader("start", "resolution.y")};`,
            "start.xyz += mat3( viewMatrix ) * instanceCornerStart * automovieHalfSide;",
            "end.xyz += mat3( viewMatrix ) * instanceCornerEnd * automovieHalfSide;",
          ].join("\n"),
        );
    },
  });
}
