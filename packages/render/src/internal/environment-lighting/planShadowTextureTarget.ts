import type {
  IAutoMovieRenderTextureTarget,
  IAutoMovieSceneShadows,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * Describe three 0.187's next native map or VSM blur attachment factory.
 * WebGLShadowMap multiplies mapSize by public frame extents and clamps each
 * viewport to floor(maxTextureSize / extent). Every light shadow, the point
 * one included, keeps LightShadow's (1, 1) extents, so a point light draws a
 * WebGLCubeRenderTarget whose edge is the resulting x-edge, used for both
 * dimensions and six faces, regardless of mapSize.y. Its PCF
 * and plain map constructors retain default RGBA8 color plus unsigned-int depth; VSM
 * requests RG half-float color plus float depth. The VSM blur target uses RG
 * half-float color and the default D24 renderbuffer. These are constructor
 * representation facts, not a second texture byte or allocation-count formula.
 * The caller admits point/filter compatibility through the Engine profile. This
 * creates no target and does not mutate the light's requested mapSize.
 */
export function planShadowTextureTarget(
  scope: string,
  light: string,
  shadow: THREE.LightShadow,
  point: boolean,
  filter: IAutoMovieSceneShadows["type"],
  role: "map" | "blur",
  maxTextureSize: number,
): IAutoMovieRenderTextureTarget {
  const extents: THREE.Vector2 = shadow.getFrameExtents();
  const width: number = Math.floor(
    Math.min(shadow.mapSize.x, Math.floor(maxTextureSize / extents.x)) *
      extents.x,
  );
  const height: number = point
    ? width
    : Math.floor(
        Math.min(shadow.mapSize.y, Math.floor(maxTextureSize / extents.y)) *
          extents.y,
      );
  return {
    owner: `shadow-target:${JSON.stringify([scope, light, role, "planned"])}`,
    shadow: { scope, light, role },
    predicted: true,
    width,
    height,
    faces: point ? 6 : 1,
    formats: [filter === "vsm" ? "rg16f" : "rgba8"],
    mipmapped: false,
    samples: 0,
    depthBytesPerTexel: 4,
    depthTexture: role === "map",
  };
}
