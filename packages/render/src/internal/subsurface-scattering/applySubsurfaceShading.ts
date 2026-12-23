import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { editShader } from "../shader-program/editShader";
import type { IApplySubsurfaceShadingImplementationRadius } from "./IApplySubsurfaceShadingImplementationRadius";
import { SUBSURFACE_UNIFORMS } from "./SUBSURFACE_UNIFORMS";

/**
 * Let the diffuse light of a physical material spread under its surface.
 *
 * The material alone draws as before. A beauty draw first writes its diffuse
 * light without its colour, spreads that by the radii across the surface seen,
 * and draws the material with the spread light under its own colour. The radii
 * are nonnegative metres, checked by model validation.
 *
 * @throws {Error} While compiling, when three's program lost the replaced line.
 */
export function applySubsurfaceShading(
  material: THREE.MeshPhysicalMaterial,
  radius: IApplySubsurfaceShadingImplementationRadius,
): void {
  const own: THREE.IUniform<THREE.Vector3> = {
    value: new THREE.Vector3(radius.r, radius.g, radius.b),
  };
  material.userData.subsurfaceRadius = { ...radius };
  addReadableVertexPatch(material, {
    key: "automovie-subsurface",
    uniforms: { ...SUBSURFACE_UNIFORMS, subsurfaceRadius: own },
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, SUBSURFACE_UNIFORMS, {
        subsurfaceRadius: own,
      });
      shader.fragmentShader = editShader(shader.fragmentShader, [
        {
          place: "main",
          before: [
            "uniform vec3 subsurfaceRadius;",
            "uniform int subsurfaceMode;",
            "uniform highp sampler2D subsurfaceLight;",
            "layout( location = 1 ) out highp vec4 subsurfaceSpread;",
          ].join("\n"),
        },
        {
          place: "lights_physical_fragment",
          before: [
            "vec3 subsurfaceColor = diffuseColor.rgb;",
            "if ( subsurfaceMode == 1 ) diffuseColor.rgb = vec3( 1.0 );",
          ].join("\n"),
        },
        {
          place: "diffuseSum",
          after: [
            // Spread light of another surface behind an edge stays out.
            "float subsurfaceReach = 3.0 * max( subsurfaceRadius.r, max( subsurfaceRadius.g, subsurfaceRadius.b ) ) + 2.0 * fwidth( vViewPosition.z );",
            "if ( subsurfaceMode == 2 ) {",
            "\tvec4 subsurfaceTexel = texelFetch( subsurfaceLight, ivec2( gl_FragCoord.xy ), 0 );",
            "\tif ( subsurfaceTexel.a > 0.0 && abs( subsurfaceTexel.a - vViewPosition.z ) <= subsurfaceReach )",
            "\t\ttotalDiffuse = subsurfaceTexel.rgb * subsurfaceColor;",
            "}",
          ].join("\n"),
        },
        {
          place: "dithering_fragment",
          after: [
            "if ( subsurfaceMode == 1 ) gl_FragColor = vec4( totalDiffuse, 1.0 );",
            "subsurfaceSpread = vec4( subsurfaceRadius, 1.0 );",
          ].join("\n"),
        },
      ]);
    },
  });
}
