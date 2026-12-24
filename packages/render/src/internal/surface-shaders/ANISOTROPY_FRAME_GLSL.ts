/**
 * Write the directions of an anisotropic highlight as unit vectors across the
 * normal, along and across the first texture coordinate.
 *
 * `three.js` takes the two gradients of the texture coordinates of the normal
 * map and scales both by the larger, so the direction turns with that map's
 * transform and fades on a stretched texture. Here the direction along `u` is
 * the one in which `v` stands still, dP/du = grad(v) x n up to its length.
 *
 * @reference glTF 2.0, `KHR_materials_anisotropy`: the direction is given in the
 *   tangent and bitangent space of the texture coordinates.
 */
export const ANISOTROPY_FRAME_GLSL: string = /* glsl */ `
#if defined( USE_ANISOTROPY ) && ! defined( USE_TANGENT )
	{
		mat3 automovieUv = getTangentFrame( - vViewPosition, normal, vUv );
		float automovieSide = dot( cross( automovieUv[ 0 ], automovieUv[ 1 ] ), normal ) < 0.0 ? - 1.0 : 1.0;
		vec3 automovieAlong = cross( automovieUv[ 1 ], normal ) * automovieSide;
		if ( dot( automovieAlong, automovieAlong ) == 0.0 )
			automovieAlong = automovieUv[ 0 ] - normal * dot( normal, automovieUv[ 0 ] );
		float automovieSpan = dot( automovieAlong, automovieAlong );
		if ( automovieSpan > 0.0 ) {
			automovieAlong *= inversesqrt( automovieSpan );
			vec3 automovieAcross = cross( normal, automovieAlong ) * automovieSide;
			material.anisotropyT = automovieAlong * anisotropyV.x + automovieAcross * anisotropyV.y;
			material.anisotropyB = automovieAcross * anisotropyV.x - automovieAlong * anisotropyV.y;
		} else {
			// No direction exists here, so the highlight is the plain one.
			material.anisotropy = 0.0;
			material.alphaT = pow2( material.roughness );
			material.anisotropyT = normalize( cross( abs( normal.x ) < 0.5 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ), normal ) );
			material.anisotropyB = cross( normal, material.anisotropyT );
		}
	}
#endif`;
