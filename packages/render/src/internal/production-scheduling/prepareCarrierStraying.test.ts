import type { IAutoMovieMotionInterval, IAutoMovieStagedMotion, IAutoMovieStagedSampleBody } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { stageOne } from "../test/render/stageOne";
import { prepareCarrierStraying } from "./prepareCarrierStraying";

/**
 * A raft at the origin with a boom whose axis stands one metre along x. The boom turns by
 * 45 degrees each second until 2 s and rests from then on, after a jump of `jump` degrees.
 */
function raft(jump: number = 0, exists?: IAutoMovieMotionInterval): IAutoMovieStagedMotion {
  return stageOne({
    links: ["raft", "boom"],
    joints: [{
      id: "boom", parent: "raft", child: "boom",
      frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
    }],
  }, [{ times: [0, 2, 4], coefficients: [0, 45, 0, 0, 90 + jump, 0, 0, 0] }], exists);
}

const BOUNDS = new THREE.Box3(new THREE.Vector3(-0.2, 0, -0.1), new THREE.Vector3(0.2, 1.8, 0.1));

/** Where the member stands at the start of each span, off the axis of the boom. */
const WORLD: THREE.Matrix4 = new THREE.Matrix4().makeRotationY(0.3).setPosition(2.5, 0.4, -0.8);

function ask(
  motion: IAutoMovieStagedMotion,
  link: string,
  start: number,
  end: number,
  body: string = "body",
): IAutoMovieRenderPopulationObject.ICarrier | undefined {
  return prepareCarrierStraying(motion)({ body, link, bounds: BOUNDS, world: WORLD, start, end });
}

/** What corners that are fixed to a link at the start do, read from the frames of the player. */
function observe(
  motion: IAutoMovieStagedMotion,
  link: string,
  start: number,
  end: number,
): IAutoMovieRenderPopulationObject.ICarrier {
  const { read } = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value;
  const number: number = motion.bodies[0]!.rig.links.findIndex(({ id }) => id === link);
  function frame(second: number, side: "left" | "right"): THREE.Matrix4 {
    const state: IAutoMovieStagedSampleBody = read({ second, side }).bodies[0]!;
    assert.equal(state.type, "present");
    return new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(state.frames, 7 * number),
      new THREE.Quaternion().fromArray(state.frames, 7 * number + 3),
      new THREE.Vector3(1, 1, 1),
    );
  }
  const rest: THREE.Matrix4 = frame(start, "right").invert();
  let straying: number = 0;
  let extent: number = 0;
  for (let i: number = 0; i < 8; ++i) {
    const corner = new THREE.Vector3(
      i & 1 ? BOUNDS.max.x : BOUNDS.min.x, i & 2 ? BOUNDS.max.y : BOUNDS.min.y, i & 4 ? BOUNDS.max.z : BOUNDS.min.z,
    ).applyMatrix4(WORLD).applyMatrix4(rest);
    const at = (second: number, side: "left" | "right"): THREE.Vector3 =>
      corner.clone().applyMatrix4(frame(second, side));
    const [first, last] = [at(start, "right"), at(end, "right")];
    extent = Math.max(extent, first.length(), last.length());
    for (let step: number = 0; step <= 200; ++step)
      for (const side of ["left", "right"] as const) {
        if (step === 0 && side === "left") continue;
        const share: number = step / 200;
        straying = Math.max(straying, at(start + share * (end - start), side)
          .distanceTo(first.clone().lerp(last, share)));
      }
  }
  return { straying, extent };
}

describe("prepareCarrierStraying", (): void => {
  test("bounds what a turning link carries, over knots and jumps", (): void => {
    for (const jump of [0, 30, -200]) {
      const motion: IAutoMovieStagedMotion = raft(jump);
      for (const [start, end] of [[0, 0.5], [0.25, 1.75], [0, 2], [1, 3], [1.5, 2], [1.99, 2.01], [0, 4]] as const) {
        const known: IAutoMovieRenderPopulationObject.ICarrier | undefined = ask(motion, "boom", start, end);
        const seen: IAutoMovieRenderPopulationObject.ICarrier = observe(motion, "boom", start, end);
        assert.ok(known, `${jump} ${start}-${end}`);
        assert.ok(seen.straying > 0);
        assert.ok(seen.straying <= known.straying, `${jump} ${start}-${end}: ${seen.straying} m over ${known.straying} m`);
        assert.ok(seen.extent <= known.extent * (1 + 1e-12), `${jump} ${start}-${end}: ${seen.extent} m over ${known.extent} m`);
      }
    }
  });

  test("gives nothing for a link that rests while another one moves", (): void => {
    const motion: IAutoMovieStagedMotion = raft(30);
    assert.equal(ask(motion, "raft", 0, 4)?.straying, 0);
    assert.equal(ask(motion, "boom", 2.5, 3.5)?.straying, 0);
    // A seat that rests is still held from the origin of the world.
    assert.ok(ask(motion, "raft", 0, 4)!.extent >= observe(motion, "raft", 0, 4).extent * (1 - 1e-12));
  });

  test("knows nothing before the body picks its placement up or where it is absent", (): void => {
    const motion: IAutoMovieStagedMotion = raft();
    const taken: IAutoMovieStagedMotion = {
      ...motion, bodies: motion.bodies.map((body) => ({ ...body, pickup: 1 })),
    };
    for (const [start, end, known] of [
      [0, 0.5, false], [0.5, 1, false], [0.5, 1.5, false], [1, 1.5, true], [2.5, 3, true],
    ] as const)
      assert.equal(ask(taken, "boom", start, end) !== undefined, known, `pickup ${start}-${end}`);

    const present: IAutoMovieStagedMotion = raft(0, { start: 1, end: 3 });
    for (const [start, end, known] of [[0, 0.5, false], [0.5, 1.5, false], [2, 3.5, false], [1.25, 2.75, true]] as const)
      assert.equal(ask(present, "boom", start, end) !== undefined, known, `present ${start}-${end}`);
  });

  test("knows nothing of a body or a link that the motion does not have", (): void => {
    const motion: IAutoMovieStagedMotion = raft();
    assert.equal(ask(motion, "boom", 0, 1, "ghost"), undefined);
    assert.equal(ask(motion, "mast", 0, 1), undefined);
    assert.equal(ask(motion, "boom", 1, 1), undefined);
  });

  test("answers alike for spans in any order and for several links of one span", (): void => {
    const motion: IAutoMovieStagedMotion = raft(30);
    const kept: ReturnType<typeof prepareCarrierStraying> = prepareCarrierStraying(motion);
    for (const [link, start, end] of [
      ["boom", 1, 3], ["raft", 1, 3], ["boom", 0, 1], ["boom", 1, 3], ["raft", 0, 1], ["boom", 1, 2.5],
    ] as const)
      assert.deepEqual(
        kept({ body: "body", link, bounds: BOUNDS, world: WORLD, start, end }),
        ask(motion, link, start, end),
        `${link} ${start}-${end}`,
      );
  });
});
