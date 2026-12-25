import { AutoMovieArchetypeDog, AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieExportFile,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieStaging,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import { AutoMovieRenderExport } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { SDK_MISS } from "../../fixtures/e2e-template-sdk/internal/SDK_MISS";
import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { exportSedan } from "../../fixtures/e2e-template-sdk/internal/exportSedan";
import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkCruise } from "../../fixtures/e2e-template-sdk/internal/sdkCruise";
import { sdkDrive } from "../../fixtures/e2e-template-sdk/internal/sdkDrive";
import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkTrot } from "../../fixtures/e2e-template-sdk/internal/sdkTrot";
import { sdkWalk } from "../../fixtures/e2e-template-sdk/internal/sdkWalk";
import { drawPlayed } from "../../internal/export/drawPlayed";
import { drawnModel } from "../../internal/export/drawnModel";
import { findExportedFrames } from "../../internal/export/findExportedFrames";
import { playedNodes } from "../../internal/export/playedNodes";
import { playedRadii } from "../../internal/export/playedRadii";
import { EXPORT_BOUND } from "./EXPORT_BOUND";
import { frameMiss } from "./frameMiss";
import { polygonModel } from "./polygonModel";
import { readPolygonFigure } from "./readPolygonFigure";

/**
 * Export a person who carries a cup, a trotting dog and a driving car by one call into one file,
 * and read it back with the loader of Three.js.
 *
 * 1. One clip moves all four, and each of its tracks has a key at every declared moment and at
 *    every beginning and end of a relation.
 * 2. At 1,000 random seconds, in no order, each link and rigid part stands where the staging has
 *    it, so that the farthest point that it carries is within the asked bound. A point of a skin
 *    lies between the places that its links give it, so it is within the bound too.
 * 3. The cup in the file stays at the hand in the file.
 */
export async function test_e2e_export_performance(): Promise<void> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const { take, subjects }: IScene = play(compiler);
    const { performance, times: moments }: drawPlayed.IDrawn = subjects[0]!;
    const { files, report } = await deliverExport(AutoMovieRenderExport.performance({
      ...performance,
      subjects: subjects.flatMap((played) => played.performance.subjects),
      format: "glb",
      recipient: `Three r${THREE.REVISION}`,
      request: { surfaceTolerance: EXPORT_BOUND },
    }));
    assert.equal(files.length, 1);
    const gltf: GLTF = await load(files[0]!);
    const [animation, ...more] = gltf.animations;
    assert.ok(animation && !more.length, "One clip moves everything.");
    assert.equal(animation.tracks.length, subjects.reduce((sum, { tracks }): number => sum + tracks, 0));
    for (const { name, times } of animation.tracks) {
      const keys: ReadonlySet<number> = new Set(times);
      for (const time of moments)
        assert.ok(keys.has(Math.fround(time)), `${name} has no key at ${time} s.`);
    }

    const bodies: readonly IBody[] = await Promise.all(subjects.map(async (played): Promise<IBody> => ({
      name: played.performance.subjects[0]!.body,
      played,
      radii: [...playedRadii(played).values()],
      nodes: await Promise.all(findExportedFrames(report, played).map((pointer): Promise<THREE.Object3D> =>
        gltf.parser.getDependency("node", Number(pointer.split("/").at(-1))))),
    })));
    const [hand, cup]: readonly THREE.Object3D[] = [["walker", "rightHand"], ["cup", null]].map(([name, frame]): THREE.Object3D => {
      const { played, nodes }: IBody = bodies.find((body): boolean => body.name === name)!;
      const node: THREE.Object3D | undefined = nodes[frame ? played.frames.indexOf(frame) : 0];
      assert.ok(node, `${name} has no ${frame}.`);
      return node;
    });
    const mixer: THREE.AnimationMixer = new THREE.AnimationMixer(gltf.scene);
    const action: THREE.AnimationAction = mixer.clipAction(animation).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    const worst: Map<string, number> = new Map();
    let held: THREE.Vector3 | null = null;
    for (const second of randomSeconds(take.motion.interval.end)) {
      action.reset().play();
      mixer.setTime(second);
      gltf.scene.updateMatrixWorld(true);
      for (const { name, played, radii, nodes } of bodies)
        for (const [i, placed] of playedNodes(played, played.read(second)).slice(1).entries()) {
          const miss: number = frameMiss(placed, nodes[i]!.matrixWorld, radii[i]!);
          assert.ok(miss <= EXPORT_BOUND, `${played.frames[i]} of ${name} is ${miss} m off at ${second} s.`);
          worst.set(name, Math.max(worst.get(name) ?? 0, miss));
        }
      const inHand: THREE.Vector3 = hand!.worldToLocal(cup!.getWorldPosition(new THREE.Vector3()));
      held ??= inHand;
      const slip: number = inHand.distanceTo(held);
      assert.ok(slip <= SDK_MISS, `The cup is ${slip} m beside its place in the hand at ${second} s.`);
    }
    console.log({ bytes: files[0]!.bytes.byteLength, tracks: animation.tracks.length, worst: Object.fromEntries(worst) });
  } finally {
    compiler.close();
  }
}

/** A played staging and the bodies of it that are written. */
interface IScene {
  readonly take: sdkPlay.IPlayed;
  readonly subjects: readonly drawPlayed.IDrawn[];
}

/** A body of the staging and what became of it in the file. */
interface IBody {
  readonly name: string;
  readonly played: drawPlayed.IDrawn;

  /** Metres from each frame to the farthest point that it carries. */
  readonly radii: readonly number[];

  /** The object that the loader made of each frame. */
  readonly nodes: readonly THREE.Object3D[];
}

/** Strides of the dog. The person has stopped before they are over. */
const STRIDES: number = 5;

/** Metres per second of the car, a walking pace. */
const DRIVES: number = 3;

/** Let a person walk with a cup in the hanging right hand, a dog trot and a car drive, side by side. */
function play(compiler: AutoMovieCompiler): IScene {
  const { beside, moment, on } = sdkFrames;
  const seconds: number = STRIDES * sdkTrot.STRIDE;
  const human: IAutoMovieHumanInput = sdkBody("walker");
  const cup: IAutoMovieModelDeclaration = AutoMovieArchetypeDrinkware.create({ id: "cup", kind: "cup", height: 0.09, diameter: 0.08 });
  const dog: IAutoMovieModelDeclaration = AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, id: "dog" }, 1);
  const car: IAutoMovieModelDeclaration = exportSedan();
  // The palm lies on the side of the upright cup with the fingers down.
  const carries: IAutoMovieStagingRelation = {
    type: "relation",
    id: "carries",
    during: { type: "interval", from: moment("start"), to: null },
    a: beside(on("walker", "rightPalm"), { y: 0.04 }),
    b: {
      type: "offset", from: on("cup"),
      by: { position: { x: 0, y: 0.045, z: 0 }, rotation: { x: 0.5, y: 0.5, z: -0.5, w: 0.5 } },
    },
    meet: "frames",
  };
  const staging: IAutoMovieStaging = sdkCruise(sdkStage(compiler, {
    id: "export-performance",
    end: moment("start", seconds),
    people: [{ human, at: { x: 0, z: 0 } }],
    things: [
      { model: cup, at: null },
      { model: dog, at: { x: 2, y: 0, z: 0 } },
      { id: "car", model: car, at: { x: 5, y: 0, z: 0 } },
    ],
    statements: [
      sdkWalk({
        id: "walks", person: "walker", from: moment("start"), at: { x: 0, z: 0 },
        metres: 1.25, steps: 4, seconds: 0.55, within: SDK_MISS,
      }),
      carries,
      sdkTrot.steps({ id: "trots", dog: "dog", strides: STRIDES }),
      ...sdkDrive(compiler, car, "car").rolls,
    ],
  }), [
    { body: "dog", speed: sdkTrot.SPEED, seconds },
    { body: "car", speed: DRIVES, seconds },
  ]);
  const take: sdkPlay.IPlayed = sdkPlay("a person, a cup, a dog and a car", compiler, staging);
  return {
    take,
    subjects: [
      drawPlayed({ played: take, body: "walker", model: polygonModel("walker", readPolygonFigure(compiler, human)) }),
      ...([["cup", cup], ["dog", dog], ["car", car]] as const).map(([body, declaration]): drawPlayed.IDrawn =>
        drawPlayed({ ...drawnModel(compiler, declaration), played: take, body })),
    ],
  };
}

function load({ bytes }: IAutoMovieExportFile): Promise<GLTF> {
  return new GLTFLoader().parseAsync(bytes.slice().buffer, "");
}

/** Draw 1,000 seconds evenly from `[0, end)` by the generator of Park and Miller, the same ones in every run. */
function randomSeconds(end: number): readonly number[] {
  let state: number = 7457;
  return Array.from({ length: 1000 }, (): number => {
    state = (state * 48271) % 2147483647;
    return (state / 2147483647) * end;
  });
}
