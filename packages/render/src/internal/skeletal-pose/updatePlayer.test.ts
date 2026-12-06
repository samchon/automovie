import type {
  AutoMovieHumanoidBone,
  IAutoMovieExpression,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderViewerFrame } from "../../scene/IAutoMovieRenderViewerFrame";
import { createPlayer } from "./createPlayer";
import type { IPlayer } from "./IPlayer";
import { readPlayerExpression } from "./readPlayerExpression";
import { setPlayerMotion } from "./setPlayerMotion";
import { updatePlayer } from "./updatePlayer";

const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    {
      bone: "hips",
      parent: null,
      constraint: null,
      rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    },
  ],
};

const HAPPY: IAutoMovieExpression = { preset: "happy", intensity: 1, blendshapes: null };

/** An unrotated, unscaled root `x` metres along the x axis. */
function root(x: number): IAutoMovieTransform {
  return { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
}

/** A two-second motion moving the root linearly from `from` to `to` metres. */
function motion(id: string, from: number, to: number): IAutoMovieMotion {
  return {
    id,
    skeleton: "rig",
    duration: 2,
    loop: "none",
    keyframes: [
      { time: 0, pose: { skeleton: "rig", root: root(from), joints: [] }, expression: HAPPY, easing: "linear", bezier: null },
      { time: 2, pose: { skeleton: "rig", root: root(to), joints: [] }, expression: HAPPY, easing: "linear", bezier: null },
    ],
  };
}

interface IFixture {
  player: IPlayer;
  object: THREE.Group;
  frames: IAutoMovieRenderViewerFrame[];
}

function fixture(): IFixture {
  const object: THREE.Group = new THREE.Group();
  const hips: THREE.Bone = new THREE.Bone();
  object.add(hips);
  const frames: IAutoMovieRenderViewerFrame[] = [];
  const player: IPlayer = createPlayer(
    {
      object,
      bones: new Map<AutoMovieHumanoidBone, THREE.Object3D>([["hips", hips]]),
      parts: new Map(),
      afterAutoMovieFrame: (frame: IAutoMovieRenderViewerFrame): void => {
        frames.push(frame);
      },
    },
    SKELETON,
    motion("walk", 0, 2),
    undefined,
    false,
    undefined,
  );
  return { player, object, frames };
}

describe("updatePlayer", (): void => {
  test("places the sampled pose and reports each frame with the seconds since the last, never negative", (): void => {
    const { player, object, frames } = fixture();
    for (const t of [0, 1, 0.5]) updatePlayer(player, t);
    assert.deepEqual(
      frames.map((frame: IAutoMovieRenderViewerFrame): [number, number, number | undefined] => [
        frame.seconds,
        frame.deltaSeconds,
        frame.pose.root?.translation.x,
      ]),
      [
        [0, 0, 0],
        [1, 1, 1],
        [0.5, 0, 0.5],
      ],
    );
    assert.equal(object.position.x, 0.5);
    assert.deepEqual(frames[2]?.expression, HAPPY);
  });
});

describe("readPlayerExpression", (): void => {
  test("gives no expression before the first update and the sampled one after", (): void => {
    const { player } = fixture();
    assert.equal(readPlayerExpression(player), null);
    updatePlayer(player, 1);
    assert.deepEqual(readPlayerExpression(player), HAPPY);
  });
});

describe("setPlayerMotion", (): void => {
  test("samples the new motion from the next update on, keeping the update clock", (): void => {
    const { player, object, frames } = fixture();
    updatePlayer(player, 1);
    setPlayerMotion(player, motion("run", 4, 6));
    assert.equal(object.position.x, 1);
    updatePlayer(player, 1.5);
    // 1.5 s of 2 s from 4 m to 6 m.
    assert.deepEqual([object.position.x, frames[1]?.deltaSeconds], [5.5, 0.5]);
  });
});

describe("the player's read cursor", (): void => {
  /** A three-keyframe motion, so a read after the first second lands in segment 1. */
  function threeKeys(id: string): IAutoMovieMotion {
    const [first, last] = motion(id, 0, 2).keyframes;
    return { ...motion(id, 0, 2), keyframes: [first!, { ...first!, time: 1, pose: { skeleton: "rig", root: root(1), joints: [] } }, last!] };
  }

  test("starts fresh, follows frame-ordered reads and restarts with a new clip", (): void => {
    const { player } = fixture();
    assert.equal(player.cursor.segment, 0);
    setPlayerMotion(player, threeKeys("three"));
    updatePlayer(player, 1.5);
    assert.equal(player.cursor.segment, 1);
    setPlayerMotion(player, threeKeys("again"));
    assert.equal(player.cursor.segment, 0);
  });

  test("reads the same pose whatever segment the cursor holds", (): void => {
    const { player, object } = fixture();
    setPlayerMotion(player, threeKeys("three"));
    updatePlayer(player, 0.5);
    updatePlayer(player, 1.5);
    updatePlayer(player, 0.5);
    assert.equal(object.position.x, 0.5);
  });
});
