import type * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import { isAutoMovieSkinnedMesh as isAutoMovieSkinnedMeshImplementation } from "../../internal/three-kinds/isAutoMovieSkinnedMesh";
import { isBatchedMesh as isBatchedMeshImplementation } from "../../internal/three-kinds/isBatchedMesh";
import { isBone as isBoneImplementation } from "../../internal/three-kinds/isBone";
import { isBufferAttribute as isBufferAttributeImplementation } from "../../internal/three-kinds/isBufferAttribute";
import { isCamera as isCameraImplementation } from "../../internal/three-kinds/isCamera";
import { isColor as isColorImplementation } from "../../internal/three-kinds/isColor";
import { isCompressedArrayTexture as isCompressedArrayTextureImplementation } from "../../internal/three-kinds/isCompressedArrayTexture";
import { isCompressedTexture as isCompressedTextureImplementation } from "../../internal/three-kinds/isCompressedTexture";
import { isData3DTexture as isData3DTextureImplementation } from "../../internal/three-kinds/isData3DTexture";
import { isDataArrayTexture as isDataArrayTextureImplementation } from "../../internal/three-kinds/isDataArrayTexture";
import { isDataTexture as isDataTextureImplementation } from "../../internal/three-kinds/isDataTexture";
import { isDepthTexture as isDepthTextureImplementation } from "../../internal/three-kinds/isDepthTexture";
import { isDirectionalLight as isDirectionalLightImplementation } from "../../internal/three-kinds/isDirectionalLight";
import { isDrawn as isDrawnImplementation } from "../../internal/three-kinds/isDrawn";
import { isFloat32Array as isFloat32ArrayImplementation } from "../../internal/three-kinds/isFloat32Array";
import { isFramebufferTexture as isFramebufferTextureImplementation } from "../../internal/three-kinds/isFramebufferTexture";
import { isInstancedMesh as isInstancedMeshImplementation } from "../../internal/three-kinds/isInstancedMesh";
import { isInterleavedBufferAttribute as isInterleavedBufferAttributeImplementation } from "../../internal/three-kinds/isInterleavedBufferAttribute";
import { isLight as isLightImplementation } from "../../internal/three-kinds/isLight";
import { isLine as isLineImplementation } from "../../internal/three-kinds/isLine";
import { isLineSegments2 as isLineSegments2Implementation } from "../../internal/three-kinds/isLineSegments2";
import { isMaterial as isMaterialImplementation } from "../../internal/three-kinds/isMaterial";
import { isMesh as isMeshImplementation } from "../../internal/three-kinds/isMesh";
import { isMeshBasicMaterial as isMeshBasicMaterialImplementation } from "../../internal/three-kinds/isMeshBasicMaterial";
import { isMeshDepthMaterial as isMeshDepthMaterialImplementation } from "../../internal/three-kinds/isMeshDepthMaterial";
import { isMeshDistanceMaterial as isMeshDistanceMaterialImplementation } from "../../internal/three-kinds/isMeshDistanceMaterial";
import { isMeshLambertMaterial as isMeshLambertMaterialImplementation } from "../../internal/three-kinds/isMeshLambertMaterial";
import { isMeshNormalMaterial as isMeshNormalMaterialImplementation } from "../../internal/three-kinds/isMeshNormalMaterial";
import { isMeshPhongMaterial as isMeshPhongMaterialImplementation } from "../../internal/three-kinds/isMeshPhongMaterial";
import { isMeshPhysicalMaterial as isMeshPhysicalMaterialImplementation } from "../../internal/three-kinds/isMeshPhysicalMaterial";
import { isMeshStandardMaterial as isMeshStandardMaterialImplementation } from "../../internal/three-kinds/isMeshStandardMaterial";
import { isMeshToonMaterial as isMeshToonMaterialImplementation } from "../../internal/three-kinds/isMeshToonMaterial";
import { isOrthographicCamera as isOrthographicCameraImplementation } from "../../internal/three-kinds/isOrthographicCamera";
import { isPerspectiveCamera as isPerspectiveCameraImplementation } from "../../internal/three-kinds/isPerspectiveCamera";
import { isPointLight as isPointLightImplementation } from "../../internal/three-kinds/isPointLight";
import { isPoints as isPointsImplementation } from "../../internal/three-kinds/isPoints";
import { isPointsMaterial as isPointsMaterialImplementation } from "../../internal/three-kinds/isPointsMaterial";
import { isRawShaderMaterial as isRawShaderMaterialImplementation } from "../../internal/three-kinds/isRawShaderMaterial";
import { isRectAreaLight as isRectAreaLightImplementation } from "../../internal/three-kinds/isRectAreaLight";
import { isShaderMaterial as isShaderMaterialImplementation } from "../../internal/three-kinds/isShaderMaterial";
import { isSkinnedMesh as isSkinnedMeshImplementation } from "../../internal/three-kinds/isSkinnedMesh";
import { isSpotLight as isSpotLightImplementation } from "../../internal/three-kinds/isSpotLight";
import { isSprite as isSpriteImplementation } from "../../internal/three-kinds/isSprite";
import { isUint16Array as isUint16ArrayImplementation } from "../../internal/three-kinds/isUint16Array";
import { isVector4 as isVector4Implementation } from "../../internal/three-kinds/isVector4";
import { isWebGLCubeRenderTarget as isWebGLCubeRenderTargetImplementation } from "../../internal/three-kinds/isWebGLCubeRenderTarget";
import { isWebGLRenderTarget as isWebGLRenderTargetImplementation } from "../../internal/three-kinds/isWebGLRenderTarget";
import type { AutoMovieRenderSkinnedMesh } from "../skeletal/AutoMovieRenderSkinnedMesh";

/**
 * Narrow three.js objects by the literal type flags three.js sets on each
 * class, the discriminants three's own renderer reads, instead of `instanceof`.
 * An object of another class has no such flag, so the check is false. Typed
 * arrays are told apart by their declared `Symbol.toStringTag` literal.
 */
export namespace AutoMovieRenderThreeKind {
  /** Whether an object is a mesh, skinned and instanced meshes included. */
  export function isMesh(object: THREE.Object3D): object is THREE.Mesh {
    return isMeshImplementation(object);
  }

  /** Whether an object is a skinned mesh. */
  export function isSkinnedMesh(
    object: THREE.Object3D,
  ): object is THREE.SkinnedMesh {
    return isSkinnedMeshImplementation(object);
  }

  /** Whether an object is this package's skinned mesh. */
  export function isAutoMovieSkinnedMesh(
    object: THREE.Object3D,
  ): object is AutoMovieRenderSkinnedMesh {
    return isAutoMovieSkinnedMeshImplementation(object);
  }

  /** Whether an object is an instanced mesh. */
  export function isInstancedMesh(
    object: THREE.Object3D,
  ): object is THREE.InstancedMesh {
    return isInstancedMeshImplementation(object);
  }

  /** Whether an object is a batched mesh. */
  export function isBatchedMesh(
    object: THREE.Object3D,
  ): object is THREE.BatchedMesh {
    return isBatchedMeshImplementation(object);
  }

  /** Whether an object is a screen-space line, one widened quad per segment. */
  export function isLineSegments2(
    object: THREE.Object3D,
  ): object is LineSegments2 {
    return isLineSegments2Implementation(object);
  }

  /** Whether an object is a line, segments and loops included. */
  export function isLine(object: THREE.Object3D): object is THREE.Line {
    return isLineImplementation(object);
  }

  /** Whether an object is a point cloud. */
  export function isPoints(object: THREE.Object3D): object is THREE.Points {
    return isPointsImplementation(object);
  }

  /** Whether an object is a sprite. */
  export function isSprite(object: THREE.Object3D): object is THREE.Sprite {
    return isSpriteImplementation(object);
  }

  /** Whether an object is a skeleton bone. */
  export function isBone(object: THREE.Object3D): object is THREE.Bone {
    return isBoneImplementation(object);
  }

  /** Whether an object is a light. */
  export function isLight(object: THREE.Object3D): object is THREE.Light {
    return isLightImplementation(object);
  }

  /** Whether an object is a directional light. */
  export function isDirectionalLight(
    object: THREE.Object3D,
  ): object is THREE.DirectionalLight {
    return isDirectionalLightImplementation(object);
  }

  /** Whether an object is a point light. */
  export function isPointLight(
    object: THREE.Object3D,
  ): object is THREE.PointLight {
    return isPointLightImplementation(object);
  }

  /** Whether an object is a spot light. */
  export function isSpotLight(
    object: THREE.Object3D,
  ): object is THREE.SpotLight {
    return isSpotLightImplementation(object);
  }

  /** Whether an object is a rectangular area light. */
  export function isRectAreaLight(
    object: THREE.Object3D,
  ): object is THREE.RectAreaLight {
    return isRectAreaLightImplementation(object);
  }

  /** Whether an object is a camera. */
  export function isCamera(object: THREE.Object3D): object is THREE.Camera {
    return isCameraImplementation(object);
  }

  /** Whether a camera or object is an orthographic camera. */
  export function isOrthographicCamera(
    object: THREE.Object3D,
  ): object is THREE.OrthographicCamera {
    return isOrthographicCameraImplementation(object);
  }

  /** Whether a camera or object is a perspective camera. */
  export function isPerspectiveCamera(
    object: THREE.Object3D,
  ): object is THREE.PerspectiveCamera {
    return isPerspectiveCameraImplementation(object);
  }

  /**
   * Whether a mesh's material slot holds one material rather than a list: a
   * single material is the only value its one-element flattening starts with.
   */
  export function isMaterial(
    value: THREE.Material | readonly THREE.Material[],
  ): value is THREE.Material {
    return isMaterialImplementation(value);
  }

  /** Whether a material is a standard (or physical) material. */
  export function isMeshStandardMaterial(
    material: THREE.Material,
  ): material is THREE.MeshStandardMaterial {
    return isMeshStandardMaterialImplementation(material);
  }

  /** Whether a material is a Phong material. */
  export function isMeshPhongMaterial(
    material: THREE.Material,
  ): material is THREE.MeshPhongMaterial {
    return isMeshPhongMaterialImplementation(material);
  }

  /** Whether a material is a Lambert material. */
  export function isMeshLambertMaterial(
    material: THREE.Material,
  ): material is THREE.MeshLambertMaterial {
    return isMeshLambertMaterialImplementation(material);
  }

  /** Whether a material is a basic material. */
  export function isMeshBasicMaterial(
    material: THREE.Material,
  ): material is THREE.MeshBasicMaterial {
    return isMeshBasicMaterialImplementation(material);
  }

  /** Whether a material is a physical material. */
  export function isMeshPhysicalMaterial(
    material: THREE.Material,
  ): material is THREE.MeshPhysicalMaterial {
    return isMeshPhysicalMaterialImplementation(material);
  }

  /** Whether a material is a depth material. */
  export function isMeshDepthMaterial(
    material: THREE.Material,
  ): material is THREE.MeshDepthMaterial {
    return isMeshDepthMaterialImplementation(material);
  }

  /** Whether a material is a distance material. */
  export function isMeshDistanceMaterial(
    material: THREE.Material,
  ): material is THREE.MeshDistanceMaterial {
    return isMeshDistanceMaterialImplementation(material);
  }

  /** Whether a material is a normal material. */
  export function isMeshNormalMaterial(
    material: THREE.Material,
  ): material is THREE.MeshNormalMaterial {
    return isMeshNormalMaterialImplementation(material);
  }

  /** Whether a material is a points material. */
  export function isPointsMaterial(
    material: THREE.Material,
  ): material is THREE.PointsMaterial {
    return isPointsMaterialImplementation(material);
  }

  /** Whether a material is a toon material. */
  export function isMeshToonMaterial(
    material: THREE.Material,
  ): material is THREE.MeshToonMaterial {
    return isMeshToonMaterialImplementation(material);
  }

  /** Whether a material is a shader material, raw shaders included. */
  export function isShaderMaterial(
    material: THREE.Material,
  ): material is THREE.ShaderMaterial {
    return isShaderMaterialImplementation(material);
  }

  /** Whether a material is a raw shader material. */
  export function isRawShaderMaterial(
    material: THREE.Material,
  ): material is THREE.RawShaderMaterial {
    return isRawShaderMaterialImplementation(material);
  }

  /** Whether a geometry attribute owns its own array. */
  export function isBufferAttribute(
    attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ): attribute is THREE.BufferAttribute {
    return isBufferAttributeImplementation(attribute);
  }

  /** Whether a geometry attribute reads an interleaved buffer. */
  export function isInterleavedBufferAttribute(
    attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ): attribute is THREE.InterleavedBufferAttribute {
    return isInterleavedBufferAttributeImplementation(attribute);
  }

  /** Whether a vector is four-dimensional. */
  export function isVector4(
    value: THREE.Vector3 | THREE.Vector4,
  ): value is THREE.Vector4 {
    return isVector4Implementation(value);
  }

  /** Whether a render target is a cube target: its texture is a cube texture. */
  export function isWebGLCubeRenderTarget(
    target: THREE.RenderTarget,
  ): target is THREE.WebGLCubeRenderTarget {
    return isWebGLCubeRenderTargetImplementation(target);
  }

  /** Whether a render target is a WebGL render target. */
  export function isWebGLRenderTarget(
    target: THREE.RenderTarget,
  ): target is THREE.WebGLRenderTarget {
    return isWebGLRenderTargetImplementation(target);
  }

  /** Whether a typed array holds 32-bit floats. */
  export function isFloat32Array(
    array: THREE.TypedArray,
  ): array is Float32Array {
    return isFloat32ArrayImplementation(array);
  }

  /** Whether a typed array holds unsigned 16-bit integers. */
  export function isUint16Array(array: THREE.TypedArray): array is Uint16Array {
    return isUint16ArrayImplementation(array);
  }

  /**
   * Whether an object draws with materials: a mesh, line, point cloud or
   * sprite.
   */
  export function isDrawn(
    object: THREE.Object3D,
  ): object is THREE.Mesh | THREE.Line | THREE.Points | THREE.Sprite {
    return isDrawnImplementation(object);
  }

  /** Whether a scene background is a colour rather than a texture. */
  export function isColor(
    value: THREE.Color | THREE.Texture,
  ): value is THREE.Color {
    return isColorImplementation(value);
  }

  /** Whether a texture holds raw data. */
  export function isDataTexture(
    texture: THREE.Texture,
  ): texture is THREE.DataTexture {
    return isDataTextureImplementation(texture);
  }

  /** Whether a texture is a layered raw-data texture. */
  export function isDataArrayTexture(
    texture: THREE.Texture,
  ): texture is THREE.DataArrayTexture {
    return isDataArrayTextureImplementation(texture);
  }

  /** Whether a texture is a volume raw-data texture. */
  export function isData3DTexture(
    texture: THREE.Texture,
  ): texture is THREE.Data3DTexture {
    return isData3DTextureImplementation(texture);
  }

  /** Whether a texture is a framebuffer copy. */
  export function isFramebufferTexture(
    texture: THREE.Texture,
  ): texture is THREE.FramebufferTexture {
    return isFramebufferTextureImplementation(texture);
  }

  /** Whether a texture is a depth texture. */
  export function isDepthTexture(
    texture: THREE.Texture,
  ): texture is THREE.DepthTexture {
    return isDepthTextureImplementation(texture);
  }

  /** Whether a texture is block-compressed. */
  export function isCompressedTexture(
    texture: THREE.Texture,
  ): texture is THREE.CompressedTexture {
    return isCompressedTextureImplementation(texture);
  }

  /** Whether a texture is a layered block-compressed texture. */
  export function isCompressedArrayTexture(
    texture: THREE.Texture,
  ): texture is THREE.CompressedArrayTexture {
    return isCompressedArrayTextureImplementation(texture);
  }
}
