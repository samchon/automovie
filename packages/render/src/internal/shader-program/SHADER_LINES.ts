/**
 * The lines of three.js r187 that edits go to, each with the chunk that holds
 * it, or null for a line of the program itself. No other module knows a line of
 * its text.
 *
 * @reference three.js r187, src/renderers/shaders and examples/jsm/lines/LineMaterial.js; https://github.com/mrdoob/three.js
 */
export const SHADER_LINES = {
  normalSlopes: {
    chunk: "normal_fragment_maps",
    text: "mapN.xy *= normalScale;",
  },
  tangentNormal: {
    chunk: "normal_fragment_maps",
    text: "normal = normalize( tbn * mapN );",
  },
  mapSample: {
    chunk: "map_fragment",
    text: "diffuseColor *= sampledDiffuseColor;",
  },
  diffuseSum: {
    chunk: null,
    text: "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;",
  },
  absorption: {
    chunk: "transmission_pars_fragment",
    text: "vec3 attenuationCoefficient = -log( attenuationColor )",
  },
  transmissionSample: {
    chunk: "transmission_pars_fragment",
    text: "return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );",
  },
  transmittance: {
    chunk: "transmission_pars_fragment",
    text: "return transmittance;",
  },
  anisotropicVisibility: {
    chunk: "lights_physical_pars_fragment",
    text: "float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );",
  },
  lampHighlight: {
    chunk: "lights_physical_pars_fragment",
    text: "reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;",
  },
  lineEnd: { chunk: null, text: "attribute vec3 instanceEnd;" },
  lineEnds: {
    chunk: null,
    text: "vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );",
  },
  lineClip: { chunk: null, text: "gl_Position = clip;" },
} as const;
