import * as THREE from "three";

import { DISPLAY_AVERAGE } from "../raster-processing/DISPLAY_AVERAGE";
import { createScreenPlane } from "../raster-processing/createScreenPlane";
import type { IDisplayReduction } from "./IDisplayReduction";

/** Open the average's program and quad; the copy is made by the first use. */
export function createDisplayReduction(): IDisplayReduction {
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(
      createScreenPlane("position"),
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: { source: { value: null }, factor: { value: 1 } },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.NoBlending,
      }),
    );
  const frame: THREE.Scene = new THREE.Scene();
  quad.frustumCulled = false;
  frame.add(quad);
  return {
    source: null,
    quad,
    frame,
    camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  };
}

const VERTEX_SHADER: string = `precision highp float;
in vec3 position;
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// A canvas holds its colour multiplied by its alpha.
const FRAGMENT_SHADER: string = `precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform int factor;
out vec4 fragColor;
${DISPLAY_AVERAGE}
void main() {
  vec4 mean = averageDisplay(source, ivec2(gl_FragCoord.xy) * factor, 1, factor);
  fragColor = vec4(mean.rgb * mean.a, mean.a);
}`;
