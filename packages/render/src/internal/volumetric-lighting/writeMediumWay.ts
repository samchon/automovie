/**
 * The GLSL that tells how much light passes the media along a view ray, with
 * its uniforms named after `prefix`.
 *
 * `hazeMeet` takes the ray, then `hazeArriving` gives the share of light that
 * passes its first metres. A medium with a place holds a share of its
 * coefficients that is a parabola along the ray, so the sum is exact.
 */
export function writeMediumWay(media: number, prefix: string): string {
  return `uniform mat4 ${prefix}ProjectionInverse;
uniform mat4 ${prefix}CameraWorld;
uniform vec3 ${prefix}Eye;
uniform int ${prefix}Orthographic;
uniform float ${prefix}Extinction[${media}];
uniform int ${prefix}Placed[${media}];
uniform mat4 ${prefix}ToPlace[${media}];

const int HAZE_MEDIA = ${media};

// Of the pixel's ray through each placed medium: the metres to the closest place
// to its centre, half the metres inside, the density there and its fall per
// square metre.
vec4 hazeCrossing[HAZE_MEDIA];

void hazeMeet(vec3 origin, vec3 ray) {
  for (int k = 0; k < HAZE_MEDIA; ++k) {
    if (${prefix}Placed[k] == 2) {
      float baseH = ${prefix}ToPlace[k][0][0];
      float scaleH = max(${prefix}ToPlace[k][1][1], 1e-6);
      hazeCrossing[k] = vec4(origin.y - baseH, ray.y, scaleH, 0.0);
    } else {
      vec3 start = (${prefix}ToPlace[k] * vec4(origin, 1.0)).xyz;
      vec3 way = mat3(${prefix}ToPlace[k]) * ray;
      float fall = max(dot(way, way), 1e-24);
      float foot = -dot(start, way) / fall;
      vec3 closest = start + foot * way;
      float core = 1.0 - dot(closest, closest);
      hazeCrossing[k] = vec4(foot, sqrt(max(core, 0.0) / fall), core, fall);
    }
  }
}

// Share of light that passes the first metres of the ray.
float hazeArriving(float s) {
  float depth = 0.0;
  for (int k = 0; k < HAZE_MEDIA; ++k) {
    vec4 c = hazeCrossing[k];
    if (${prefix}Placed[k] == 2) {
      float d0 = exp(-c.x / c.z);
      depth += ${prefix}Extinction[k] * (abs(c.y) < 1e-6
        ? d0 * s
        : (c.z / c.y) * (d0 - exp(-(c.x + c.y * s) / c.z)));
    } else {
      float from = clamp(-c.x, -c.y, c.y);
      float to = clamp(s - c.x, -c.y, c.y);
      depth += ${prefix}Extinction[k] * (${prefix}Placed[k] == 1
        ? c.z * (to - from) - c.w * (to * to * to - from * from * from) / 3.0
        : s);
    }
  }
  return exp(-depth);
}

vec3 hazeWorld(vec2 uv, float depth) {
  vec4 view = ${prefix}ProjectionInverse * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return (${prefix}CameraWorld * vec4(view.xyz / view.w, 1.0)).xyz;
}

// Where the ray of a pixel begins.
vec3 hazeOrigin(vec2 uv) {
  return ${prefix}Orthographic == 1 ? hazeWorld(uv, 0.0) : ${prefix}Eye;
}`;
}
