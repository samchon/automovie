import type { IAutoMovieRenderTextureSource } from "@automovie/interface";
import type * as ThreeTypes from "three";
import type { Texture, TextureEventMap, WebGLRenderTarget } from "three";

import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSceneTexture } from "../index";

describe("AutoMovieRenderSceneTexture", (): void => {
  test("exercises caller-owned CPU target attachment profiles separately from decoded-source facts", async (): Promise<void> => {
    const THREE: typeof import("three") = await import("three");
    const target: WebGLRenderTarget<Texture<unknown, TextureEventMap>> =
      new THREE.WebGLRenderTarget(4, 4, {
        count: 2,
        samples: 4,
        generateMipmaps: true,
      });
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target, "shot"),
      {
        owner: "view",
        transmissionScope: "shot",
        width: 4,
        height: 4,
        formats: ["rgba8", "rgba8"],
        mipmapped: true,
        samples: 4,
        depthBytesPerTexel: 4,
        depthTexture: false,
      },
      "actual attachment population",
    );
    target.textures[0].type = THREE.HalfFloatType;
    target.textures[1].type = THREE.FloatType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).formats,
      ["rgba16f", "rgba32f"],
      "actual component formats",
    );
    target.setSize(4.5, 3.75);
    assert.deepEqual(
      [
        AutoMovieRenderSceneTexture.readRenderTarget("view", target).width,
        AutoMovieRenderSceneTexture.readRenderTarget("view", target).height,
      ],
      [4, 3],
      "fractional target fields project to integer profile extents",
    );
    target.setSize(4, 4);
    target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedShortType);
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      2,
      "short depth",
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthTexture,
      true,
      "custom depth is a texture",
    );
    target.depthTexture.format = THREE.DepthStencilFormat;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      4,
      "resolved short stencil depth remains four bytes",
    );
    target.depthTexture.type = THREE.FloatType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      8,
      "resolved float stencil depth remains eight bytes",
    );
    target.depthTexture.format = THREE.DepthFormat;
    target.depthTexture.type = THREE.UnsignedShortType;
    target.stencilBuffer = true;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      4,
      "stencil upgrades short depth",
    );
    target.depthTexture.type = THREE.FloatType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      8,
      "float depth with stencil",
    );
    target.stencilBuffer = false;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      4,
      "float depth",
    );
    for (const type of [THREE.UnsignedIntType, THREE.UnsignedInt248Type]) {
      target.depthTexture.type = type;
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
        4,
        "integer depth",
      );
    }
    target.depthTexture.type = THREE.IntType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      null,
      "unsupported depth type",
    );
    target.depthTexture.type = THREE.UnsignedIntType;
    target.depthTexture.setValues({ format: THREE.RGBAFormat });
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      null,
      "unsupported depth channel format",
    );
    target.depthTexture.setValues({ format: THREE.DepthFormat });
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      4,
      "supported adjacent depth format",
    );
    for (const texture of target.textures) texture.generateMipmaps = false;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).mipmapped,
      false,
      "no generated target chain",
    );
    target.texture.mipmaps = [
      { width: 4, height: 4, data: new Uint8Array(64) },
      { width: 2, height: 2, data: new Uint8Array(16) },
    ];
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).mipmapped,
      true,
      "explicit target mip chain",
    );
    target.depthBuffer = false;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthBytesPerTexel,
      0,
      "absent depth",
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).depthTexture,
      false,
      "disabled depth texture is excluded from the target profile",
    );
    target.depth = 2;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).formats,
      [undefined, undefined],
      "volume target is not 2D",
    );
    const cube: import("three").WebGLCubeRenderTarget =
      new THREE.WebGLCubeRenderTarget(4);
    assert.deepEqual(
      [
        AutoMovieRenderSceneTexture.readRenderTarget("cube", cube).formats,
        AutoMovieRenderSceneTexture.readRenderTarget("cube", cube).faces,
      ],
      [["rgba8"], 6],
      "cube target retains its actual face population",
    );
    const rg: WebGLRenderTarget<Texture<unknown, TextureEventMap>> =
      new THREE.WebGLRenderTarget(4, 4, {
        format: THREE.RGFormat,
        type: THREE.HalfFloatType,
      });
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("rg", rg).formats,
      ["rg16f"],
      "native RG half attachment",
    );
    rg.texture.internalFormat = "RG16F";
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("rg", rg).formats,
      ["rg16f"],
      "explicit RG half attachment",
    );
    target.depth = 1;
    target.texture = new THREE.DataArrayTexture(new Uint8Array(64), 4, 4, 1);
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).formats,
      [undefined, undefined],
      "array target is not 2D",
    );
    target.texture = new THREE.Data3DTexture(new Uint8Array(64), 4, 4, 1);
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readRenderTarget("view", target).formats,
      [undefined, undefined],
      "3D target is not 2D",
    );
    cube.dispose();
    rg.dispose();
    target.dispose();
  });

  test("reads decoded source format, dimensions and upload state", async (): Promise<void> => {
    const THREE: typeof import("three") = await import("three");
    const texture: ThreeTypes.Texture = new THREE.DataTexture(
      new Uint8Array(64),
      4,
      4,
      THREE.RGBAFormat,
      THREE.UnsignedByteType,
    );
    for (const [type, format] of [
      [THREE.UnsignedByteType, "rgba8"],
      [THREE.HalfFloatType, "rgba16f"],
      [THREE.FloatType, "rgba32f"],
    ] as const) {
      texture.type = type;
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readSource("image", texture).format,
        format,
        "actual component representation",
      );
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readSource("image", texture).environmentBackgroundFormat,
        format,
        "RGBA background factory follows component type",
      );
    }
    for (const [internalFormat, format] of [
      ["RGBA8", "rgba8"],
      ["SRGB8_ALPHA8", "rgba8"],
      ["RGBA16F", "rgba16f"],
      ["RGBA32F", "rgba32f"],
    ] as const) {
      texture.internalFormat = internalFormat;
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readSource("image", texture).format,
        format,
        "explicit internal representation",
      );
    }
    texture.internalFormat = "RGB16F";
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      undefined,
      "unsupported internal format",
    );
    texture.internalFormat = null;
    texture.format = THREE.RedFormat;
    texture.type = THREE.HalfFloatType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      "r16f",
      "native single-channel half representation",
    );
    texture.internalFormat = "R16F";
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      "r16f",
      "explicit single-channel half representation",
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).environmentBackgroundFormat,
      "rgba16f",
      "half component expands red into native RGBA background",
    );
    texture.type = THREE.FloatType;
    assert.deepEqual(
      [
        AutoMovieRenderSceneTexture.readSource("image", texture).format,
        AutoMovieRenderSceneTexture.readSource("image", texture).environmentBackgroundFormat,
      ],
      ["r16f", "rgba32f"],
      "internal half storage does not replace float cube output",
    );
    texture.internalFormat = null;
    texture.type = THREE.FloatType;
    texture.format = THREE.RGFormat;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      undefined,
      "unreported RG float representation",
    );
    texture.format = THREE.RedFormat;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      undefined,
      "unreported R float representation",
    );
    texture.format = THREE.RGBAFormat;
    texture.type = THREE.IntType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).format,
      undefined,
      "unsupported component type",
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).environmentBackgroundFormat,
      undefined,
      "unsupported inherited cube component stays unknown",
    );
    texture.type = THREE.UnsignedByteType;
    for (const [colorSpace, expected] of [
      [THREE.SRGBColorSpace, "srgb"],
      [THREE.NoColorSpace, "linear"],
      [THREE.LinearSRGBColorSpace, "linear-environment"],
    ] as const) {
      texture.colorSpace = colorSpace;
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readSource("image", texture).colorSpace,
        expected,
        "the supplied color-space field projects its decoding policy",
      );
    }
    texture.colorSpace = "unsupported";
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).colorSpace,
      undefined,
      "unreported decoding",
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).environmentColorSpace,
      "srgb",
      "byte environment decoding",
    );
    texture.type = THREE.HalfFloatType;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).environmentColorSpace,
      "linear-environment",
      "float environment decoding",
    );
    texture.type = THREE.UnsignedByteType;
    for (const [minFilter, expectedMinFilter] of [
      [THREE.NearestFilter, "nearest"],
      [THREE.LinearFilter, "linear"],
      [THREE.NearestMipmapLinearFilter, "nearestMipmapLinear"],
      [THREE.LinearMipmapLinearFilter, "linearMipmapLinear"],
    ] as const) {
      texture.minFilter = minFilter;
      for (const [wrapS, expectedWrapS] of [
        [THREE.ClampToEdgeWrapping, "clamp"],
        [THREE.RepeatWrapping, "repeat"],
        [THREE.MirroredRepeatWrapping, "mirror"],
      ] as const)
        for (const [wrapT, expectedWrapT] of [
          [THREE.ClampToEdgeWrapping, "clamp"],
          [THREE.RepeatWrapping, "repeat"],
          [THREE.MirroredRepeatWrapping, "mirror"],
        ] as const) {
          texture.wrapS = wrapS;
          texture.wrapT = wrapT;
          for (const [magFilter, expectedMagFilter] of [
            [THREE.NearestFilter, "nearest"],
            [THREE.LinearFilter, "linear"],
          ] as const) {
            texture.magFilter = magFilter;
            const fact: IAutoMovieRenderTextureSource =
              AutoMovieRenderSceneTexture.readSource("image", texture);
            assert.deepEqual(
              fact.sampler,
              {
                wrapS: expectedWrapS,
                wrapT: expectedWrapT,
                minFilter: expectedMinFilter,
                magFilter: expectedMagFilter,
              },
              "every inherited sampler field retains its own authored value",
            );
            assert.deepEqual(
              [fact.width, fact.height],
              [4, 4],
              "decoded dimensions",
            );
            assert.deepEqual(
              [
                texture.wrapS,
                texture.wrapT,
                texture.minFilter,
                texture.magFilter,
              ],
              [wrapS, wrapT, minFilter, magFilter],
              "sampler observation does not change the source",
            );
          }
        }
    }
    for (const generate of [false, true])
      for (const filter of [
        THREE.NearestFilter,
        THREE.LinearFilter,
        THREE.NearestMipmapNearestFilter,
        THREE.NearestMipmapLinearFilter,
        THREE.LinearMipmapNearestFilter,
        THREE.LinearMipmapLinearFilter,
      ]) {
        texture.generateMipmaps = generate;
        texture.minFilter = filter;
        assert.deepEqual(
          AutoMovieRenderSceneTexture.readSource("image", texture).mipmapped,
          generate,
          "requested generation metadata is independent of filtering",
        );
      }
    texture.generateMipmaps = false;
    texture.mipmaps = [
      { width: 4, height: 4, data: new Uint8Array(64) },
      { width: 2, height: 2, data: new Uint8Array(16) },
    ];
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).explicitMipmaps,
      true,
      "explicit chain",
    );
    texture.minFilter = THREE.NearestMipmapNearestFilter;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", texture).sampler,
      undefined,
      "unreported filter",
    );
    texture.minFilter = THREE.NearestFilter;
    for (const image of [
      null,
      {},
      { width: 4 },
      { width: 0, height: 4 },
      { width: 4, height: 0 },
    ]) {
      texture.image = image;
      assert.equal(
        throwsError(
          (): IAutoMovieRenderTextureSource =>
            AutoMovieRenderSceneTexture.readSource("image", texture),
          "image",
        ),
        true,
        "invalid decoded extent",
      );
    }
    texture.dispose();
  });

  test("keeps layered and volume textures outside two-dimensional format admission", async (): Promise<void> => {
    const THREE: typeof import("three") = await import("three");
    const image: import("three").DataTexture = new THREE.DataTexture(
      new Uint8Array(64),
      4,
      4,
    );
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", image).format,
      "rgba8",
      "supported two-dimensional image",
    );
    for (const texture of [
      new THREE.DataArrayTexture(new Uint8Array(128), 4, 4, 2),
      new THREE.DataArrayTexture(new Uint8Array(64), 4, 4, 1),
      new THREE.Data3DTexture(new Uint8Array(128), 4, 4, 2),
      new THREE.Data3DTexture(new Uint8Array(64), 4, 4, 1),
      new THREE.CompressedArrayTexture([], 4, 4, 2, THREE.RGBA_S3TC_DXT5_Format),
      new THREE.CompressedArrayTexture([], 4, 4, 1, THREE.RGBA_S3TC_DXT5_Format),
    ]) {
      texture.internalFormat = "RGBA8";
      assert.deepEqual(
        AutoMovieRenderSceneTexture.readSource("layers", texture).format,
        undefined,
        "unsupported dimensional storage stays unknown",
      );
      texture.dispose();
    }
    const volumeImage: {
      data: Uint8Array<ArrayBuffer>;
      width: number;
      height: number;
      depth: number;
    } = { data: new Uint8Array(128), width: 4, height: 4, depth: 2 };
    image.image = volumeImage;
    assert.deepEqual(
      AutoMovieRenderSceneTexture.readSource("image", image).format,
      undefined,
      "a volume extent cannot masquerade as two-dimensional",
    );
    const target: WebGLRenderTarget<Texture<unknown, TextureEventMap>> =
      new THREE.WebGLRenderTarget(4, 4);
    const facts: IAutoMovieRenderTextureSource = AutoMovieRenderSceneTexture.readSource(
      "target",
      target.texture,
    );
    assert.deepEqual(
      [facts.width, facts.height, facts.format],
      [4, 4, undefined],
      "target attachment boundary",
    );
    const array: import("three").DataArrayTexture = new THREE.DataArrayTexture(
      new Uint8Array(64),
      4,
      4,
      1,
    );
    const before: string | undefined = AutoMovieRenderSceneTexture.readSource(
      "layers",
      array,
    ).uploadState;
    array.setValues({ wrapR: THREE.RepeatWrapping });
    assert.equal(
      AutoMovieRenderSceneTexture.readSource("layers", array).uploadState !== before,
      true,
      "native depth wrapping changes upload state",
    );
    target.dispose();
    array.dispose();
    image.dispose();
  });

  test("reads transmission-target facts from viewport and capability inputs", async (): Promise<void> => {
    const THREE: typeof import("three") = await import("three");
    const camera: import("three").PerspectiveCamera =
      new THREE.PerspectiveCamera();
    function facts(
      capabilities: string[],
      samples: number = 0,
    ): {
      getCurrentViewport: (
        target: InstanceType<typeof import("three").Vector4>,
      ) => import("three").Vector4;
      transmissionResolutionScale: number;
      capabilities: { samples: number };
      extensions: { has: (name: string) => boolean };
    } {
      return {
        getCurrentViewport: (
          target: InstanceType<typeof THREE.Vector4>,
        ): import("three").Vector4 => target.set(0, 0, 7, 5),
        transmissionResolutionScale: 0.5,
        capabilities: { samples },
        extensions: {
          has: (name: string): boolean => capabilities.includes(name),
        },
      };
    }
    function readTransmissionTarget(
      owner: string,
      transmissionScope: string,
      renderer: ReturnType<typeof facts>,
      camera: import("three").Camera,
    ): import("@automovie/interface").IAutoMovieRenderTextureTarget {
      return AutoMovieRenderSceneTexture.readTransmissionTarget({
        owner,
        transmissionScope,
        renderer,
        camera,
      });
    }

    assert.deepEqual(
      readTransmissionTarget("view", "shot", facts([]), camera),
      {
        owner: "view",
        transmissionScope: "shot",
        width: 3,
        height: 2,
        formats: ["rgba8"],
        mipmapped: true,
        samples: 4,
        depthBytesPerTexel: 4,
        depthTexture: false,
      },
      "byte capability fallback",
    );
    for (const capability of [
      "EXT_color_buffer_half_float",
      "EXT_color_buffer_float",
    ])
      assert.deepEqual(
        readTransmissionTarget("view", "shot", facts([capability], 8), camera)
          .formats,
        ["rgba16f"],
        "either half-float capability",
      );
    assert.deepEqual(
      readTransmissionTarget("view", "shot", facts([], 8), camera).samples,
      8,
      "actual requested sample population",
    );
    assert.deepEqual(
      readTransmissionTarget(
        "view",
        "shot",
        facts([]),
        Object.assign(camera, { viewport: undefined }),
      ).width,
      3,
      "an absent viewport uses renderer facts",
    );
    assert.deepEqual(
      readTransmissionTarget(
        "view",
        "shot",
        facts([]),
        Object.assign(camera, { viewport: { x: 1, y: 2, z: 12, w: 8 } }),
      ).width,
      6,
      "native structural viewport extent",
    );
    const cameraViewport: import("three").PerspectiveCamera & {
      viewport: import("three").Vector4;
    } = Object.assign(camera, { viewport: new THREE.Vector4(1, 2, 12, 8) });
    assert.deepEqual(
      [
        readTransmissionTarget("view", "shot", facts([]), cameraViewport).width,
        readTransmissionTarget("view", "shot", facts([]), cameraViewport).height,
      ],
      [6, 4],
      "camera viewport overrides the renderer",
    );
  });
});
