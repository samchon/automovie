/**
 * The cycle's vertex declarations: the baked table's uniforms, each member's
 * phase, each vertex's rows with their shares, and the matrix read blending
 * adjacent samples. A rigid vertex has one row and a skinned one up to four,
 * so both bend by one law, that of linear blend skinning.
 *
 * A motion that is played once runs for all members together, whatever their
 * phase, and stays at its last sample.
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
uniform float automovieCycleOnce;
uniform float automovieCycleRows;
uniform float automovieCycleAdvance;
uniform float automovieCycleTurn;
attribute float automoviePhase;
attribute vec4 automovieRows;
attribute vec4 automovieShares;

mat4 automovieCycleSampleAt(const in float column, const in float joint) {
  float u = (column + 0.5) / automovieCycleSamples;
  float row = joint * 3.0;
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
  bool once = automovieCycleOnce > 0.5;
  float last = automovieCycleSamples - 1.0;
  float scaled = once
    ? clamp(automovieCycleAdvance, 0.0, 1.0) * last
    : fract(
      automoviePhase +
      automovieCycleAdvance +
      automovieCycleRadius() * automovieCycleTurn
    ) * automovieCycleSamples;
  float first = floor(scaled);
  float blend = scaled - first;
  float second = once
    ? min(first + 1.0, last)
    : mod(first + 1.0, automovieCycleSamples);
  mat4 carried = mat4(0.0);
  for (int i = 0; i < 4; ++i)
    if (automovieShares[i] > 0.0)
      carried += automovieShares[i] * (
        automovieCycleSampleAt(first, automovieRows[i]) * (1.0 - blend) +
        automovieCycleSampleAt(second, automovieRows[i]) * blend
      );
  return carried;
}
`;
