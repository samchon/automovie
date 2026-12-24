import { editShader } from "../shader-program/editShader";

/**
 * Blend detail slopes into the base tangent-space normal by whiteout blending,
 * just before the frame turns them into the normal.
 */
export function detailNormalFragment(fragmentShader: string): string {
  return editShader(fragmentShader, [
    {
      place: "common",
      after: `uniform sampler2D detailNormalMap;
uniform float detailNormalScale;
varying vec2 vDetailNormalUv;`,
    },
    {
      place: "tangentNormal",
      before: `vec3 detailN = texture2D( detailNormalMap, vDetailNormalUv ).xyz * 2.0 - 1.0;
#ifdef USE_SLOPE_VARIANCE
	slopeVariance += slopeVarianceOf( detailN, vDetailNormalUv * vec2( textureSize( detailNormalMap, 0 ) ) ) * detailNormalScale * detailNormalScale;
#endif
detailN.xy *= detailNormalScale;
mapN = normalize( vec3( mapN.xy + detailN.xy, mapN.z * detailN.z ) );`,
    },
  ]);
}
