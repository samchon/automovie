/**
 * Narrow a ray to the inside of a sphere and to the inside of a cone.
 *
 * A place `v` from the apex lies in the cone when `dot(v, axis) >= c |v|`, `c`
 * the cosine of a half-angle of at most 90 degrees. Squared, that is a quadratic
 * along the ray whose roots bound the cone and its mirror image; the cone is
 * convex, so what remains of the ray is one interval. The roots are taken in
 * the form that subtracts no two near numbers. A ray steeper than the
 * cone's side always has them, so a negative discriminant there is rounding.
 * The interval is a thousandth wider than the roots, against their rounding.
 */
export const LIGHT_REACH_GLSL: { readonly sphere: string; readonly cone: string } = {
  sphere: /* glsl */ `void reachSphere(vec3 origin, vec3 ray, vec3 centre, float radius, inout float near, inout float far) {
  if (radius <= 0.0) return;
  vec3 v = centre - origin;
  float foot = dot(v, ray);
  vec3 off = v - foot * ray;
  float half2 = radius * radius - dot(off, off);
  if (half2 <= 0.0) { far = near; return; }
  float halfChord = sqrt(half2);
  near = max(near, foot - halfChord);
  far = min(far, foot + halfChord);
}`,
  cone: /* glsl */ `void reachCone(vec3 origin, vec3 ray, vec3 apex, vec3 axis, float cosine, inout float near, inout float far) {
  vec3 v = origin - apex;
  float along = dot(ray, axis);
  float start = dot(v, axis);
  float c2 = cosine * cosine;
  float a = along * along - c2;
  if (abs(a) < 1e-12) a = -1e-12;
  float b = along * start - c2 * dot(ray, v);
  float c = start * start - c2 * dot(v, v);
  float discriminant = b * b - a * c;
  if (a > 0.0) discriminant = max(discriminant, 0.0);
  else if (discriminant < 0.0) { far = near; return; }
  float q = -(b + (b < 0.0 ? -1.0 : 1.0) * sqrt(discriminant));
  float r0 = q / a;
  float r1 = q == 0.0 ? 0.0 : c / q;
  float low = min(r0, r1);
  float high = max(r0, r1);
  float middle = 0.5 * (low + high);
  low -= 1e-3 * (1.0 + abs(low));
  high += 1e-3 * (1.0 + abs(high));
  if (a < 0.0) {
    if (start + middle * along < 0.0) { far = near; return; }
    near = max(near, low);
    far = min(far, high);
  } else if (along > 0.0) near = max(near, max(r0, r1) - 1e-3 * (1.0 + abs(high)));
  else far = min(far, min(r0, r1) + 1e-3 * (1.0 + abs(low)));
}`,
};
