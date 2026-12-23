import type { IAutoMovieRenderMaterialOverlayShape } from "../../scene/inspection/IAutoMovieRenderMaterialOverlayShape";
import { editShader } from "../shader-program/editShader";

/**
 * The vertex shader passing each overlay image's transformed UV.
 */
export function materialOverlayVertex(
  vertexShader: string,
  shapes: readonly IAutoMovieRenderMaterialOverlayShape[],
): string {
  const declarations: string[] = [];
  const assignments: string[] = [];
  shapes.forEach(
    (shape: IAutoMovieRenderMaterialOverlayShape, i: number): void => {
      declarations.push(
        `uniform mat3 overlayColorTransform${i};`,
        `varying vec2 vOverlayColorUv${i};`,
      );
      assignments.push(
        `vOverlayColorUv${i} = ( overlayColorTransform${i} * vec3( uv, 1.0 ) ).xy;`,
      );
      if (shape.normal) {
        declarations.push(
          `uniform mat3 overlayNormalTransform${i};`,
          `varying vec2 vOverlayNormalUv${i};`,
        );
        assignments.push(
          `vOverlayNormalUv${i} = ( overlayNormalTransform${i} * vec3( uv, 1.0 ) ).xy;`,
        );
      }
    },
  );
  return editShader(vertexShader, [
    { place: "common", after: declarations.join("\n") },
    { place: "uv_vertex", after: assignments.join("\n") },
  ]);
}
