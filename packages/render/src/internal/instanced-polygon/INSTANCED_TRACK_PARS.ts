/**
 * Vertex shader declarations for non-cyclic GPU-sampled rigid polygon tracks.
 *
 * Uses WebGL2 `texelFetch` following
 * `three.js/src/renderers/shaders/ShaderChunk/batching_pars_vertex.glsl.js:getBatchingMatrix`
 * and computes linear translation interpolation plus shortest-arc normalized
 * linear quaternion interpolation (nlerp) once per vertex so rigid parts never
 * shear between prepared instants.
 */
export const INSTANCED_TRACK_PARS: string = `
uniform highp sampler2D automovieTrackTexture;
uniform float automovieTrackTime;
uniform float automovieTrackPageStart;
uniform float automovieTrackPageEnd;
uniform float automovieTrackSample;
attribute float automoviePart;

#ifdef USE_BATCHING
uniform highp sampler2D automovieBatchTrackMeta;
#else
attribute vec4 automovieTrackMeta;
attribute vec4 automovieTrackTiming;
attribute vec2 automovieTrackChest;
#endif

vec3 automovieQuatRotate(const in vec4 q, const in vec3 v) {
  vec3 t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

vec4 automovieQuatNlerp(const in vec4 q0, const in vec4 q1, const in float f) {
  vec4 b = dot(q0, q1) < 0.0 ? -q1 : q1;
  return normalize(mix(q0, b, f));
}

void automovieFetchTrackRow(
  const in int baseTexel,
  const in int rowOffset,
  const in int texWidth,
  out vec4 posScalar,
  out vec4 quat
) {
  int t0 = baseTexel + rowOffset * 2;
  int t1 = t0 + 1;
  posScalar = texelFetch(automovieTrackTexture, ivec2(t0 % texWidth, t0 / texWidth), 0);
  quat = texelFetch(automovieTrackTexture, ivec2(t1 % texWidth, t1 / texWidth), 0);
}

void automovieSampleTrackActor(
  out vec3 partPos,
  out vec4 partQuat,
  out vec3 rootPos,
  out vec4 rootQuat,
  out float chestCompression,
  out float chestPartIndex,
  out float chestDepth
) {
  #ifdef USE_BATCHING
    int metaWidth = textureSize(automovieBatchTrackMeta, 0).x;
    int actorIdx = int(getIndirectIndex(gl_DrawID));
    int m0 = actorIdx * 3;
    vec4 meta = texelFetch(automovieBatchTrackMeta, ivec2(m0 % metaWidth, m0 / metaWidth), 0);
    vec4 timing = texelFetch(automovieBatchTrackMeta, ivec2((m0 + 1) % metaWidth, (m0 + 1) / metaWidth), 0);
    vec4 chestInfo = texelFetch(automovieBatchTrackMeta, ivec2((m0 + 2) % metaWidth, (m0 + 2) / metaWidth), 0);
    chestPartIndex = chestInfo.x;
    chestDepth = chestInfo.y;
  #else
    vec4 meta = automovieTrackMeta;
    vec4 timing = automovieTrackTiming;
    chestPartIndex = automovieTrackChest.x;
    chestDepth = automovieTrackChest.y;
  #endif

  int baseTexel = int(meta.x + 0.5);
  int rowsPerSample = int(meta.y + 0.5);
  int sampleCount = int(meta.z + 0.5);
  float totalFrames = meta.w;
  float lastFrame = max(0.0, totalFrames - 1.0);
  float startSec = timing.x;
  float rate = timing.y;
  float durationSec = timing.z;
  float localSec = automovieTrackTime - startSec;
  float frame = 0.0;
  if (lastFrame > 0.0) {
    if (durationSec < 0.0) {
      frame = clamp(localSec * rate, 0.0, lastFrame);
    } else {
      float span = durationSec - startSec;
      if (localSec >= span) {
        frame = lastFrame;
      } else if (localSec <= 0.0) {
        frame = 0.0;
      } else {
        float tail = (lastFrame - 1.0) / rate;
        if (localSec < tail) {
          frame = min(lastFrame - 1.0, localSec * rate);
        } else {
          frame = (lastFrame - 1.0) + (localSec - tail) / max(1e-9, span - tail);
        }
      }
    }
  }
  float clamped = clamp(frame, automovieTrackPageStart, min(lastFrame, automovieTrackPageEnd));
  float f0 = floor(clamped);
  float f1 = min(min(lastFrame, automovieTrackPageEnd), f0 + 1.0);
  float frac = clamped - f0;
  int pageF0 = int(f0 - automovieTrackPageStart + 0.5);
  int pageF1 = int(f1 - automovieTrackPageStart + 0.5);
  int sampleIdx = int(automovieTrackSample + 0.5);
  int partIdx = int(automoviePart + 0.5);
  int rootIdx = rowsPerSample - 1;
  int texWidth = textureSize(automovieTrackTexture, 0).x;

  vec4 p0;
  vec4 q0;
  vec4 p1;
  vec4 q1;
  automovieFetchTrackRow(baseTexel, (pageF0 * sampleCount + sampleIdx) * rowsPerSample + partIdx, texWidth, p0, q0);
  automovieFetchTrackRow(baseTexel, (pageF1 * sampleCount + sampleIdx) * rowsPerSample + partIdx, texWidth, p1, q1);
  partPos = mix(p0.xyz, p1.xyz, frac);
  partQuat = automovieQuatNlerp(q0, q1, frac);

  vec4 rp0;
  vec4 rq0;
  vec4 rp1;
  vec4 rq1;
  automovieFetchTrackRow(baseTexel, (pageF0 * sampleCount + sampleIdx) * rowsPerSample + rootIdx, texWidth, rp0, rq0);
  automovieFetchTrackRow(baseTexel, (pageF1 * sampleCount + sampleIdx) * rowsPerSample + rootIdx, texWidth, rp1, rq1);
  rootPos = mix(rp0.xyz, rp1.xyz, frac);
  rootQuat = automovieQuatNlerp(rq0, rq1, frac);
  chestCompression = mix(rp0.w, rp1.w, frac);
}
`;
