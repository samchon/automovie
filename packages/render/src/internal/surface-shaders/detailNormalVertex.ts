import { editShader } from "../shader-program/editShader";

/** Pass the detail map's own transformed first UV set to the fragment stage. */
export function detailNormalVertex(vertexShader: string): string {
  return editShader(vertexShader, [
    {
      place: "common",
      after: "uniform mat3 detailNormalTransform;\nvarying vec2 vDetailNormalUv;",
    },
    {
      place: "uv_vertex",
      after: "vDetailNormalUv = ( detailNormalTransform * vec3( uv, 1.0 ) ).xy;",
    },
  ]);
}
