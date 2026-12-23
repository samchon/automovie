import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { readRequestSettings } from "../inspection-identity/readRequestSettings";
import { writeRequestSettings } from "../inspection-identity/writeRequestSettings";
import type { ILandmarkFigure } from "../render-modes/ILandmarkFigure";
import type { ILandmarkFrame } from "../render-modes/ILandmarkFrame";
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
  const y: number | undefined = figure.get(id)?.y;
  return y === undefined ? undefined : Math.round(y * 1e6) / 1e6;
}

describe("createPosePass", (): void => {
  test("offers a subject's set beside the built-in ones, in the place of the built-in pass", (): void => {
    const pass: IAutoMovieRenderPass = createPosePass([supply(NECK, "horse")]);
    const passes: readonly IAutoMovieRenderPass[] = listRenderPasses([pass]);
    assert.equal(passes.length, RENDER_PASSES.length);
    assert.equal(passes[RENDER_PASSES.indexOf(POSE_PASS)], pass);
    assert.equal(
      settleRequestPass({ shade: "pose", settings: {} }, [pass]).values.keypoints,
      "coco18",
    );
    assert.equal(
      settleRequestPass({ shade: "pose", settings: { pose: "neck-4" } }, [pass]).values.keypoints,
      "neck-4",
    );
    assert.throws(
      (): unknown => settleRequestPass({ shade: "pose", settings: { pose: "neck-4" } }),
      /"neck-4" is not one of/u,
    );
    // A pass that drops a value of the built-in one cannot stand for it.
    const poorer: IAutoMovieRenderPass = {
      ...pass,
      parameters: [{ ...pass.parameters[0] as IAutoMovieInspectionPass.IChoice, choices: [{ id: "coco18", label: "" }] }],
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
      supply(NECK, "horse"),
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
    const [figure]: ILandmarkFigure[] = placeLandmarks(frame(arm), supply(NECK, "arm"));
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
        supply(set, "horse"),
      );
      return horse!.has("withers");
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
    assert.deepEqual(undrawn("coco18"), { undrawn: ["horse", "arm"] });
    assert.deepEqual(undrawn("bone-segments"), {});
    assert.equal(horse.visible, true);
    assert.equal(hidden.visible, false);
  });

  test("refuses a set that cannot be drawn as it says", (): void => {
    function make(change: Partial<IAutoMovieLandmarkSet>): () => unknown {
      return (): unknown => createPosePass([supply({ ...NECK, ...change }, "horse")]);
    }
    assert.throws(make({ id: "coco18" }), /Two landmark sets of the pose pass are named "coco18"/u);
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
});
