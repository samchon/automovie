import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedRig,
  IAutoMovieStagedBody,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";

import { SDK_MISS } from "../../fixtures/e2e-template-sdk/internal/SDK_MISS";
import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkWalk } from "../../fixtures/e2e-template-sdk/internal/sdkWalk";
import { drawPlayed } from "../../internal/export/drawPlayed";
import type { IExportPlay } from "./IExportPlay";
import { exportPolygonMesh } from "./exportPolygonMesh";
import { prepareExportPlay } from "./prepareExportPlay";
import { readPolygonFigure } from "./readPolygonFigure";

/** Walk a person of one stated measure with every rigid part attached. */
export function createExportWalker(
  compiler: AutoMovieCompiler,
  recipient: string,
): IExportPlay {
  const subject: string = "walker";
  const human: IAutoMovieHumanInput = {
    ...sdkBody(subject),
    parameters: {
      body: { anatomy: { sex: "male" } },
      head: { face: { intercanthalWidth: 36.7 } },
    },
  };
  const figure: readPolygonFigure.IFigure = readPolygonFigure(compiler, human);
  const take: sdkPlay.IPlayed = sdkPlay(
    "an edited person crosses",
    compiler,
    sdkStage(compiler, {
      id: "export-walker",
      end: sdkFrames.moment("crosses/end"),
      people: [{ human, at: { x: 0, z: 0 } }],
      statements: [
        sdkWalk({
          id: "crosses",
          person: subject,
          from: sdkFrames.moment("start"),
          at: { x: 0, z: 0 },
          metres: 2,
          steps: 4,
          seconds: 0.6,
          within: SDK_MISS,
        }),
      ],
    }),
  );
  const mesh: IAutoMovieMesh = exportPolygonMesh(figure.rig, figure.parts);
  const model: IAutoMovieModel = {
    id: subject,
    name: null,
    origin: "generated",
    rig: figure.rig,
    body: null,
    asset: null,
    materials: [],
    parts: [
      {
        id: "body",
        name: null,
        attachedBone: null,
        material: null,
        transform: null,
        geometry: { type: "mesh", mesh },
      },
    ],
  };
  const number: number = take.motion.bodies.findIndex(
    ({ id }: IAutoMovieStagedBody): boolean => id === subject,
  );
  const { rig } = take.motion.bodies[number]!;
  const place: (frames: Float64Array) => number[] = carryMesh(
    mesh,
    rig,
    figure.rig.root.position,
  );
  // The links come from the motion itself, apart from the drawn model and the recipient's binding.
  return prepareExportPlay(
    "walking person",
    drawPlayed({ played: take, body: subject, model }),
    recipient,
    (seconds: number): number[] => {
      const sample: IAutoMovieStagedSampleBody = take.read(seconds, seconds >= take.motion.interval.end ? "left" : "right").bodies[number]!;
      assert.ok(sample.type === "present");
      return place(sample.frames);
    },
  );
}

/**
 * Carry every vertex of a rigid skin by its link.
 *
 * @param root Where the root link is while the skin is at rest.
 * @returns What gives the world coordinates of all vertices for the frames of the links.
 */
function carryMesh(
  { positions, skin }: IAutoMovieMesh,
  rig: IAutoMovieResolvedRig,
  root: IAutoMovieVector3,
): (
  frames: Float64Array,
) => number[] {
  assert.ok(skin);
  const rest = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    want: {},
    pose: {
      body: 0,
      root: { position: root, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: Float64Array.from(
        rig.coordinates,
        (coordinate): number => coordinate.rest,
      ),
      velocity: null,
      rates: null,
    },
  });
  if (!rest.success) assert.fail(JSON.stringify(rest.errors));
  const links: readonly number[] = skin.joints.map((joint): number => {
    const link: number = rig.links.findIndex(({ id }): boolean => id === joint);
    assert.ok(link >= 0, `The rig has no link ${joint}.`);
    return link;
  });
  const inverse: readonly THREE.Matrix4[] = links.map((link): THREE.Matrix4 =>
    linkFrame(rest.value.frames, link).invert(),
  );
  const width: number = skin.boneIndices.length / (positions.length / 3);
  return (frames: Float64Array): number[] => {
    const carried: readonly THREE.Matrix4[] = links.map(
      (link, joint): THREE.Matrix4 =>
        linkFrame(frames, link).multiply(inverse[joint]!),
    );
    const vertices: number[] = [];
    const point: THREE.Vector3 = new THREE.Vector3();
    for (let vertex: number = 0; vertex < positions.length / 3; ++vertex) {
      point.fromArray(positions, 3 * vertex).applyMatrix4(
        carried[skin.boneIndices[width * vertex]!]!,
      );
      vertices.push(point.x, point.y, point.z);
    }
    return vertices;
  };
}

function linkFrame(frames: Float64Array, link: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3().fromArray(frames, 7 * link),
    new THREE.Quaternion().fromArray(frames, 7 * link + 3),
    new THREE.Vector3(1, 1, 1),
  );
}
