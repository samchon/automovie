import type * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import * as isAutoMovieSkinnedMeshModule from "../../internal/three-kinds/isAutoMovieSkinnedMesh";
import * as isBatchedMeshModule from "../../internal/three-kinds/isBatchedMesh";
import * as isBoneModule from "../../internal/three-kinds/isBone";
import * as isBufferAttributeModule from "../../internal/three-kinds/isBufferAttribute";
import * as isCameraModule from "../../internal/three-kinds/isCamera";
import * as isColorModule from "../../internal/three-kinds/isColor";
import * as isCompressedArrayTextureModule from "../../internal/three-kinds/isCompressedArrayTexture";
import * as isCompressedTextureModule from "../../internal/three-kinds/isCompressedTexture";
import * as isData3DTextureModule from "../../internal/three-kinds/isData3DTexture";
import * as isDataArrayTextureModule from "../../internal/three-kinds/isDataArrayTexture";
import * as isDataTextureModule from "../../internal/three-kinds/isDataTexture";
import * as isDepthTextureModule from "../../internal/three-kinds/isDepthTexture";
import * as isDirectionalLightModule from "../../internal/three-kinds/isDirectionalLight";
import * as isDrawnModule from "../../internal/three-kinds/isDrawn";
import * as isFloat32ArrayModule from "../../internal/three-kinds/isFloat32Array";
import * as isFramebufferTextureModule from "../../internal/three-kinds/isFramebufferTexture";
import * as isInstancedMeshModule from "../../internal/three-kinds/isInstancedMesh";
import * as isInterleavedBufferAttributeModule from "../../internal/three-kinds/isInterleavedBufferAttribute";
import * as isLightModule from "../../internal/three-kinds/isLight";
import * as isLineModule from "../../internal/three-kinds/isLine";
import * as isLineSegments2Module from "../../internal/three-kinds/isLineSegments2";
import * as isMaterialModule from "../../internal/three-kinds/isMaterial";
import * as isMeshModule from "../../internal/three-kinds/isMesh";
import * as isMeshBasicMaterialModule from "../../internal/three-kinds/isMeshBasicMaterial";
import * as isMeshDepthMaterialModule from "../../internal/three-kinds/isMeshDepthMaterial";
import * as isMeshDistanceMaterialModule from "../../internal/three-kinds/isMeshDistanceMaterial";
import * as isMeshLambertMaterialModule from "../../internal/three-kinds/isMeshLambertMaterial";
import * as isMeshNormalMaterialModule from "../../internal/three-kinds/isMeshNormalMaterial";
import * as isMeshPhongMaterialModule from "../../internal/three-kinds/isMeshPhongMaterial";
import * as isMeshPhysicalMaterialModule from "../../internal/three-kinds/isMeshPhysicalMaterial";
import * as isMeshStandardMaterialModule from "../../internal/three-kinds/isMeshStandardMaterial";
import * as isMeshToonMaterialModule from "../../internal/three-kinds/isMeshToonMaterial";
import * as isOrthographicCameraModule from "../../internal/three-kinds/isOrthographicCamera";
import * as isPerspectiveCameraModule from "../../internal/three-kinds/isPerspectiveCamera";
import * as isPointLightModule from "../../internal/three-kinds/isPointLight";
import * as isPointsModule from "../../internal/three-kinds/isPoints";
import * as isPointsMaterialModule from "../../internal/three-kinds/isPointsMaterial";
import * as isRawShaderMaterialModule from "../../internal/three-kinds/isRawShaderMaterial";
import * as isRectAreaLightModule from "../../internal/three-kinds/isRectAreaLight";
import * as isShaderMaterialModule from "../../internal/three-kinds/isShaderMaterial";
import * as isSkinnedMeshModule from "../../internal/three-kinds/isSkinnedMesh";
import * as isSpotLightModule from "../../internal/three-kinds/isSpotLight";
import * as isSpriteModule from "../../internal/three-kinds/isSprite";
import * as isUint16ArrayModule from "../../internal/three-kinds/isUint16Array";
import * as isVector4Module from "../../internal/three-kinds/isVector4";
import * as isWebGLCubeRenderTargetModule from "../../internal/three-kinds/isWebGLCubeRenderTarget";
import * as isWebGLRenderTargetModule from "../../internal/three-kinds/isWebGLRenderTarget";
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
    return isMeshModule.isMesh(object);
  }

  /** Whether an object is a skinned mesh. */
  export function isSkinnedMesh(
    object: THREE.Object3D,
  ): object is THREE.SkinnedMesh {
    return isSkinnedMeshModule.isSkinnedMesh(object);
  }

  /** Whether an object is this package's skinned mesh. */
  export function isAutoMovieSkinnedMesh(
    object: THREE.Object3D,
  ): object is AutoMovieRenderSkinnedMesh {
    return isAutoMovieSkinnedMeshModule.isAutoMovieSkinnedMesh(object);
  }

  /** Whether an object is an instanced mesh. */
  export function isInstancedMesh(
    object: THREE.Object3D,
  ): object is THREE.InstancedMesh {
    return isInstancedMeshModule.isInstancedMesh(object);
  }

  /** Whether an object is a batched mesh. */
  export function isBatchedMesh(
    object: THREE.Object3D,
  ): object is THREE.BatchedMesh {
    return isBatchedMeshModule.isBatchedMesh(object);
  }

  /** Whether an object is a screen-space line, one widened quad per segment. */
  export function isLineSegments2(
    object: THREE.Object3D,
  ): object is LineSegments2 {
    return isLineSegments2Module.isLineSegments2(object);
  }

  /** Whether an object is a line, segments and loops included. */
  export function isLine(object: THREE.Object3D): object is THREE.Line {
    return isLineModule.isLine(object);
  }

  /** Whether an object is a point cloud. */
  export function isPoints(object: THREE.Object3D): object is THREE.Points {
    return isPointsModule.isPoints(object);
  }

  /** Whether an object is a sprite. */
  export function isSprite(object: THREE.Object3D): object is THREE.Sprite {
    return isSpriteModule.isSprite(object);
  }

  /** Whether an object is a skeleton bone. */
  export function isBone(object: THREE.Object3D): object is THREE.Bone {
    return isBoneModule.isBone(object);
  }

  /** Whether an object is a light. */
  export function isLight(object: THREE.Object3D): object is THREE.Light {
    return isLightModule.isLight(object);
  }

  /** Whether an object is a directional light. */
  export function isDirectionalLight(
    object: THREE.Object3D,
  ): object is THREE.DirectionalLight {
    return isDirectionalLightModule.isDirectionalLight(object);
  }

  /** Whether an object is a point light. */
  export function isPointLight(
    object: THREE.Object3D,
  ): object is THREE.PointLight {
    return isPointLightModule.isPointLight(object);
  }

  /** Whether an object is a spot light. */
  export function isSpotLight(
    object: THREE.Object3D,
  ): object is THREE.SpotLight {
    return isSpotLightModule.isSpotLight(object);
  }

  /** Whether an object is a rectangular area light. */
  export function isRectAreaLight(
    object: THREE.Object3D,
  ): object is THREE.RectAreaLight {
    return isRectAreaLightModule.isRectAreaLight(object);
  }

  /** Whether an object is a camera. */
  export function isCamera(object: THREE.Object3D): object is THREE.Camera {
    return isCameraModule.isCamera(object);
  }

  /** Whether a camera or object is an orthographic camera. */
  export function isOrthographicCamera(
    object: THREE.Object3D,
  ): object is THREE.OrthographicCamera {
    return isOrthographicCameraModule.isOrthographicCamera(object);
  }

  /** Whether a camera or object is a perspective camera. */
  export function isPerspectiveCamera(
    object: THREE.Object3D,
  ): object is THREE.PerspectiveCamera {
    return isPerspectiveCameraModule.isPerspectiveCamera(object);
  }

  /**
   * Whether a mesh's material slot holds one material rather than a list: a
   * single material is the only value its one-element flattening starts with.
   */
  export function isMaterial(
    value: THREE.Material | readonly THREE.Material[],
  ): value is THREE.Material {
    return isMaterialModule.isMaterial(value);
  }

  /** Whether a material is a standard (or physical) material. */
  export function isMeshStandardMaterial(
    material: THREE.Material,
  ): material is THREE.MeshStandardMaterial {
    return isMeshStandardMaterialModule.isMeshStandardMaterial(material);
  }

  /** Whether a material is a Phong material. */
  export function isMeshPhongMaterial(
    material: THREE.Material,
  ): material is THREE.MeshPhongMaterial {
    return isMeshPhongMaterialModule.isMeshPhongMaterial(material);
  }

  /** Whether a material is a Lambert material. */
  export function isMeshLambertMaterial(
    material: THREE.Material,
  ): material is THREE.MeshLambertMaterial {
    return isMeshLambertMaterialModule.isMeshLambertMaterial(material);
  }

  /** Whether a material is a basic material. */
  export function isMeshBasicMaterial(
    material: THREE.Material,
  ): material is THREE.MeshBasicMaterial {
    return isMeshBasicMaterialModule.isMeshBasicMaterial(material);
  }

  /** Whether a material is a physical material. */
  export function isMeshPhysicalMaterial(
    material: THREE.Material,
  ): material is THREE.MeshPhysicalMaterial {
    return isMeshPhysicalMaterialModule.isMeshPhysicalMaterial(material);
  }

  /** Whether a material is a depth material. */
  export function isMeshDepthMaterial(
    material: THREE.Material,
  ): material is THREE.MeshDepthMaterial {
    return isMeshDepthMaterialModule.isMeshDepthMaterial(material);
  }

  /** Whether a material is a distance material. */
  export function isMeshDistanceMaterial(
    material: THREE.Material,
  ): material is THREE.MeshDistanceMaterial {
    return isMeshDistanceMaterialModule.isMeshDistanceMaterial(material);
  }

  /** Whether a material is a normal material. */
  export function isMeshNormalMaterial(
    material: THREE.Material,
  ): material is THREE.MeshNormalMaterial {
    return isMeshNormalMaterialModule.isMeshNormalMaterial(material);
  }

  /** Whether a material is a points material. */
  export function isPointsMaterial(
    material: THREE.Material,
  ): material is THREE.PointsMaterial {
    return isPointsMaterialModule.isPointsMaterial(material);
  }

  /** Whether a material is a toon material. */
  export function isMeshToonMaterial(
    material: THREE.Material,
  ): material is THREE.MeshToonMaterial {
    return isMeshToonMaterialModule.isMeshToonMaterial(material);
  }

  /** Whether a material is a shader material, raw shaders included. */
  export function isShaderMaterial(
    material: THREE.Material,
  ): material is THREE.ShaderMaterial {
    return isShaderMaterialModule.isShaderMaterial(material);
  }

  /** Whether a material is a raw shader material. */
  export function isRawShaderMaterial(
    material: THREE.Material,
  ): material is THREE.RawShaderMaterial {
    return isRawShaderMaterialModule.isRawShaderMaterial(material);
  }

  /** Whether a geometry attribute owns its own array. */
  export function isBufferAttribute(
    attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ): attribute is THREE.BufferAttribute {
    return isBufferAttributeModule.isBufferAttribute(attribute);
  }

  /** Whether a geometry attribute reads an interleaved buffer. */
  export function isInterleavedBufferAttribute(
    attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ): attribute is THREE.InterleavedBufferAttribute {
    return isInterleavedBufferAttributeModule.isInterleavedBufferAttribute(attribute);
  }

  /** Whether a vector is four-dimensional. */
  export function isVector4(
    value: THREE.Vector3 | THREE.Vector4,
  ): value is THREE.Vector4 {
    return isVector4Module.isVector4(value);
  }

  /** Whether a render target is a cube target: its texture is a cube texture. */
  export function isWebGLCubeRenderTarget(
    target: THREE.RenderTarget,
  ): target is THREE.WebGLCubeRenderTarget {
    return isWebGLCubeRenderTargetModule.isWebGLCubeRenderTarget(target);
  }

  /** Whether a render target is a WebGL render target. */
  export function isWebGLRenderTarget(
    target: THREE.RenderTarget,
  ): target is THREE.WebGLRenderTarget {
    return isWebGLRenderTargetModule.isWebGLRenderTarget(target);
  }

  /** Whether a typed array holds 32-bit floats. */
  export function isFloat32Array(
    array: THREE.TypedArray,
  ): array is Float32Array {
    return isFloat32ArrayModule.isFloat32Array(array);
  }

  /** Whether a typed array holds unsigned 16-bit integers. */
  export function isUint16Array(array: THREE.TypedArray): array is Uint16Array {
    return isUint16ArrayModule.isUint16Array(array);
  }

  /**
   * Whether an object draws with materials: a mesh, line, point cloud or
   * sprite.
   */
  export function isDrawn(
    object: THREE.Object3D,
  ): object is THREE.Mesh | THREE.Line | THREE.Points | THREE.Sprite {
    return isDrawnModule.isDrawn(object);
  }

  /** Whether a scene background is a colour rather than a texture. */
  export function isColor(
    value: THREE.Color | THREE.Texture,
  ): value is THREE.Color {
    return isColorModule.isColor(value);
  }

  /** Whether a texture holds raw data. */
  export function isDataTexture(
    texture: THREE.Texture,
  ): texture is THREE.DataTexture {
    return isDataTextureModule.isDataTexture(texture);
  }

  /** Whether a texture is a layered raw-data texture. */
  export function isDataArrayTexture(
    texture: THREE.Texture,
  ): texture is THREE.DataArrayTexture {
    return isDataArrayTextureModule.isDataArrayTexture(texture);
  }

  /** Whether a texture is a volume raw-data texture. */
  export function isData3DTexture(
    texture: THREE.Texture,
  ): texture is THREE.Data3DTexture {
    return isData3DTextureModule.isData3DTexture(texture);
  }

  /** Whether a texture is a framebuffer copy. */
  export function isFramebufferTexture(
    texture: THREE.Texture,
  ): texture is THREE.FramebufferTexture {
    return isFramebufferTextureModule.isFramebufferTexture(texture);
  }

  /** Whether a texture is a depth texture. */
  export function isDepthTexture(
    texture: THREE.Texture,
  ): texture is THREE.DepthTexture {
    return isDepthTextureModule.isDepthTexture(texture);
  }

  /** Whether a texture is block-compressed. */
  export function isCompressedTexture(
    texture: THREE.Texture,
  ): texture is THREE.CompressedTexture {
    return isCompressedTextureModule.isCompressedTexture(texture);
  }

  /** Whether a texture is a layered block-compressed texture. */
  export function isCompressedArrayTexture(
    texture: THREE.Texture,
  ): texture is THREE.CompressedArrayTexture {
    return isCompressedArrayTextureModule.isCompressedArrayTexture(texture);
  }
}
