import { DQ_SKINNING_REQUIRED_CHUNKS } from "./DQ_SKINNING_REQUIRED_CHUNKS";

/**
 * Extend Three's linear blend skinning vertex shader to sum the second four
 * influences (`skinIndex1` / `skinWeight1`, glTF 2.0 `JOINTS_1` / `WEIGHTS_1`)
 * whenever `AUTOMOVIE_SKINNING_8` is defined.
 */
export function eightSlotLinearSkinningVertex(vertexShader: string): string {
  for (const marker of DQ_SKINNING_REQUIRED_CHUNKS)
    if (!vertexShader.includes(marker))
      throw new Error(
        `Eight-slot linear skinning needs the ${marker} chunk in the vertex shader.`,
      );
  return vertexShader
    .replace(
      "#include <skinning_pars_vertex>",
      `#include <skinning_pars_vertex>
#ifdef USE_SKINNING
#ifdef AUTOMOVIE_SKINNING_8
	attribute vec4 skinIndex1;
	attribute vec4 skinWeight1;
#endif
#endif`,
    )
    .replace(
      "#include <skinbase_vertex>",
      `#include <skinbase_vertex>
#ifdef USE_SKINNING
#ifdef AUTOMOVIE_SKINNING_8
	mat4 boneMatX1 = getBoneMatrix( skinIndex1.x );
	mat4 boneMatY1 = getBoneMatrix( skinIndex1.y );
	mat4 boneMatZ1 = getBoneMatrix( skinIndex1.z );
	mat4 boneMatW1 = getBoneMatrix( skinIndex1.w );
#endif
#endif`,
    )
    .replace(
      "#include <skinnormal_vertex>",
      `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	#ifdef AUTOMOVIE_SKINNING_8
		skinMatrix += skinWeight1.x * boneMatX1;
		skinMatrix += skinWeight1.y * boneMatY1;
		skinMatrix += skinWeight1.z * boneMatZ1;
		skinMatrix += skinWeight1.w * boneMatW1;
	#endif
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,
    )
    .replace(
      "#include <skinning_vertex>",
      `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	#ifdef AUTOMOVIE_SKINNING_8
		skinned += boneMatX1 * skinVertex * skinWeight1.x;
		skinned += boneMatY1 * skinVertex * skinWeight1.y;
		skinned += boneMatZ1 * skinVertex * skinWeight1.z;
		skinned += boneMatW1 * skinVertex * skinWeight1.w;
	#endif
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,
    );
}
