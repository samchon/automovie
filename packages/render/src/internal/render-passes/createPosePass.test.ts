import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
  IAutoMovieModel,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { bakeFormationClip } from "../formation-instancing/bakeFormationClip";
import { bindFormationClip } from "../formation-instancing/bindFormationClip";
import { createFormationClipLiteral } from "../test/render/createFormationClipLiteral";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { stageOne } from "../test/render/stageOne";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { POSE_OVERLAY_NAME } from "../render-modes/POSE_OVERLAY_NAME";
import { readRequestSettings } from "../inspection-identity/readRequestSettings";
import { writeRequestSettings } from "../inspection-identity/writeRequestSettings";
import type { ILandmarkFigure } from "../render-modes/ILandmarkFigure";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { bindRigPlaces } from "../skeletal-pose/bindRigPlaces";
import type { ILandmarkFrame } from "../render-modes/ILandmarkFrame";
import { listBoneEnds } from "../render-modes/listBoneEnds";
import { placeLandmarks } from "../render-modes/placeLandmarks";
import { POSE_PASS } from "./POSE_PASS";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { createPosePass } from "./createPosePass";
import { listRenderPasses } from "./listRenderPasses";
import { settleRequestPass } from "./settleRequestPass";

/** Two joints of a neck, the point between them and one as far beyond. */
const NECK: IAutoMovieLandmarkSet = {
  id: "neck-4",
  label: "Neck",
  points: [
    { id: "withers", source: [{ type: "joint", joint: "withers", weight: 1 }] },
    { id: "poll", source: [{ type: "joint", joint: "poll", weight: 1 }] },
    {
      id: "middle",
      source: [
        { type: "joint", joint: "withers", weight: 0.5 },
        { type: "joint", joint: "poll", weight: 0.5 },
      ],
    },
    {
      id: "beyond",
      source: [
        { type: "joint", joint: "poll", weight: 2 },
        { type: "joint", joint: "withers", weight: -1 },
      ],
    },
    {
      id: "ear",
      source: [
        { type: "joint", joint: "poll", offset: { x: 0, y: 0, z: 0.5 }, weight: 1 },
      ],
    },
    { id: "tail", source: [{ type: "joint", joint: "dock", weight: 1 }] },
  ],
  layers: [
    [{ type: "line", from: "withers", to: "poll", width: 2, color: [1, 0, 0] }],
    [{ type: "disc", at: "poll", radius: 3, color: [0, 1, 0] }],
  ],
};

/** A skinned body whose bones stand at the given heights. */
function body(name: string, heights: Readonly<Record<string, number>>): THREE.SkinnedMesh {
  const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const corners: number = geometry.getAttribute("position").count;
  geometry.setAttribute(
    "skinIndex",
    new THREE.BufferAttribute(new Uint16Array(corners * 4), 4),
  );
  geometry.setAttribute(
    "skinWeight",
    new THREE.BufferAttribute(
      Float32Array.from({ length: corners * 4 }, (_: unknown, at: number): number =>
        at % 4 === 0 ? 1 : 0,
      ),
      4,
    ),
  );
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(
    geometry,
    new THREE.MeshBasicMaterial(),
  );
  mesh.name = name;
  const bones: THREE.Bone[] = Object.entries(heights).map(
    ([bone, y]: [string, number]): THREE.Bone => {
      const made: THREE.Bone = new THREE.Bone();
      made.name = bone;
      made.position.y = y;
      return made;
    },
  );
  mesh.add(...bones);
  mesh.bind(new THREE.Skeleton(bones));
  return mesh;
}

/** A frame that shows ten metres of height on 100 pixels, seen along -Z. */
function frame(...objects: THREE.Object3D[]): ILandmarkFrame {
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(...objects);
  scene.updateMatrixWorld(true);
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-5, 5, 5, -5, 1, 20);
  camera.position.z = 10;
  camera.updateMatrixWorld(true);
  return { renderer: undefined as never, scene, camera, width: 100, height: 100 };
}

function supply(
  set: IAutoMovieLandmarkSet,
  ...figures: string[]
): IAutoMovieRenderLandmarkSupply {
  return { set, figures };
}

function height(figure: ILandmarkFigure, id: string): number | undefined {
  const y: number | undefined = figure.points.get(id)?.y;
  return y === undefined ? undefined : Math.round(y * 1e6) / 1e6;
}

describe("createPosePass", (): void => {
  test("offers a subject's set beside the segments, in the place of the built-in pass", (): void => {
    const pass: IAutoMovieRenderPass = createPosePass([supply(NECK, "horse")]);
    const passes: readonly IAutoMovieRenderPass[] = listRenderPasses([pass]);
    assert.equal(passes.length, RENDER_PASSES.length);
    assert.equal(passes[RENDER_PASSES.indexOf(POSE_PASS)], pass);
    assert.equal(
      settleRequestPass({ shade: "pose", settings: {} }, [pass]).values.keypoints,
      "bone-segments",
    );
    assert.equal(
      settleRequestPass({ shade: "pose", settings: { pose: "neck-4" } }, [pass]).values.keypoints,
      "neck-4",
    );
    // A rig in the scene may state a set of that name, so the picture tells.
    assert.equal(
      settleRequestPass({ shade: "pose", settings: { pose: "neck-4" } }).values.keypoints,
      "neck-4",
    );
    // A pass that drops a value of the built-in one cannot stand for it.
    const poorer: IAutoMovieRenderPass = {
      ...pass,
      parameters: [{ ...pass.parameters[0] as IAutoMovieInspectionPass.IChoice, choices: [{ id: "neck-4", label: "" }] }],
    };
    assert.throws((): unknown => listRenderPasses([poorer]), /"pose" lacks a setting or a value/u);
  });

  test("keeps a set's name in a request until the subject is known", (): void => {
    const settings: Record<string, string> = readRequestSettings(
      (key: string): string | null => (key === "pose" ? "neck-4" : null),
      ["pose"],
    );
    assert.deepEqual(settings, { pose: "neck-4" });
    assert.deepEqual(writeRequestSettings(settings, ["pose"]), [["pose", "neck-4"]]);
    assert.throws(
      (): unknown => readRequestSettings((key: string): string | null => (key === "pose" ? "" : null), ["pose"]),
      /pose keypoints "" is not one of/u,
    );
  });

  test("places joints, their means and extensions, and leaves out what the body lacks", (): void => {
    const [horse, ...others]: ILandmarkFigure[] = placeLandmarks(
      frame(body("horse", { withers: 1, poll: 2 }), body("arm", { boom: 1 })),
      NECK.id,
      [supply(NECK, "horse")],
    );
    assert.equal(others.length, 0);
    assert.deepEqual(
      ["withers", "poll", "middle", "beyond", "ear", "tail"].map(
        (id: string): number | undefined => height(horse!, id),
      ),
      [40, 30, 35, 20, 30, undefined],
    );
  });

  test("finds the joints of a body without bones among its parts", (): void => {
    const arm: THREE.Group = new THREE.Group();
    arm.name = "arm";
    const base: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
    base.name = "withers";
    const boom: THREE.Mesh = base.clone();
    boom.name = "poll";
    boom.position.y = 3;
    arm.add(base);
    base.add(boom);
    const [figure]: ILandmarkFigure[] = placeLandmarks(frame(arm), NECK.id, [supply(NECK, "arm")]);
    assert.equal(height(figure!, "poll"), 20);
  });

  test("leaves out a point that lies deeper in a body than its cover", (): void => {
    // The wall's near face stands one metre in front of the joints.
    const wall: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 2), new THREE.MeshBasicMaterial());
    wall.name = "wall";
    function seen(cover: number | undefined): boolean {
      const set: IAutoMovieLandmarkSet = {
        ...NECK,
        points: NECK.points.map((point) => ({ ...point, ...(cover === undefined ? {} : { cover }) })),
      };
      const [horse]: ILandmarkFigure[] = placeLandmarks(
        frame(body("horse", { withers: 1, poll: 2 }), wall),
        set.id,
        [supply(set, "horse")],
      );
      return horse!.points.has("withers");
    }
    assert.deepEqual([undefined, 1.5, 0.5].map(seen), [true, true, false]);
  });

  test("reads surfaces the pass itself has hidden and tells which bodies it leaves out", (): void => {
    const horse: THREE.SkinnedMesh = body("horse", { withers: 1, poll: 2 });
    const arm: THREE.SkinnedMesh = body("arm", { boom: 1 });
    const person: THREE.SkinnedMesh = body("person", { head: 1 });
    const hidden: THREE.SkinnedMesh = body("spare", { boom: 1 });
    hidden.visible = false;
    const { scene }: ILandmarkFrame = frame(horse, arm, person, hidden);
    const pass: IAutoMovieRenderPass = createPosePass([supply(NECK, "horse", "arm")]);
    function undrawn(keypoints: string): ReturnType<NonNullable<IAutoMovieRenderPass["report"]>> {
      const values: IAutoMovieInspectionPass.IValues = { keypoints };
      const handle: IAutoMovieRenderModeHandle = pass.apply(scene, values);
      try {
        assert.equal(horse.visible, false);
        const told: Pick<IAutoMovieDrawResult, "landmarkSet" | "undrawn"> =
          pass.report!(scene, values);
        assert.equal(horse.visible, false);
        return told;
      } finally {
        handle.restore();
      }
    }
    assert.deepEqual(undrawn("neck-4"), { landmarkSet: NECK, undrawn: ["arm", "person"] });
    assert.deepEqual(undrawn("neck-9"), { undrawn: ["horse", "arm", "person"] });
    assert.deepEqual(undrawn("bone-segments"), {});
    assert.equal(horse.visible, true);
    assert.equal(hidden.visible, false);
  });

  test("names a crowd whose members the graphics card poses once, in every pose picture", (): void => {
    const crowd: THREE.Group = new THREE.Group();
    crowd.name = "population:march";
    for (const batch of ["near", "far"]) {
      const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial(),
        1,
      );
      mesh.name = batch;
      bindFormationClip(mesh, createFormationClipLiteral());
      crowd.add(mesh);
    }
    const { scene }: ILandmarkFrame = frame(crowd);
    const pass: IAutoMovieRenderPass = createPosePass();
    for (const keypoints of ["bone-segments", "neck-9"])
      assert.deepEqual(pass.report!(scene, { keypoints }), { undrawn: ["population:march"] });
  });

  test("draws bone segments for every visible member of a GPU-posed skinned crowd", (): void => {
    const built = buildSceneModel(createSkinnedTubeModel());
    built.object.updateMatrixWorld(true);
    const { staged, motion } = foldStagedTube();
    const baked = bakeFormationClip({
      built,
      parts: collectSceneMeshes(built.object),
      samples: 4,
      motions: [{ ...motion, name: "fold", shown: staged }],
    });
    assert.ok(baked.success && baked.value !== null);
    const clip = baked.value;
    try {
      const crowd: THREE.Group = new THREE.Group();
      crowd.name = "population:tubes";
      const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
      geometry.setAttribute("automoviePhase", new THREE.InstancedBufferAttribute(Float32Array.of(0, 0.5), 1));
      const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 2);
      mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, 0));
      mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(4, 0, 0));
      mesh.instanceMatrix.needsUpdate = true;
      bindFormationClip(mesh, clip);
      crowd.add(mesh);

      const { scene }: ILandmarkFrame = frame(crowd);
      const pass: IAutoMovieRenderPass = createPosePass();
      assert.deepEqual(pass.report!(scene, { keypoints: "bone-segments" }), {});
      assert.deepEqual(pass.report!(scene, { keypoints: "neck-9" }), { undrawn: ["population:tubes"] });

      const handle: IAutoMovieRenderModeHandle = pass.apply(scene, { keypoints: "bone-segments" });
      try {
        const overlay: THREE.Object3D | undefined = scene.getObjectByName(POSE_OVERLAY_NAME);
        assert.ok(overlay !== undefined);
        const segments = overlay.children.find((child): child is THREE.LineSegments => child instanceof THREE.LineSegments);
        assert.ok(segments !== undefined && segments.visible);
        assert.equal(segments.frustumCulled, false);
        assert.equal(segments.geometry.boundingSphere, null);
        // Two members, one bone edge each -> 4 segment vertices.
        assert.equal(segments.geometry.drawRange.count, 4);
        const pos = segments.geometry.getAttribute("position");
        assert.ok(Math.abs(pos.getX(0) - 0) < 1e-5 && Math.abs(pos.getX(2) - 4) < 1e-5);
      } finally {
        handle.restore();
      }
      geometry.dispose();
    } finally {
      for (const { texture } of clip.takes.values()) texture.dispose();
    }
  });

  test("draws bone segments for a built rigid articulated crowd prototype with attachedBone parts", (): void => {
    const motion = stageOne(
      {
        links: ["base", "boom"],
        joints: [
          {
            id: "hinge",
            parent: "base",
            child: "boom",
            frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "pitch",
                  motion: "turn",
                  direction: { x: 0, y: 0, z: 1 },
                  range: null,
                  rest: 0,
                },
              ],
            },
          },
        ],
      },
      [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
    );
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(player.success);
    const rig = motion.bodies[0]!.rig;
    const crane: IAutoMovieModel = {
      id: "crane",
      name: null,
      origin: "generated",
      materials: [],
      body: null,
      asset: null,
      affordances: [],
      rig: {
        rig: rig.rig,
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      parts: [
        {
          id: "base-part",
          name: null,
          geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 1, depth: 0.5 } },
          material: null,
          attachedBone: "base",
          transform: null,
        },
        {
          id: "boom-part",
          name: null,
          geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 1, depth: 0.2 } },
          material: null,
          attachedBone: "boom",
          transform: null,
        },
      ],
    };
    const built = buildSceneModel(crane);
    built.object.updateMatrixWorld(true);
    const baked = bakeFormationClip({
      built,
      parts: collectSceneMeshes(built.object),
      samples: 4,
      motions: [
        {
          name: "idle",
          shown: { rig },
          motion,
          body: 0,
          interval: motion.interval,
          read: (second, side) => player.value.read({ second, side }).bodies[0]!,
        },
      ],
    });
    assert.ok(baked.success && baked.value !== null);
    const clip = baked.value;
    try {
      const crowd: THREE.Group = new THREE.Group();
      crowd.name = "population:cranes";
      const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
      const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 2);
      mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, 0));
      mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
      mesh.instanceMatrix.needsUpdate = true;
      bindFormationClip(mesh, clip);
      crowd.add(mesh);

      const { scene }: ILandmarkFrame = frame(crowd);
      const pass: IAutoMovieRenderPass = createPosePass();
      assert.deepEqual(pass.report!(scene, { keypoints: "bone-segments" }), {});

      const handle: IAutoMovieRenderModeHandle = pass.apply(scene, { keypoints: "bone-segments" });
      try {
        const overlay: THREE.Object3D | undefined = scene.getObjectByName(POSE_OVERLAY_NAME);
        assert.ok(overlay !== undefined);
        const segments = overlay.children.find((child): child is THREE.LineSegments => child instanceof THREE.LineSegments);
        assert.ok(segments !== undefined && segments.visible);
        assert.equal(segments.frustumCulled, false);
        assert.equal(segments.geometry.boundingSphere, null);
        // Two rigid articulated crane members, one base->boom bone segment each -> 4 segment vertices.
        assert.equal(segments.geometry.drawRange.count, 4);
        const pos = segments.geometry.getAttribute("position");
        assert.ok(Math.abs(pos.getX(0) - 0) < 1e-5 && Math.abs(pos.getY(0) - 0) < 1e-5);
        assert.ok(Math.abs(pos.getX(1) - 0) < 1e-5 && Math.abs(pos.getY(1) - 1) < 1e-5);
        assert.ok(Math.abs(pos.getX(2) - 3) < 1e-5 && Math.abs(pos.getY(2) - 0) < 1e-5);
        assert.ok(Math.abs(pos.getX(3) - 3) < 1e-5 && Math.abs(pos.getY(3) - 1) < 1e-5);
      } finally {
        handle.restore();
      }
      geometry.dispose();
    } finally {
      for (const { texture } of clip.takes.values()) texture.dispose();
    }
  });

  test("draws the set that a rig states, where its links and sites stand in the motion", (): void => {
    const at = (y: number) => ({ position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    const boom: IRiggedObject = new THREE.Group();
    boom.name = "boom";
    const write: (frames: Float64Array) => void = bindRigPlaces(boom, {
      rig: { landmarks: [NECK], sites: [{ id: "poll", on: { type: "link", id: "jib", frame: at(1) } }] },
      links: [{ id: "withers", parent: -1 }, { id: "jib", parent: 0 }],
      sites: [{ id: "poll", link: 1, loose: -1 }],
    } as unknown as Parameters<typeof bindRigPlaces>[1]);
    const shown: ILandmarkFrame = frame(boom);
    function read(): readonly (number | undefined)[] {
      const [figure]: ILandmarkFigure[] = placeLandmarks(shown, NECK.id, []);
      return [height(figure!, "withers"), height(figure!, "poll")];
    }
    assert.deepEqual(read(), [undefined, undefined]);
    // The jib stands at 2 m, turned by a half about z, so its site lies 1 m below it.
    write(Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0));
    assert.deepEqual(read(), [50, 40]);
    const pass: IAutoMovieRenderPass = createPosePass();
    assert.deepEqual(pass.report!(shown.scene, { keypoints: NECK.id }), { landmarkSet: NECK });
    assert.deepEqual(pass.report!(shown.scene, { keypoints: "neck-9" }), { undrawn: ["boom"] });
    // The bones of a machine without a skeleton are the links of its rig.
    assert.deepEqual(
      listBoneEnds(shown.scene).map((ends) => ends()?.map(({ y }): number => y)),
      [[0, 2]],
    );
  });

  test("refuses a set that cannot be drawn as it says", (): void => {
    function make(change: Partial<IAutoMovieLandmarkSet>): () => unknown {
      return (): unknown => createPosePass([supply({ ...NECK, ...change }, "horse")]);
    }
    assert.throws(make({ id: "bone-segments" }), /can be named "bone-segments"/u);
    assert.throws(make({ points: [...NECK.points, NECK.points[0]!] }), /has two points "withers"/u);
    assert.throws(
      make({ points: [{ id: "withers", source: [] }] }),
      /weights of point "withers" that add up to 1, not 0/u,
    );
    assert.throws(
      make({ layers: [[{ type: "disc", at: "hoof", radius: 1, color: [1, 1, 1] }]] }),
      /draws a disc at no point "hoof"/u,
    );
    assert.throws(
      make({ layers: [[{ type: "line", from: "poll", to: "ear", width: 0, color: [1, 1, 1] }]] }),
      /needs a size above 0 of the line at "poll" to "ear", not 0/u,
    );
    assert.throws(make({ height: 0 }), /needs a picture height above 0, not 0/u);
  });

  test.each([10, 20])("packs %i bone segments into one draw without fitting an unused sphere", (count): void => {
    const root: THREE.Bone = new THREE.Bone();
    let parent: THREE.Bone = root;
    for (let i: number = 0; i < count; ++i) {
      const child: THREE.Bone = new THREE.Bone();
      child.position.set(0, 0.2, 0);
      parent.add(child);
      parent = child;
    }
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(root);
    scene.updateMatrixWorld(true);

    const handle: IAutoMovieRenderModeHandle = POSE_PASS.apply(scene, { keypoints: "bone-segments" });
    try {
      const overlay: THREE.Object3D | undefined = scene.getObjectByName(POSE_OVERLAY_NAME);
      assert.ok(overlay !== undefined);
      assert.equal(overlay.children.length, 1);
      const lines = overlay.children[0];
      assert.ok(lines instanceof THREE.LineSegments);
      assert.equal(lines.frustumCulled, false);
      assert.equal(lines.geometry.boundingSphere, null);
      assert.equal(lines.geometry.drawRange.count, 2 * count);
      const pos = lines.geometry.getAttribute("position") as THREE.BufferAttribute;
      assert.deepEqual(pos.updateRanges, [{ start: 0, count: 6 * count }]);
      for (let i: number = 0; i < count; ++i) {
        assert.equal(pos.getY(2 * i), Math.fround(i * 0.2));
        assert.equal(pos.getY(2 * i + 1), Math.fround((i + 1) * 0.2));
      }
    } finally {
      handle.restore();
    }
  });
});
