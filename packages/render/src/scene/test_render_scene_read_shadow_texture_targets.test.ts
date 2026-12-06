import type { IAutoMovieRenderTextureTarget } from "@automovie/interface";
import {
  AutoMovieRenderSceneShadow,
  type IAutoMovieRenderShadowTextureHost,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import type * as ThreeTypes from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Exercises retained CPU shadow target profiles and distinct prospective
 * factory bounds.
 *
 * Scenarios:
 *
 * 1. Empty and ambient scopes contrast directional/spot plans and the point plan's
 *    six square faces with a clamped X edge.
 * 2. Atlas viewport clamping keeps the VSM map and blur plans' own extent, format
 *    and depth companion; their byte arithmetic is the engine's.
 * 3. Hidden noncasting point storage stays reported while enabled casting point
 *    VSM refuses beside supported PCF and disabled policy.
 * 4. Matching retained products replace plans; changed extent, sample, mip, depth,
 *    color or face facts separate retained and prospective phases.
 * 5. Clearing active slots retains planned bounds; disabled policy with cleared
 *    slots reports no rows, and observation never disposes caller depth.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases describe the actual and prospective shadow targets, light policies, matching profiles and varied attachment storage.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that retained products replace only matching plans, differing profile fields keep actual and prospective phases distinct, and clearing the caller's slots changes observation without disposing their targets.
 * @evidence contracts/development/testing.md#independent-expectations Uses explicit face, format, extent, depth and policy expectations for directional, spot, variance and point cases, with targeted field differences and a zero-disposal expectation.
 */
export async function test_render_scene_read_shadow_texture_targets(): Promise<void> {
  const THREE: typeof import("three") = await import("three");
  const host: IAutoMovieRenderShadowTextureHost = {
    shadowMap: { enabled: true, type: THREE.PCFShadowMap },
    capabilities: { maxTextureSize: 512 },
  };
  TestValidator.equals(
    "an empty scope has no product",
    AutoMovieRenderSceneShadow.readTextureTargets("empty", host, new Map()),
    [],
  );
  TestValidator.equals(
    "ambient light invents no punctual target",
    AutoMovieRenderSceneShadow.readTextureTargets(
      "ambient",
      host,
      new Map([["ambient", new THREE.AmbientLight()]]),
    ),
    [],
  );
  const directional: ThreeTypes.DirectionalLight = new THREE.DirectionalLight();
  directional.castShadow = true;
  const spot: ThreeTypes.SpotLight = new THREE.SpotLight();
  spot.castShadow = true;
  const point: ThreeTypes.PointLight = new THREE.PointLight();
  point.castShadow = true;
  point.shadow.mapSize.set(1024, 128);
  const lights: Map<string, ThreeTypes.Light> = new Map<
    string,
    ThreeTypes.Light
  >([
    ["dir", directional],
    ["spot", spot],
    ["point", point],
  ]);
  const pcf: ReturnType<typeof AutoMovieRenderSceneShadow.readTextureTargets> =
    AutoMovieRenderSceneShadow.readTextureTargets("pcf", host, lights);
  TestValidator.equals(
    "all three PCF kinds require one map",
    pcf.map((row: IAutoMovieRenderTextureTarget): string[] => [
      row.shadow!.light,
      row.shadow!.role,
    ]),
    [
      ["dir", "map"],
      ["spot", "map"],
      ["point", "map"],
    ],
  );
  const cube: IAutoMovieRenderTextureTarget = pcf.find(
    (row: IAutoMovieRenderTextureTarget): boolean =>
      row.shadow!.light === "point",
  )!;
  TestValidator.equals(
    "the cube uses its clamped x-edge for six square faces",
    [cube.width, cube.height, cube.faces],
    [512, 512, 6],
  );
  directional.shadow.getFrameExtents().set(2, 3);
  directional.shadow.mapSize.set(4, 4);
  const smallHost: IAutoMovieRenderShadowTextureHost = {
    shadowMap: host.shadowMap,
    capabilities: { maxTextureSize: 5 },
  };
  const atlas: ReturnType<
    typeof AutoMovieRenderSceneShadow.readTextureTargets
  > = AutoMovieRenderSceneShadow.readTextureTargets(
    "atlas",
    smallHost,
    new Map([["dir", directional]]),
    { enabled: true, type: "vsm" },
  );
  TestValidator.equals(
    "atlas extents clamp viewports before multiplying",
    atlas.map(
      (
        row: IAutoMovieRenderTextureTarget,
      ): (
        | number
        | boolean
        | readonly (
            | "r16f"
            | "rgba8"
            | "rg16f"
            | "rgba16f"
            | "rgba32f"
            | undefined
          )[]
        | undefined
      )[] => [row.width, row.height, row.formats, row.depthTexture],
    ),
    [
      [4, 3, ["rg16f"], true],
      [4, 3, ["rg16f"], false],
    ],
  );
  TestValidator.predicate(
    "factory observation leaves requested map size intact",
    nclose(directional.shadow.mapSize.x, 4, 0) &&
      nclose(directional.shadow.mapSize.y, 4, 0),
  );
  const pointTarget: ThreeTypes.WebGLCubeRenderTarget =
    new THREE.WebGLCubeRenderTarget(512);
  const pointDepth: ThreeTypes.CubeDepthTexture = new THREE.CubeDepthTexture(
    512,
    THREE.UnsignedIntType,
  );
  TestValidator.equals(
    "native cube depth preserves its source's six face descriptors",
    pointDepth.images.map(
      (face: ThreeTypes.DepthTextureImageData): (number | undefined)[] => [
        face.width,
        face.height,
        face.depth,
      ],
    ),
    Array.from({ length: 6 }, (): number[] => [512, 512, 1]),
  );
  TestValidator.predicate(
    "cube image descriptors remain the actual texture source",
    pointDepth.source.data === pointDepth.image,
  );
  attachCubeDepth(pointTarget, pointDepth);
  let pointDepthDisposals: number = 0;
  pointDepth.addEventListener("dispose", (): number => ++pointDepthDisposals);
  point.shadow.map = pointTarget;
  TestValidator.equals(
    "a matching retained cube replaces its planned product",
    AutoMovieRenderSceneShadow.readTextureTargets("cube-matching", host, lights)
      .length,
    3,
  );
  point.visible = false;
  point.castShadow = false;
  const mixed: ReturnType<
    typeof AutoMovieRenderSceneShadow.readTextureTargets
  > = AutoMovieRenderSceneShadow.readTextureTargets("mixed", host, lights, {
    enabled: true,
    type: "vsm",
  });
  TestValidator.equals(
    "VSM active maps and blur plus the hidden retained cube coexist",
    mixed.length,
    5,
  );
  TestValidator.equals(
    "hidden noncasting cube facts remain actual",
    mixed.find(
      (row: IAutoMovieRenderTextureTarget): boolean =>
        row.shadow!.light === "point",
    )!.faces,
    6,
  );
  point.castShadow = true;
  TestValidator.predicate(
    "enabled casting point VSM refuses before returning a success profile",
    throwsError(
      (): ReturnType<typeof AutoMovieRenderSceneShadow.readTextureTargets> =>
        AutoMovieRenderSceneShadow.readTextureTargets("invalid", host, lights, {
          enabled: true,
          type: "vsm",
        }),
      "cannot cast a VSM shadow",
    ),
  );
  const disabled: ReturnType<
    typeof AutoMovieRenderSceneShadow.readTextureTargets
  > = AutoMovieRenderSceneShadow.readTextureTargets("disabled", host, lights, {
    enabled: false,
    type: "vsm",
  });
  TestValidator.equals(
    "disabled shadows retain only the existing map",
    disabled.length,
    1,
  );
  point.shadow.map = null;
  TestValidator.equals(
    "observing the retained cube preserves its depth owner",
    pointDepthDisposals,
    0,
  );
  pointDepth.dispose();
  pointTarget.dispose();
  TestValidator.equals(
    "the typed cube depth owner is explicitly disposed once",
    pointDepthDisposals,
    1,
  );
  TestValidator.equals(
    "disabled policy with cleared slots reports no retained or planned rows",
    AutoMovieRenderSceneShadow.readTextureTargets("released", host, lights, {
      enabled: false,
      type: "vsm",
    }),
    [],
  );
  host.shadowMap.type = THREE.VSMShadowMap;
  TestValidator.predicate(
    "native VSM fallback shares point refusal",
    throwsError(
      (): ReturnType<typeof AutoMovieRenderSceneShadow.readTextureTargets> =>
        AutoMovieRenderSceneShadow.readTextureTargets(
          "native-invalid",
          host,
          lights,
        ),
      "cannot cast a VSM shadow",
    ),
  );
  host.shadowMap.type = THREE.PCFShadowMap;
  const vsmMap: ThreeTypes.WebGLRenderTarget<
    ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
  > = new THREE.WebGLRenderTarget(512, 512, {
    format: THREE.RGFormat,
    type: THREE.HalfFloatType,
  });
  vsmMap.depthTexture = new THREE.DepthTexture(512, 512, THREE.FloatType);
  const vsmBlur: ThreeTypes.WebGLRenderTarget<
    ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
  > = new THREE.WebGLRenderTarget(512, 512, {
    format: THREE.RGFormat,
    type: THREE.HalfFloatType,
  });
  spot.shadow.map = vsmMap;
  spot.shadow.mapPass = vsmBlur;
  host.shadowMap.type = THREE.VSMShadowMap;
  TestValidator.equals(
    "matching retained native VSM products need no duplicate phases",
    AutoMovieRenderSceneShadow.readTextureTargets(
      "vsm-matching",
      host,
      new Map([["spot", spot]]),
    ).length,
    2,
  );
  spot.castShadow = false;
  TestValidator.equals(
    "a noncasting light preserves both retained VSM products",
    AutoMovieRenderSceneShadow.readTextureTargets(
      "vsm-retained",
      host,
      new Map([["spot", spot]]),
    ).length,
    2,
  );
  vsmMap.depthTexture.dispose();
  vsmMap.dispose();
  vsmBlur.dispose();
  spot.shadow.map = null;
  spot.shadow.mapPass = null;
  host.shadowMap.type = THREE.PCFShadowMap;
  const matchedLight: ThreeTypes.DirectionalLight =
    new THREE.DirectionalLight();
  matchedLight.castShadow = true;
  function makeTarget(): ThreeTypes.WebGLRenderTarget {
    const target: ThreeTypes.WebGLRenderTarget<
      ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
    > = new THREE.WebGLRenderTarget(512, 512);
    target.depthTexture = new THREE.DepthTexture(
      512,
      512,
      THREE.UnsignedIntType,
    );
    return target;
  }
  const matched: ThreeTypes.WebGLRenderTarget<
    ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
  > = makeTarget();
  matchedLight.shadow.map = matched;
  let disposals: number = 0;
  matched.addEventListener("dispose", (): number => ++disposals);
  const matching: ReturnType<
    typeof AutoMovieRenderSceneShadow.readTextureTargets
  > = AutoMovieRenderSceneShadow.readTextureTargets(
    "matching",
    host,
    new Map([["dir", matchedLight]]),
  );
  TestValidator.equals(
    "matching retained product does not add a duplicate plan",
    matching.length,
    1,
  );
  TestValidator.equals("observation disposes no caller product", disposals, 0);
  TestValidator.equals(
    "active slot retirement preserves a planned first-allocation bound",
    ((): number => {
      matchedLight.shadow.map = null;
      return AutoMovieRenderSceneShadow.readTextureTargets(
        "retired",
        host,
        new Map([["dir", matchedLight]]),
      ).length;
    })(),
    1,
  );
  matched.depthTexture!.dispose();
  matched.dispose();
  const changes: ((target: ThreeTypes.WebGLRenderTarget) => void)[] = [
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => target.setSize(256, 512),
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => target.setSize(512, 256),
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.samples = 4;
    },
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.texture.generateMipmaps = true;
    },
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.depthTexture!.type = THREE.UnsignedShortType;
    },
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.depthTexture!.dispose();
      target.depthTexture = null;
    },
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.textures.push(new THREE.Texture());
    },
    (
      target: ThreeTypes.WebGLRenderTarget<
        ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
      >,
    ): void => {
      target.texture.type = THREE.HalfFloatType;
    },
  ];
  for (const change of changes) {
    const target: ThreeTypes.WebGLRenderTarget<
      ThreeTypes.Texture<unknown, ThreeTypes.TextureEventMap>
    > = makeTarget();
    change(target);
    matchedLight.shadow.map = target;
    TestValidator.equals(
      "a changed allocation fact retains actual and planned phases",
      AutoMovieRenderSceneShadow.readTextureTargets(
        "changed",
        host,
        new Map([["dir", matchedLight]]),
      ).length,
      2,
    );
    target.depthTexture?.dispose();
    target.dispose();
  }
  const differentFaces: ThreeTypes.WebGLCubeRenderTarget =
    new THREE.WebGLCubeRenderTarget(512);
  const differentDepth: ThreeTypes.CubeDepthTexture =
    new THREE.CubeDepthTexture(512, THREE.UnsignedIntType);
  attachCubeDepth(differentFaces, differentDepth);
  let differentDepthDisposals: number = 0;
  differentDepth.addEventListener(
    "dispose",
    (): number => ++differentDepthDisposals,
  );
  matchedLight.shadow.map = differentFaces;
  TestValidator.equals(
    "a different face population remains separate from the 2D plan",
    AutoMovieRenderSceneShadow.readTextureTargets(
      "faces",
      host,
      new Map([["dir", matchedLight]]),
    ).length,
    2,
  );
  TestValidator.equals(
    "a mismatched factory profile still preserves caller depth",
    differentDepthDisposals,
    0,
  );
  differentDepth.dispose();
  differentFaces.dispose();
  matchedLight.shadow.map = null;
  TestValidator.equals(
    "the mismatched cube's typed depth owner retires once",
    differentDepthDisposals,
    1,
  );
  matchedLight.castShadow = false;
  TestValidator.equals(
    "a noncasting absent slot has no planned factory",
    AutoMovieRenderSceneShadow.readTextureTargets(
      "noncasting",
      host,
      new Map([["dir", matchedLight]]),
    ),
    [],
  );
}

/**
 * Give a point light's cube shadow target its cube depth, as three's own shadow
 * map does.
 *
 * Three 0.187.0 assigns exactly this on its point-light shadow path:
 * src/renderers/webgl/WebGLShadowMap.js line 249, `shadow.map.depthTexture =
 * new CubeDepthTexture( _shadowMapSize.x, UnsignedIntType );`.
 *
 * The typings cannot express it. @types/three 0.187.0 core/RenderTarget.d.ts
 * lines 146-147 declare `depthTexture: DepthTexture | null` with the default
 * image generic, while textures/CubeDepthTexture.d.ts line 11 extends
 * `DepthTexture<CubeDepthTextureImageData>`, and the read-write `image`
 * accessor of textures/Texture.d.ts lines 211-212 makes that generic invariant,
 * so no cube depth is assignable to the slot.
 *
 * This test mirrors the runtime assignment the declarations reject, and the
 * cast below exists only for that one expression.
 */
function attachCubeDepth(
  target: ThreeTypes.WebGLCubeRenderTarget,
  depth: ThreeTypes.CubeDepthTexture,
): void {
  target.depthTexture = depth as any;
}
