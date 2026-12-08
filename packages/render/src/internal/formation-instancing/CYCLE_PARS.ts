/**
 * The cycle's vertex declarations: the baked table's uniforms, each member's
 * phase and part attributes, and the matrix read blending adjacent samples.
 *
 * A member's own radius comes out of the instance matrix it already carries,
 * which is stated relative to the unit's origin: the pivot a turning cue turns
 * the unit about. So the ground a turn covers is per member without a byte of
 * per-member storage. A material drawn outside an instanced batch has no
 * member to be, and stands at the pivot.
 */
export const CYCLE_PARS: string = `
uniform sampler2D automovieCycleTexture;
uniform float automovieCycleSamples;
uniform float automovieCycleRows;
uniform float automovieCycleAdvance;
uniform float automovieCycleTurn;
attribute float automoviePhase;
attribute float automoviePart;

mat4 automovieCycleSampleAt(const in float column, const in float part) {
  float u = (column + 0.5) / automovieCycleSamples;
  float row = part * 3.0;
  vec4 a = texture2D(automovieCycleTexture, vec2(u, (row + 0.5) / automovieCycleRows));
  vec4 b = texture2D(automovieCycleTexture, vec2(u, (row + 1.5) / automovieCycleRows));
  vec4 c = texture2D(automovieCycleTexture, vec2(u, (row + 2.5) / automovieCycleRows));
  return mat4(
    a.x, b.x, c.x, 0.0,
    a.y, b.y, c.y, 0.0,
    a.z, b.z, c.z, 0.0,
    a.w, b.w, c.w, 1.0
  );
}

float automovieCycleRadius() {
  #ifdef USE_INSTANCING
    return length(instanceMatrix[3].xz);
  #else
    return 0.0;
  #endif
}

mat4 automovieCycleMatrix() {
  float scaled =
    fract(
      automoviePhase +
      automovieCycleAdvance +
      automovieCycleRadius() * automovieCycleTurn
    ) * automovieCycleSamples;
  float first = floor(scaled);
  float blend = scaled - first;
  return automovieCycleSampleAt(first, automoviePart) * (1.0 - blend) +
    automovieCycleSampleAt(mod(first + 1.0, automovieCycleSamples), automoviePart) *
      blend;
}
`;
