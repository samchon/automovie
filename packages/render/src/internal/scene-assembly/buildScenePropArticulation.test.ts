import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieModel,
  IAutoMovieNode,
  IAutoMoviePropSpec,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  type IAutoMovieRenderBuildPropArticulationProps,
  type IAutoMovieRenderBuiltPropArticulation,
  type IAutoMovieRenderModelObject,
} from "../../index";
import { Group, Object3D, Quaternion, Vector3 } from "three";

import { buildImportedModel } from "../skeletal-pose/buildImportedModel";
import { boxModel } from "../test/engine/boxModel";
import { throwsError } from "@automovie/config";
import { vclose } from "@automovie/config";

/**
 * A trailing parent declaration still carries its child, and the prop's
 * authored part keeps its staged placement when attached to that joint.
 *
 * Scenarios:
 *
 * 1. Lower the child before its parent in the input and resolve both on the
 *    placement's public clip paths. Preserve the part's model-local offset.
 * 2. A turn of the mounted joint moves its part from the preserved position.
 *    Restoring after a frame restores the parent and child transforms.
 * 3. A built model missing the claimed native part refuses by part id.
 *
 */
test("builds a prop's articulation", (): void => {
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const mount: IAutoMovieNode = {
    id: "mount",
    name: null,
    parent: null,
    kind: "group",
    transform: {
      ...identity,
      translation: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
    },
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
  const model: IAutoMovieModel = boxModel({ id: "panel" });
  const partId: string = model.parts[0]!.id;
  model.parts[0]!.transform = {
    ...identity,
    translation: { x: 2, y: 3, z: 4 },
  };
  const hinge: IAutoMovieNode = {
    ...mount,
    id: "hinge",
    parent: mount.id,
    transform: { ...identity, translation: { x: 0, y: 1, z: 0 } },
    mesh: partId,
  };
  const spec: IAutoMoviePropSpec = {
    node: model.id,
    model,
    articulation: {
      nodes: [hinge, mount],
      profile: { id: "pivot", name: "Pivot", drivers: [], limits: [] },
      binding: { profile: "pivot", boneMap: {} },
    },
  };
  const staged: Group = new Group();
  staged.position.set(10, 0, -2);
  const modelRoot: Group = new Group();
  const part: Object3D = new Object3D();
  part.position.set(2, 3, 4);
  modelRoot.add(part);
  staged.add(modelRoot);
  const built: IAutoMovieRenderModelObject = {
    object: modelRoot,
    bones: new Map(),
    parts: new Map([[partId, part]]),
  };
  const input: IAutoMovieRenderBuildPropArticulationProps = {
    scene: {
      id: "set",
      name: null,
      lights: [],
      cameras: [],
      nodes: [
        {
          id: "door",
          model: model.id,
          transform: {
            ...identity,
            translation: { x: 10, y: 0, z: -2 },
          },
          motion: null,
          pose: null,
        },
      ],
    },
    props: [spec],
    nodeObjects: new Map([["door", staged]]),
    modelObjects: new Map([["door", built]]),
  };
  const articulation: IAutoMovieRenderBuiltPropArticulation =
    AutoMovieRenderSceneLayout.buildPropArticulation(input);
  const attached: Object3D = articulation.joints.get("door/hinge")!;
  const parent: Object3D = articulation.joints.get("door/mount")!;
  assert.ok(
      parent.parent === staged &&
      attached.parent === parent &&
      part.parent === attached,
  );
  assert.ok(
      vclose(
        part.getWorldPosition(new Vector3()),
        { x: 12, y: 3, z: 2 },
        PLACEMENT_TOLERANCE,
      ),
  );

  parent.quaternion.identity();
  assert.ok(
    vclose(
      part.getWorldPosition(new Vector3()),
      { x: 10, y: 3, z: -6 },
      PLACEMENT_TOLERANCE,
    ),
  );
  attached.position.x = 7;
  attached.scale.set(2, 3, 4);
  articulation.restore();
  assert.ok(
      vclose(attached.position, { x: 0, y: 1, z: 0 }, PLACEMENT_TOLERANCE) &&
      vclose(attached.scale, { x: 1, y: 1, z: 1 }, PLACEMENT_TOLERANCE) &&
      vclose(
        part.getWorldPosition(new Vector3()),
        { x: 12, y: 3, z: 2 },
        PLACEMENT_TOLERANCE,
      ),
  );

  assert.ok(throwsError(
      (): IAutoMovieRenderBuiltPropArticulation =>
        AutoMovieRenderSceneLayout.buildPropArticulation({
          ...input,
          nodeObjects: new Map([["door", new Group()]]),
          modelObjects: new Map([["door", { ...built, parts: new Map() }]]),
        }),
      [`drives part "${partId}"`, "does not carry"],
    ),
  );
});

test("a joint carries a node of an imported model by its path, with what the node holds", (): void => {
  const file: Group = new Group();
  file.name = "box";
  const lid: Object3D = new Object3D();
  lid.name = "lid";
  lid.position.set(0, 1, 0);
  const knob: Object3D = new Object3D();
  knob.name = "knob";
  knob.position.set(1, 0, 0);
  lid.add(knob);
  file.add(lid);
  const built: IAutoMovieRenderModelObject = buildImportedModel({ object: file });
  const staged: Group = new Group();
  staged.add(built.object);
  const model: IAutoMovieModel = boxModel({ id: "chest" });
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const open = (mesh: string): IAutoMovieRenderBuiltPropArticulation =>
    AutoMovieRenderSceneLayout.buildPropArticulation({
      scene: {
        id: "set",
        name: null,
        lights: [],
        cameras: [],
        nodes: [{ id: "chest", model: model.id, transform: identity, motion: null, pose: null }],
      },
      props: [
        {
          node: model.id,
          model,
          articulation: {
            nodes: [
              {
                id: "hinge",
                name: null,
                parent: null,
                kind: "group",
                transform: { ...identity, translation: { x: -1, y: 1, z: 0 } },
                mesh,
                camera: null,
                light: null,
                skin: null,
              },
            ],
            profile: { id: "pivot", name: "Pivot", drivers: [], limits: [] },
            binding: { profile: "pivot", boneMap: {} },
          },
        },
      ],
      nodeObjects: new Map([["chest", staged]]),
      modelObjects: new Map([["chest", built]]),
    });
  assert.throws((): void => void open("box/ldi"), /nearest it carries: "box\/lid"/);
  const hinge: Object3D = open("box/lid").joints.get("chest/hinge")!;
  assert.ok(vclose(knob.getWorldPosition(new Vector3()), { x: 1, y: 1, z: 0 }, 1e-15));
  hinge.quaternion.copy(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2));
  assert.ok(vclose(knob.getWorldPosition(new Vector3()), { x: -1, y: 3, z: 0 }, 1e-15));
});

/** The test's half-turn matrix is diagonal and its offsets are exact integers. */
const PLACEMENT_TOLERANCE: number = 0;
