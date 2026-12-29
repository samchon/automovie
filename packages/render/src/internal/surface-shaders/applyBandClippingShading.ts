import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { editShader } from "../shader-program/editShader";

/**
 * Clip base-color map coverage strictly outside the surface-metre secondary
 * band `[minMeters, maxMeters]` (#8822).
 *
 * Clamping texture coordinates alone smears edge texels outside a printed band
 * (such as a ceramic mug label band). Passing the raw secondary coordinate from
 * the vertex shader and gating `mapSample` by `step(min, v) * step(v, max)`
 * leaves fragments outside the band at the underlying material base color with
 * zero edge-texel smearing while preserving program cache sharing across
 * distinct band intervals.
 */
export function applyBandClippingShading(
  material: THREE.MeshStandardMaterial,
  band: readonly [number, number],
): void {
  const [minMeters, maxMeters]: readonly [number, number] = band;
  if (
    !(minMeters <= maxMeters) ||
    Math.abs(minMeters) === Infinity ||
    Math.abs(maxMeters) === Infinity
  ) {
    setDrawFault(material, {
      code: "band-invalid",
      message: `The clipped band [${minMeters}, ${maxMeters}] is not a finite ordered interval, so texture coverage is left unclipped.`,
      category: "warning",
    });
    return;
  }
  const range: THREE.Vector2 = new THREE.Vector2(minMeters, maxMeters);
  const uniforms: Record<string, THREE.IUniform> = {
    uAutomovieBand: { value: range },
  };
  material.userData.automovieBand = [minMeters, maxMeters] as const;
  addReadableVertexPatch(material, {
    key: "automovie-band-clip",
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = editShader(shader.vertexShader, [
        { place: "common", after: "varying float vAutomovieBandV;" },
        {
          place: "uv_vertex",
          after: [
            "#ifdef USE_UV",
            "\tvAutomovieBandV = uv.y;",
            "#else",
            "\tvAutomovieBandV = 0.0;",
            "#endif",
          ].join("\n"),
        },
      ]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        {
          place: "common",
          after: [
            "uniform vec2 uAutomovieBand;",
            "varying float vAutomovieBandV;",
          ].join("\n"),
        },
        {
          place: "mapSample",
          replace:
            "diffuseColor *= mix( vec4( 1.0 ), sampledDiffuseColor, step( uAutomovieBand.x, vAutomovieBandV ) * step( vAutomovieBandV, uAutomovieBand.y ) );",
        },
      ]);
    },
  });
}
