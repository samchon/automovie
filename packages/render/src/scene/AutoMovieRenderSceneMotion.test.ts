import type { IAutoMovieLight, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderModelObject,
} from "../index";

describe("AutoMovieRenderSceneMotion", (): void => {
  test("viseme weights reach a VRM or imported model as its five mouth presets summed by weight", (): void => {
    function apply(
      expression: Parameters<
        typeof AutoMovieRenderSceneMotion.applyExpression
      >[1],
      visemes: Parameters<typeof AutoMovieRenderSceneMotion.applyExpression>[2],
    ): Map<string, number> {
      const values: Map<string, number> = new Map();
      AutoMovieRenderSceneMotion.applyExpression(
        {
          object: new THREE.Group(),
          bones: new Map(),
          parts: new Map(),
          expressionTargets: [
            {
              setExpressionValue: (name: string, weight: number): void => {
                values.set(name, weight);
              },
            },
          ],
        },
        expression,
        visemes,
      );
      return values;
    }

    const open: Map<string, number> = apply(null, { aa: 0.5, O: 0.5 });
    assert.equal(
      nclose(open.get("jawOpen") ?? NaN, 0.8, 1e-9) &&
        nclose(open.get("mouthFunnel") ?? NaN, 0.375, 1e-9),
      true,
      "aa and O sum to jawOpen 0.8 and mouthFunnel 0.375",
    );

    const closed: Map<string, number> = apply(null, { PP: 1 });
    assert.equal(
      (closed.get("jawOpen") ?? 0) === 0 &&
        (closed.get("mouthFunnel") ?? 0) === 0,
      true,
      "a bilabial sets no mouth channel",
    );

    const layered: Map<string, number> = apply(
      { preset: "surprised", intensity: 1, blendshapes: null },
      { aa: 0.25, sil: 0.75 },
    );
    assert.equal(
      nclose(layered.get("jawOpen") ?? NaN, 0.25, 1e-9) &&
        nclose(layered.get("browInnerUp") ?? NaN, 1, 1e-9),
      true,
      "the mouth replaces the jaw and keeps the authored brows",
    );
  });

  test("applyLightMotion writes each resolved light's state onto its three.js light", (): void => {
    const light: IAutoMovieLight = {
      id: "lamp",
      type: "point",
      transform: {
        translation: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
      intensity: 7,
      range: 12,
    };
    const target: THREE.PointLight = new THREE.PointLight();
    AutoMovieRenderSceneMotion.applyLightMotion(
      [light],
      [],
      0,
      (id: string): THREE.Light | undefined => id === "lamp" ? target : undefined,
    );
    assert.deepEqual(target.position.toArray(), [1, 2, 3], "position");
    assert.deepEqual(target.color.toArray(), [0.25, 0.5, 0.75], "color");
    assert.deepEqual(
      [target.intensity, target.distance],
      [7, 12],
      "intensity and range",
    );

    const other: THREE.PointLight = new THREE.PointLight();
    AutoMovieRenderSceneMotion.applyLightMotion(
      [light],
      [],
      0,
      (): THREE.Light | undefined => undefined,
    );
    assert.deepEqual(other.intensity, 1, "untouched");
  });

  test("createPhysicalPoseAdapter writes solved world frames onto a model's display bones as local poses", (): void => {
    const object: THREE.Group = new THREE.Group();
    const root: THREE.Bone = new THREE.Bone();
    const head: THREE.Bone = new THREE.Bone();
    const detail: THREE.Bone = new THREE.Bone();
    root.name = "display root";
    head.name = "display head";
    detail.name = "display jaw";
    detail.position.y = 0.1;
    object.add(root);
    root.add(head);
    head.add(detail);
    const model: IAutoMovieRenderModelObject = {
      object,
      bones: new Map([
        ["hips", root],
        ["head", head],
        ["jaw", detail],
      ]),
      parts: new Map(),
    };
    const apply: ReturnType<typeof AutoMovieRenderSceneMotion.createPhysicalPoseAdapter> =
      AutoMovieRenderSceneMotion.createPhysicalPoseAdapter(model);
    apply({
      hips: {
        position: { x: 1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
      head: {
        position: { x: 1, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    });
    const findings: string[] = [];
    if (
      head
        .getWorldPosition(new THREE.Vector3())
        .distanceTo(new THREE.Vector3(1, 1, 0)) > 1e-10 ||
      head
        .getWorldQuaternion(new THREE.Quaternion())
        .angleTo(new THREE.Quaternion()) > 1e-7
    )
      findings.push("absolute child pose was composed twice");
    if (
      detail
        .getWorldPosition(new THREE.Vector3())
        .distanceTo(new THREE.Vector3(1, 1.1, 0)) > 1e-10 ||
      detail.position.y !== 0.1
    )
      findings.push("unlisted detail pose changed");
    try {
      apply({
        absent: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      });
      findings.push("missing display bone was accepted");
    } catch {}
    const scaled: THREE.Group = new THREE.Group();
    const compensated: THREE.Bone = new THREE.Bone();
    scaled.scale.set(2, 1, 1);
    compensated.scale.set(0.5, 1, 1);
    scaled.add(compensated);
    const scaledModel: IAutoMovieRenderModelObject = {
      object: scaled,
      bones: new Map([["head", compensated]]),
      parts: new Map(),
    };
    let refused: boolean = false;
    try {
      AutoMovieRenderSceneMotion.createPhysicalPoseAdapter(scaledModel)({
        head: {
          position: { x: 1, y: 0, z: 0 },
          rotation: {
            x: 0,
            y: 0,
            z: Math.sin(Math.PI / 8),
            w: Math.cos(Math.PI / 8),
          },
        },
      });
    } catch {
      refused = true;
    }
    if (
      !refused ||
      compensated.position.length() !== 0 ||
      compensated.quaternion.angleTo(new THREE.Quaternion()) > 1e-12
    )
      findings.push(
        "compensated scaled ancestry was admitted or partially applied",
      );
    assert.deepEqual(findings, [], "physical display frame conversion");
  });

  test("checks expression channels, framing and occlusion for a signed exchange", (): void => {
    const geometry: BoxGeometry = new BoxGeometry(0.2, 0.2, 0.2);
    geometry.morphAttributes.position = [geometry.attributes.position!.clone()];
    const face: Mesh = new Mesh(geometry, new MeshBasicMaterial());
    face.updateMorphTargets();
    face.morphTargetDictionary = { BrowInnerUp: 0 };
    const object: Group = new Group();
    object.add(face);
    const model: IAutoMovieRenderModelObject = {
      object,
      bones: new Map(),
      parts: new Map(),
    };
    assert.deepEqual(
      AutoMovieRenderSceneMotion.expressionChannels(model, [
        "browInnerUp",
        "eyeSquintLeft",
      ]),
      { carried: ["browInnerUp"], missing: ["eyeSquintLeft"] },
      "a morph-only face reports its missing marker",
    );
    const sunk: IAutoMovieRenderModelObject = {
      ...model,
      expressionTargets: [{ setExpressionValue: (): void => undefined }],
    };
    assert.deepEqual(
      AutoMovieRenderSceneMotion.expressionChannels(sunk, [
        "eyeSquintLeft",
        "signerOnlyMarker",
      ]),
      { carried: ["eyeSquintLeft"], missing: ["signerOnlyMarker"] },
      "an expression sink receives ARKit names",
    );

    const camera: PerspectiveCamera = new PerspectiveCamera(40, 16 / 9, 0.1, 10);
    camera.position.set(0, 1.5, 3);
    camera.lookAt(0, 1.5, 0);
    camera.updateMatrixWorld(true);
    const points: IAutoMovieVector3[] = [
      { x: 0, y: 1.5, z: 0 },
      { x: 0, y: 1.5, z: 5 },
      { x: 4, y: 1.5, z: 0 },
    ];
    assert.deepEqual(
      AutoMovieRenderSceneMotion.framed(camera, points),
      [true, false, false],
      "only the hand in front of the lens is framed",
    );

    // A palm faces the camera; the other forearm crosses in front of its lower
    // half. Each pad lies on the palm's front face, 0.05 m toward the lens.
    const stage: Scene = new Scene();
    const palm: Mesh = new Mesh(
      new BoxGeometry(0.1, 0.2, 0.1),
      new MeshBasicMaterial(),
    );
    palm.position.set(0, 1.5, 0);
    const forearm: Mesh = new Mesh(
      new BoxGeometry(0.3, 0.06, 0.06),
      new MeshBasicMaterial(),
    );
    forearm.position.set(0, 1.45, 0.4);
    stage.add(palm, forearm);
    stage.updateMatrixWorld(true);
    const pads: IAutoMovieVector3[] = [
      { x: 0, y: 1.55, z: 0.05 },
      { x: 0, y: 1.45, z: 0.05 },
    ];
    assert.deepEqual(
      AutoMovieRenderSceneMotion.occluded(stage, camera, pads),
      [false, true],
      "the forearm hides only the pad behind it",
    );
    forearm.visible = false;
    assert.deepEqual(
      AutoMovieRenderSceneMotion.occluded(stage, camera, pads),
      [false, false],
      "hidden geometry hides nothing",
    );
  });
});
