import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAreaLight,
  IAutoMovieLightBase,
  IAutoMovieLightShadow,
  IAutoMoviePointLight,
  IAutoMovieSpotLight,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSceneLighting } from "../../scene/lighting/AutoMovieRenderSceneLighting";
import { AREA_LIGHT } from "../light-kinds/AREA_LIGHT";
import { LIGHT_WINDOW_GLSL } from "../light-kinds/LIGHT_WINDOW_GLSL";
import { POINT_LIGHT } from "../light-kinds/POINT_LIGHT";
import { SPOT_LIGHT } from "../light-kinds/SPOT_LIGHT";
import { readLightKind } from "../light-kinds/readLightKind";
import { buildLight } from "./buildLight";
import { readShadowLightSource } from "./readShadowLightSource";
import { applySceneLightState } from "./applySceneLightState";
import { FittedSunShadow } from "./FittedSunShadow";

const base: IAutoMovieLightBase = {
  id: "key",
  color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
  transform: {
    translation: { x: 0, y: 3, z: 0 },
    // A quarter turn about +X points local -Z straight down.
    rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  },
  intensity: 4,
};

const shadow: IAutoMovieLightShadow = { mapSize: 1024, bias: -0.0005, normalBias: 0.02, near: 0.2, far: 25 };

describe("buildLight", (): void => {
  test("fixes an asymmetric camera in world space while preserving the parent's aim and reset", (): void => {
    const directional: IAutoMovieLightShadow.IDirectional = {
      anchor: { x: 8, y: 2, z: 0 }, left: -2, right: 3, bottom: -1, top: 4,
    };
    const lamp = { ...base, type: "directional" as const, castShadow: true, shadow: { ...shadow, directional } };
    const sun: THREE.Light = buildLight(lamp);
    assert.ok(sun instanceof THREE.DirectionalLight);
    const parent: THREE.Group = new THREE.Group();
    parent.add(sun);
    const expected: THREE.OrthographicCamera = new THREE.OrthographicCamera(-2, 3, 4, -1, 0.2, 25);
    for (const turn of [0, Math.PI / 2, -0.7]) {
      parent.rotation.z = turn;
      parent.position.set(7, 9, turn);
      applySceneLightState(sun, lamp);
      parent.updateMatrixWorld(true);
      const start: THREE.Vector3 = sun.getWorldPosition(new THREE.Vector3());
      const aim: THREE.Vector3 = sun.target.getWorldPosition(new THREE.Vector3()).sub(start);
      assert.ok(start.distanceTo(new THREE.Vector3(8, 2, 0)) < 1e-12);
      assert.ok(aim.distanceTo(new THREE.Vector3(AutoMovieGeometryMath.sin(turn), -AutoMovieGeometryMath.cos(turn), 0)) < 1e-12);
      assert.ok(sun.shadow.camera.projectionMatrix.equals(expected.projectionMatrix));
    }
    // Without bounds its maps follow the camera, and it stands against its light.
    applySceneLightState(sun, { ...lamp, shadow });
    parent.updateMatrixWorld(true);
    assert.ok(sun.shadow instanceof FittedSunShadow);
    assert.ok(sun.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(-AutoMovieGeometryMath.sin(-0.7), AutoMovieGeometryMath.cos(-0.7), 0)) < 1e-12);
    applySceneLightState(sun, { ...lamp, castShadow: false, shadow });
    parent.updateMatrixWorld(true);
    assert.equal(sun.shadow instanceof FittedSunShadow, false);
    assert.deepEqual(sun.position.toArray(), [0, 3, 0]);
    assert.deepEqual([sun.shadow.camera.left, sun.shadow.camera.right], [-5, 5]);
    sun.dispose();
  });

  test("aims a directional or spot light along its own local -Z through a child target", (): void => {
    for (const built of [buildLight({ ...base, type: "directional" }), buildLight({ ...base, type: "spot", range: 9, coneAngle: 40 })]) {
      assert.ok(built instanceof THREE.DirectionalLight || built instanceof THREE.SpotLight);
      assert.equal(built.target.parent, built);
      assert.deepEqual(built.target.position.toArray(), [0, 0, -1]);
      built.updateMatrixWorld(true);
      const direction: THREE.Vector3 = new THREE.Vector3()
        .setFromMatrixPosition(built.target.matrixWorld)
        .sub(built.position);
      assert.ok(direction.distanceTo(new THREE.Vector3(0, -1, 0)) < 1e-12, `${direction.toArray()}`);
    }
  });

  test("copies the declared shadow onto a shadow-capable light and casts only when asked", (): void => {
    const lamp: THREE.Light = buildLight({ ...base, type: "point", range: 6, castShadow: true, shadow });
    assert.ok(lamp instanceof THREE.PointLight);
    assert.equal(lamp.castShadow, true);
    assert.deepEqual(lamp.shadow.mapSize.toArray(), [1024, 1024]);
    assert.deepEqual([lamp.shadow.bias, lamp.shadow.normalBias, lamp.shadow.camera.near, lamp.shadow.camera.far], [-0.0005, 0.02, 0.2, 25]);
    // The projection follows the near and far planes written.
    const fresh: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.2, 25);
    assert.ok(lamp.shadow.camera.projectionMatrix.equals(fresh.projectionMatrix));

    const sun: THREE.Light = buildLight({ ...base, type: "directional" });
    assert.equal(sun.castShadow, false);
    assert.ok(sun instanceof THREE.DirectionalLight);
    assert.deepEqual(sun.shadow.mapSize.toArray(), [512, 512]);
  });

  test("lets a panel cast through a black point light at its centre, which is no light of its own", (): void => {
    const panel: THREE.Light = buildLight({ ...base, type: "area", width: 2, height: 0.5, castShadow: true, shadow });
    const [caster] = panel.children;
    assert.ok(caster instanceof THREE.PointLight && caster.castShadow);
    // three.js draws a map of its own for no area light.
    assert.equal(panel.castShadow, false);
    assert.deepEqual([caster.intensity, caster.color.getHex(), caster.shadow.mapSize.x], [0, 0, 1024]);
    assert.equal(readLightKind(caster), null);
    assert.deepEqual(readShadowLightSource("panel", panel), { id: "panel", type: "area", castShadow: true });
    applySceneLightState(panel, { ...base, type: "area", width: 2, height: 0.5 });
    assert.equal(caster.castShadow, false);
    assert.equal(panel.children.length, 1);
  });

  test("builds a panel at its extent without a target and installs the area lookup tables once", (): void => {
    const first: THREE.Light = buildLight({ ...base, type: "area", width: 2, height: 0.5 });
    assert.ok(first instanceof THREE.RectAreaLight);
    assert.deepEqual([first.width, first.height, first.children.length], [2, 0.5, 0]);
    assert.equal("LTC_FLOAT_1" in THREE.UniformsLib, true);
    const table: unknown = Reflect.get(THREE.UniformsLib, "LTC_FLOAT_1");
    buildLight({ ...base, type: "area", width: 1, height: 1 });
    // A second panel reuses the installed tables instead of rebuilding them.
    assert.equal(Reflect.get(THREE.UniformsLib, "LTC_FLOAT_1"), table);
  });

  test("reconciles near-light 0.01 clamp against ideal inverse-square and panel photometry at 1/87 and 20x (#8814)", (): void => {
    // 1. Verify both installed Three surface attenuation and Render volumetric medium
    //    shaders enforce the same 0.01 inverse-square floor and dimensionless d/r window.
    const threeLightsChunk: string = THREE.ShaderChunk.lights_pars_begin;
    assert.ok(
      threeLightsChunk.includes(
        "1.0 / max( pow( lightDistance, decayExponent ), 0.01 )",
      ),
    );
    assert.ok(
      threeLightsChunk.includes(
        "pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) )",
      ),
    );
    assert.ok(POINT_LIGHT.medium.statements.includes("/ max(d2, 0.01)"));
    assert.ok(POINT_LIGHT.medium.statements.includes("window(sqrt(d2), uRange#)"));
    assert.ok(SPOT_LIGHT.medium.statements.includes("/ max(d2, 0.01)"));
    assert.ok(SPOT_LIGHT.medium.statements.includes("window(sqrt(d2), uRange#)"));
    assert.ok(LIGHT_WINDOW_GLSL.includes("if (r <= 0.0) return 1.0;"));
    assert.ok(
      LIGHT_WINDOW_GLSL.includes("1.0 - ratio * ratio * ratio * ratio"),
    );

    const MINIATURE: number = 1 / 87;
    const GIANT: number = 20;

    function frostbiteWindow(distance: number, range: number): number {
      if (range <= 0) return 1;
      const ratio: number = distance / range;
      const fade: number = Math.min(1, Math.max(0, 1 - ratio * ratio * ratio * ratio));
      return fade * fade;
    }

    function idealIlluminance(
      candela: number,
      distance: number,
      range: number,
    ): number {
      return (candela * frostbiteWindow(distance, range)) / (distance * distance);
    }

    function clampedRenderThreeIlluminance(
      light: THREE.PointLight | THREE.SpotLight,
      receiver: THREE.Vector3,
    ): number {
      light.updateMatrixWorld(true);
      const source: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
        light.matrixWorld,
      );
      const distance: number = source.distanceTo(receiver);
      const denom: number = Math.max(Math.pow(distance, light.decay), 0.01);
      return (light.intensity * frostbiteWindow(distance, light.distance)) / denom;
    }

    // 2. Point and spot lights with fixed candela, scaled world position and either
    //    unbounded (range = 0) or proportionally scaled finite range (d/r = 0.5).
    for (const finiteRangeFactor of [0, 2] as const) {
      for (const baseDistance of [1, 10] as const) {
        const makePoint = (scale: number): IAutoMoviePointLight => ({
          ...base,
          type: "point",
          intensity: 120,
          range: finiteRangeFactor === 0 ? 0 : baseDistance * finiteRangeFactor * scale,
          transform: {
            translation: { x: 0, y: baseDistance * scale, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        });
        const makeSpot = (scale: number): IAutoMovieSpotLight => ({
          ...base,
          type: "spot",
          intensity: 120,
          range: finiteRangeFactor === 0 ? 0 : baseDistance * finiteRangeFactor * scale,
          coneAngle: 30,
          innerConeAngle: 20,
          transform: {
            translation: { x: 0, y: baseDistance * scale, z: 0 },
            rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
            scale: { x: 1, y: 1, z: 1 },
          },
        });

        const receiver: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
        const pointRef = buildLight(makePoint(1)) as THREE.PointLight;
        const pointMini = buildLight(makePoint(1)) as THREE.PointLight;
        AutoMovieRenderSceneLighting.applyLightState(pointMini, makePoint(MINIATURE));
        const pointGiant = buildLight(makePoint(GIANT)) as THREE.PointLight;

        const spotRef = buildLight(makeSpot(1)) as THREE.SpotLight;
        const spotMini = buildLight(makeSpot(MINIATURE)) as THREE.SpotLight;
        const spotGiant = buildLight(makeSpot(GIANT)) as THREE.SpotLight;

        for (const [refLight, miniLight, giantLight] of [
          [pointRef, pointMini, pointGiant],
          [spotRef, spotMini, spotGiant],
        ] as const) {
          assert.equal(refLight.decay, 2);
          assert.equal(miniLight.decay, 2);
          assert.equal(giantLight.decay, 2);
          assert.equal(miniLight.intensity, refLight.intensity);
          assert.equal(giantLight.intensity, refLight.intensity);
          assert.equal(miniLight.distance, refLight.distance * MINIATURE);
          assert.equal(giantLight.distance, refLight.distance * GIANT);

          const eRefActual: number = clampedRenderThreeIlluminance(refLight, receiver);
          const eMiniActual: number = clampedRenderThreeIlluminance(miniLight, receiver);
          const eGiantActual: number = clampedRenderThreeIlluminance(giantLight, receiver);

          const eRefIdeal: number = idealIlluminance(
            refLight.intensity,
            baseDistance,
            refLight.distance,
          );
          const eMiniIdeal: number = idealIlluminance(
            miniLight.intensity,
            baseDistance * MINIATURE,
            miniLight.distance,
          );
          const eGiantIdeal: number = idealIlluminance(
            giantLight.intensity,
            baseDistance * GIANT,
            giantLight.distance,
          );

          // Ideal inverse-square ratios are 87^2 = 7,569 (miniature) and 1/400 (giant)
          // for both range = 0 and proportionally scaled finite range.
          assert.ok(Math.abs(eMiniIdeal / eRefIdeal - 7_569) < 1e-9);
          assert.ok(Math.abs(eGiantIdeal / eRefIdeal - 1 / 400) < 1e-12);

          // Actual Render/Three clamped behavior:
          // - At 1 m -> 1/87 m (< 0.1 m), denominator hits 0.01 floor -> ratio is 100, NOT 7,569.
          // - At 10 m -> 10/87 m (> 0.1 m), both avoid the 0.01 floor -> ratio matches ideal 7,569.
          // - At 20x (20 m or 200 m), both avoid the floor -> ratio matches ideal 1/400.
          const expectedMiniActualRatio: number =
            baseDistance === 1 ? 100 : 7_569;
          assert.ok(
            Math.abs(eMiniActual / eRefActual - expectedMiniActualRatio) < 1e-9,
            `d0=${baseDistance}, rangeFactor=${finiteRangeFactor}: got ${eMiniActual / eRefActual}`,
          );
          assert.ok(Math.abs(eGiantActual / eRefActual - 1 / 400) < 1e-12);
        }

        // Spot cone angles and medium uniforms preserve dimensionless cone cosines across scale.
        const spotRefVals = SPOT_LIGHT.medium.values(spotRef);
        const spotMiniVals = SPOT_LIGHT.medium.values(spotMini);
        const spotGiantVals = SPOT_LIGHT.medium.values(spotGiant);
        assert.equal(spotMiniVals.uCone, spotRefVals.uCone);
        assert.equal(spotGiantVals.uCone, spotRefVals.uCone);
        assert.equal(spotMiniVals.uInnerCone, spotRefVals.uInnerCone);
        assert.equal(spotGiantVals.uInnerCone, spotRefVals.uInnerCone);
        assert.equal(spotMiniVals.uRange, spotRef.distance * MINIATURE);
        assert.equal(spotGiantVals.uRange, spotRef.distance * GIANT);
        const pointMiniVals = POINT_LIGHT.medium.values(pointMini);
        assert.ok(pointMiniVals.uPosition instanceof THREE.Vector3);
        assert.ok(
          Math.abs(pointMiniVals.uPosition.y - baseDistance * MINIATURE) < 1e-12,
        );
        assert.equal(pointMiniVals.uRange, pointRef.distance * MINIATURE);
      }
    }

    // 3. Area panel lights retain luminance (cd/m^2) while scaling declared width, height
    //    and position by s; AREA_LIGHT reads width/height directly (ignoring transform.scale),
    //    keeping on-axis solid angle and irradiance invariant across 1, 1/87 and 20x.
    function onAxisPanelSolidAngle(
      width: number,
      height: number,
      distance: number,
    ): number {
      return (
        4 *
        Math.atan(
          (width * height) /
            (2 * distance * Math.sqrt(width * width + height * height + 4 * distance * distance)),
        )
      );
    }
    const basePanelWidth: number = 2;
    const basePanelHeight: number = 1;
    const basePanelDistance: number = 4;
    const baseSolidAngle: number = onAxisPanelSolidAngle(
      basePanelWidth,
      basePanelHeight,
      basePanelDistance,
    );
    for (const scale of [1, MINIATURE, GIANT] as const) {
      const panelDecl: IAutoMovieAreaLight = {
        ...base,
        type: "area",
        intensity: 50,
        width: basePanelWidth * scale,
        height: basePanelHeight * scale,
        transform: {
          translation: { x: 0, y: basePanelDistance * scale, z: 0 },
          rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          // Non-unit transform.scale is ignored by RectAreaLight and AREA_LIGHT.medium.
          scale: { x: 7, y: 7, z: 7 },
        },
      };
      const panel = buildLight(panelDecl) as THREE.RectAreaLight;
      panel.updateMatrixWorld(true);
      assert.equal(panel.intensity, 50);
      assert.equal(panel.width, basePanelWidth * scale);
      assert.equal(panel.height, basePanelHeight * scale);
      const panelVals = AREA_LIGHT.medium.values(panel);
      assert.ok(
        panelVals.uAcross instanceof THREE.Vector3 &&
          panelVals.uUp instanceof THREE.Vector3,
      );
      assert.ok(
        Math.abs(panelVals.uAcross.length() - (basePanelWidth * scale) / 2) <
          1e-12,
      );
      assert.ok(
        Math.abs(panelVals.uUp.length() - (basePanelHeight * scale) / 2) < 1e-12,
      );
      const scaledSolidAngle: number = onAxisPanelSolidAngle(
        panel.width,
        panel.height,
        panel.position.y,
      );
      assert.ok(Math.abs(scaledSolidAngle / baseSolidAngle - 1) < 1e-12);
    }
  });
});
