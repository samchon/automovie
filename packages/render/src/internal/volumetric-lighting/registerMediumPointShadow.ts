/**
 * Declare light `i`'s point shadow lookup.
 */
export function registerMediumPointShadow(i: number, uniforms: string[]): void {
  uniforms.push(
    `float pointShadow${i}(vec3 x) { vec3 v = x - uPosition${i}; vec3 a = abs(v); float z = max(max(a.x, a.y), a.z);` +
      ` float near = uNearFar${i}.x; float far = uNearFar${i}.y; if (z < near || z > far) return 1.0;` +
      ` float dp = far * (z - near) / (z * (far - near)) + uBias${i};` +
      ` return texture(uShadow${i}, vec4(normalize(v), dp)); }`,
  );
}
