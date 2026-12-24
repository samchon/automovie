import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameReader } from "./IFrameReader";
import { prepareFrameLoad } from "./prepareFrameLoad";
import { prepareFrameReader } from "./prepareFrameReader";
import { writeStillFrame } from "./writeStillFrame";

type IFrame = AutoMoviePhysicsInfluencePreparing.IFrame;

describe("A frame of a law that is made of others", (): void => {
  let state: number = 23;
  const draw = (size: number = 1): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  };
  const vector = (): IAutoMovieVector3 => ({ x: draw(), y: draw(), z: draw() });
  /** A turn of less than 60 degrees, so that three of them have one mean. */
  const turn = (): IAutoMovieQuaternion => Q.normalize({ x: draw(0.25), y: draw(0.25), z: draw(0.25), w: 1 });
  const place = (): IAutoMovieRigidTransform => ({ position: vector(), rotation: turn() });
  const list = ({ x, y, z }: IAutoMovieVector3): [number, number, number] => [x, y, z];
  const at = (numbers: ArrayLike<number>, from: number = 0): IAutoMovieVector3 => ({ x: numbers[from], y: numbers[from + 1], z: numbers[from + 2] });
  const near = (found: number, wanted: number, most: number, what: string): void => assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);

  const link: AutoMoviePhysicsInfluencePreparing.ILink = { mass: 1, centre: { x: 0, y: 0, z: 0 }, solids: [], flow: null, moves: null };
  const bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[] = [{ body: 4, links: [link, link] }, { body: 7, links: [link] }];
  const on = (body: number, number: number): IFrame => ({ type: "link", body, link: number, at: place() });
  const made = (members: readonly (readonly [frame: IFrame, weight: number])[]): IFrame => ({ type: "made", at: place(), members: members.map(([frame, weight]) => ({ frame, weight })) });

  interface IMoved {
    readonly from: IAutoMovieRigidTransform;
    readonly speed: IAutoMovieVector3;
    readonly spin: IAutoMovieVector3;
  }
  /** The frames of all links some time after now. */
  function linksAt(moved: readonly (readonly IMoved[])[], second: number): readonly Float64Array[] {
    return moved.map((own) => {
      const out: Float64Array = new Float64Array(FRAME * own.length);
      for (const [number, { from, speed, spin }] of own.entries()) {
        const { x, y, z } = V.scale(spin, second / 2);
        writeStillFrame({ position: V.add(from.position, V.scale(speed, second)), rotation: Q.normalize(Q.multiply(Q.normalize({ x, y, z, w: 1 }), from.rotation)) }, out, FRAME * number);
        out.set([...list(speed), ...list(spin)], FRAME * number + 12);
      }
      return out;
    });
  }
  function read(frame: IFrame, links: readonly Float64Array[]): Float64Array {
    const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
    assert.ok(typeof reader !== "number");
    const out: Float64Array = new Float64Array(FRAME);
    reader(0, links, out);
    return out;
  }

  test("goes as its place and its attitude do, and its shares do the work of the push", (): void => {
    for (let number: number = 0; number < 100; ++number) {
      const frame: IFrame = made([[on(4, 0), 1], [made([[on(4, 1), 3], [on(7, 0), 2]]), 4], [on(4, 1), 0]]);
      const moved: readonly (readonly IMoved[])[] = bodies.map(({ links }) => links.map(() => ({ from: place(), speed: vector(), spin: vector() })));
      const [step, now]: [number, readonly Float64Array[]] = [1e-4, linksAt(moved, 0)];
      const [before, after, own]: readonly Float64Array[] = [read(frame, linksAt(moved, -step)), read(frame, linksAt(moved, step)), read(frame, now)];
      const [speed, spin]: readonly IAutoMovieVector3[] = [at(own, 12), at(own, 15)];
      for (let axis: number = 0; axis < 3; ++axis) {
        near(own[12 + axis], (after[axis] - before[axis]) / (2 * step), 1e-6, `speed ${number}/${axis}`);
        // Each axis of the frame turns by its cross product with the spin.
        const column: IAutoMovieVector3 = { x: own[3 + axis], y: own[6 + axis], z: own[9 + axis] };
        for (const [row, wanted] of list(V.cross(spin, column)).entries())
          near((after[3 + 3 * row + axis] - before[3 + 3 * row + axis]) / (2 * step), wanted, 1e-6, `turn ${number}/${row}/${axis}`);
      }

      const [force, moment, lever]: readonly IAutoMovieVector3[] = [vector(), vector(), vector()];
      const spot: IAutoMovieVector3 = V.add(at(own), lever);
      let work: number = 0;
      let push: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let about: IAutoMovieVector3 = push;
      for (const body of bodies.keys()) {
        const load: IFrameLoad = prepareFrameLoad(frame, bodies, body);
        assert.deepEqual([...load.links].sort((a, b) => a - b), bodies[body].links.map((_, index) => index));
        const out: Float64Array = new Float64Array(6 * bodies[body].links.length);
        load.add(0, now, list(spot), list(force), list(moment), out);
        for (const [index, { from, speed: goes, spin: turns }] of moved[body].entries()) {
          const [own, turning]: readonly IAutoMovieVector3[] = [at(out, 6 * index), at(out, 6 * index + 3)];
          work += V.dot(own, goes) + V.dot(turning, turns);
          push = V.add(push, own);
          about = V.add(about, V.add(turning, V.cross(from.position, own)));
        }
      }
      near(work, V.dot(force, V.add(speed, V.cross(spin, lever))) + V.dot(moment, spin), 1e-9, `work ${number}`);
      for (const [axis, value] of list(push).entries()) near(value, list(force)[axis], 1e-12, `force ${number}/${axis}`);
      for (const [axis, value] of list(about).entries()) near(value, list(V.add(moment, V.cross(spot, force)))[axis], 1e-9, `moment ${number}/${axis}`);
    }
  });

  test("names a body that is not there, and hands nothing on to it", (): void => {
    const frame: IFrame = made([[on(4, 0), 1], [on(9, 0), 1]]);
    assert.equal(prepareFrameReader(frame, bodies), 9);
    assert.deepEqual(prepareFrameLoad(frame, bodies, 0).links, []);
  });

  test("tells where its members have no nearest attitude", (): void => {
    const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const told: number[] = [];
    const frame: IFrame = {
      type: "made", at: still, undecided: (second) => told.push(second),
      members: [{ x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 0, z: 0, w: 0 }].map((rotation) => ({ frame: { type: "link", body: 7, link: 0, at: { ...still, rotation } }, weight: 1 })),
    };
    const links: Float64Array = new Float64Array(FRAME);
    writeStillFrame(still, links, 0);
    read(frame, [new Float64Array(2 * FRAME), links]);
    assert.deepEqual(told, [0]);
  });
});
