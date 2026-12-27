/**
 * The GLSL that reads the pattern of a light in one direction.
 *
 * The map of a light is a disc: the distance from the middle is the angle to the
 * light's -Z over the angle that the light reaches, and the turn about the middle is
 * the turn about that axis. A light that shines all around and a cone therefore
 * take one read. `lightPattern` takes the light's `decay`, which holds the number of
 * its slot (`bindLightPattern`), the cosine of the angle that it reaches, which is
 * -1 all around, and the unit direction away from the light in the scene. A light
 * without a pattern asks for no angle.
 *
 * @param maps Expression of the texture with a layer for each slot.
 * @param places Name of the array of the lights' world matrices.
 */
export function writeLightPattern(maps: string, places: string): string {
  return `vec3 lightPattern(float decay, float cone, vec3 away) {
  int slot = int(decay * 0.25) - 1;
  if (slot < 0) return vec3(1.0);
  vec3 d = normalize(away * mat3(${places}[slot]));
  float polar = acos(clamp(-d.z, -1.0, 1.0)) / acos(cone);
  vec2 around = d.xy * (polar / max(length(d.xy), 1e-6));
  return texture(${maps}, vec3(0.5 + 0.5 * around, float(slot))).rgb;
}`;
}
