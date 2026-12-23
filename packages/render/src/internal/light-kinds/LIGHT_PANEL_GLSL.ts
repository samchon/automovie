/**
 * The solid angle of a panel at `x`, weighted by the cosine to its centre.
 */
export const LIGHT_PANEL_GLSL: string = /* glsl */ `float panel(vec3 x, vec3 centre, vec3 across, vec3 up, vec3 front) {
  if (dot(x - centre, front) <= 0.0) return 0.0;
  vec3 normal = normalize(centre - x);
  vec3 corners[4] = vec3[4](centre - across - up, centre + across - up, centre + across + up, centre - across + up);
  float sum = 0.0;
  for (int k = 0; k < 4; ++k) {
    vec3 a = corners[k] - x;
    vec3 b = corners[(k + 1) % 4] - x;
    vec3 c = cross(a, b);
    float sine = length(c);
    if (sine > 0.0) sum += atan(sine, dot(a, b)) * dot(c, normal) / sine;
  }
  return abs(sum) * 0.5;
}`;
