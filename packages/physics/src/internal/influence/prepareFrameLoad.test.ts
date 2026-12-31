import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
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

const UNMOVED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("A frame of a law that a rule places from others", (): void => {
  let state: number = 23;
  const draw = (size: number = 1): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return size * (state / 2147483648 - 1);
  };
  const vector = (): IAutoMovieVector3 => ({ x: draw(), y: draw(), z: draw() });
  /** A turn of less than 60 degrees, so that three of them have one mean. */
  const turn = (): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.normalize({ x: draw(0.25), y: draw(0.25), z: draw(0.25), w: 1 });
  const place = (): IAutoMovieRigidTransform => ({ position: vector(), rotation: turn() });
  const list = ({ x, y, z }: IAutoMovieVector3): [number, number, number] => [x, y, z];
  const at = (numbers: ArrayLike<number>, from: number = 0): IAutoMovieVector3 => ({ x: numbers[from], y: numbers[from + 1], z: numbers[from + 2] });
  const near = (found: number, wanted: number, most: number, what: string): void => assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);

  const link: AutoMoviePhysicsInfluencePreparing.ILink = { mass: 1, centre: { x: 0, y: 0, z: 0 }, solids: [], flow: null, moves: null };
  const bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[] = [{ body: 4, links: [link, link] }, { body: 7, links: [link] }];
  const on = (body: number, number: number): IFrame => ({ type: "link", body, link: number, at: place() });
  const made = (
    members: readonly (readonly [frame: IFrame, weight: number])[],
    rule?: AutoMoviePhysicsInfluencePreparing.IFrameMade.Rule,
  ): IFrame => ({
    type: "made",
    at: place(),
    rule,
    members: members.map(([frame, weight]) => ({ frame, weight })),
  });
  /** A frame of each rule, placed from links of both bodies. */
  const RULES: Readonly<Record<string, () => IFrame>> = {
    mean: () =>
      made([
        [on(4, 0), 1],
        [
          made([
            [on(4, 1), 3],
            [on(7, 0), 2],
          ]),
          4,
        ],
        [on(4, 1), 0],
      ]),
    mass: () =>
      made(
        [
          [on(4, 0), 80],
          [on(4, 1), 5],
          [on(7, 0), 12],
        ],
        { type: "mass" },
      ),
    aimed: () =>
      made(
        [
          [{ type: "link", body: 4, link: 1, at: UNMOVED }, 1],
          [
            {
              type: "link",
              body: 7,
              link: 0,
              at: { ...UNMOVED, position: { x: 0, y: 0, z: 8 } },
            },
            0,
          ],
        ],
        { type: "aimed", axis: { x: 0, y: 0, z: 1 }, upright: null },
      ),
    projected: () =>
      made(
        [
          [{ type: "link", body: 4, link: 0, at: UNMOVED }, 1],
          [{ type: "link", body: 7, link: 0, at: UNMOVED }, 1],
        ],
        {
          type: "projected",
          along: { x: 0, y: -1, z: 0 },
          sunk: 0.001,
          // It is so large that every line down from the links meets its flat top.
          onto: [
            {
              id: "floor",
              kind: "box",
              material: "wood",
              halfExtents: { x: 100, y: 1, z: 100 },
              transform: { ...UNMOVED, position: { x: 0, y: -7, z: 0 } },
            },
          ],
        },
      ),
    carried: () =>
      made(
        [
          [on(4, 0), 0],
          [on(4, 1), 0],
          [on(7, 0), 1],
        ],
        { type: "carried" },
      ),
    aligned: () =>
      made(
        [
          [on(4, 0), 1],
          [on(7, 0), 0],
        ],
        { type: "aligned" },
      ),
  };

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
        const { x, y, z } = AutoMovieGeometryVector3.scale(spin, second / 2);
        writeStillFrame({ position: AutoMovieGeometryVector3.add(from.position, AutoMovieGeometryVector3.scale(speed, second)), rotation: AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.normalize({ x, y, z, w: 1 }), from.rotation)) }, out, FRAME * number);
        out.set([...list(speed), ...list(spin)], FRAME * number + 12);
      }
      return out;
    });
  }
  const read = (frame: IFrame, links: readonly Float64Array[]): Float64Array => readWhole(frame, links)[0];
  /** The place of a frame with the shares of what carries it. */
  function readWhole(frame: IFrame, links: readonly Float64Array[]): readonly [Float64Array, ReturnType<IFrameReader>] {
    const reader: IFrameReader | number = prepareFrameReader(frame, bodies);
    assert.ok(typeof reader !== "number");
    const out: Float64Array = new Float64Array(FRAME);
    const shares: ReturnType<IFrameReader> = reader(0, links, out);
    return [out, shares];
  }

  test("goes as its place and its attitude do, and its shares add up to the push", (): void => {
    for (let number: number = 0; number < 100; ++number) for (const [name, rule] of Object.entries(RULES)) {
      const frame: IFrame = rule();
      const moved: readonly (readonly IMoved[])[] = bodies.map(({ links }) => links.map(() => ({ from: place(), speed: vector(), spin: vector() })));
      const [step, now]: [number, readonly Float64Array[]] = [1e-5, linksAt(moved, 0)];
      const [before, after]: readonly Float64Array[] = [read(frame, linksAt(moved, -step)), read(frame, linksAt(moved, step))];
      const [own, shares] = readWhole(frame, now);
      const spin: IAutoMovieVector3 = at(own, 15);
      for (let axis: number = 0; axis < 3; ++axis) {
        near(own[12 + axis], (after[axis] - before[axis]) / (2 * step), 1e-6, `speed of ${name} ${number}/${axis}`);
        // Each axis of the frame turns by its cross product with the spin.
        const column: IAutoMovieVector3 = { x: own[3 + axis], y: own[6 + axis], z: own[9 + axis] };
        for (const [row, wanted] of list(AutoMovieGeometryVector3.cross(spin, column)).entries())
          near((after[3 + 3 * row + axis] - before[3 + 3 * row + axis]) / (2 * step), wanted, 1e-6, `turn of ${name} ${number}/${row}/${axis}`);
      }

      const [force, moment, lever]: readonly IAutoMovieVector3[] = [vector(), vector(), vector()];
      const spot: IAutoMovieVector3 = AutoMovieGeometryVector3.add(at(own), lever);
      let push: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let about: IAutoMovieVector3 = push;
      for (const body of bodies.keys()) {
        const load: IFrameLoad = prepareFrameLoad(frame, bodies, body);
        const out: Float64Array = new Float64Array(6 * bodies[body].links.length);
        load.add(shares, now, list(spot), list(force), list(moment), out);
        for (const [index, { from }] of moved[body].entries()) {
          const [own, turning]: readonly IAutoMovieVector3[] = [at(out, 6 * index), at(out, 6 * index + 3)];
          push = AutoMovieGeometryVector3.add(push, own);
          about = AutoMovieGeometryVector3.add(about, AutoMovieGeometryVector3.add(turning, AutoMovieGeometryVector3.cross(from.position, own)));
        }
      }
      for (const [axis, value] of list(push).entries()) near(value, list(force)[axis], 1e-12, `force of ${name} ${number}/${axis}`);
      for (const [axis, value] of list(about).entries()) near(value, list(AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(spot, force)))[axis], 1e-9, `moment of ${name} ${number}/${axis}`);
    }
  });

  test("is carried by what its rule names, and what only places it receives nothing", (): void => {
    /** The links of both bodies that the push reaches. */
    const carriers = (name: string): readonly (readonly number[])[] =>
      [0, 1].map((body) =>
        [...prepareFrameLoad(RULES[name](), bodies, body).links].sort(
          (a, b) => a - b,
        ),
      );
    assert.deepEqual(carriers("mean"), [[0, 1], [0]]);
    assert.deepEqual(carriers("mass"), [[0, 1], [0]]);
    assert.deepEqual(carriers("aimed"), [[1], []]);
    // The start carries it only where the line meets nothing.
    assert.deepEqual(carriers("projected"), [[0], [0]]);
    assert.deepEqual(carriers("carried"), [[], [0]]);
    assert.deepEqual(carriers("aligned"), [[0], []]);
  });

  test("carried(X, W, W) equals X and aligned takes position from place and attitude from attitude", (): void => {
    const moved: readonly (readonly IMoved[])[] = bodies.map(({ links }) =>
      links.map(() => ({ from: place(), speed: vector(), spin: vector() })),
    );
    const now: readonly Float64Array[] = linksAt(moved, 0);
    const x: IFrame = on(4, 0);
    const w: IFrame = on(7, 0);
    const carriedSame: IFrame = {
      type: "made",
      at: UNMOVED,
      rule: { type: "carried" },
      members: [
        { frame: x, weight: 0 },
        { frame: w, weight: 0 },
        { frame: w, weight: 1 },
      ],
    };
    const expectedX: Float64Array = read(x, now);
    const actualCarried: Float64Array = read(carriedSame, now);
    for (let k: number = 0; k < FRAME; ++k)
      near(actualCarried[k], expectedX[k], 1e-12, `carried(X, W, W)[${k}]`);

    const aligned: IFrame = {
      type: "made",
      at: UNMOVED,
      rule: { type: "aligned" },
      members: [
        { frame: x, weight: 1 },
        { frame: w, weight: 0 },
      ],
    };
    const expectedW: Float64Array = read(w, now);
    const actualAligned: Float64Array = read(aligned, now);
    for (let axis: number = 0; axis < 3; ++axis) {
      near(actualAligned[axis], expectedX[axis], 1e-12, `aligned.pos[${axis}]`);
      near(actualAligned[12 + axis], expectedX[12 + axis], 1e-12, `aligned.vel[${axis}]`);
      near(actualAligned[15 + axis], expectedW[15 + axis], 1e-12, `aligned.spin[${axis}]`);
    }
    for (let k: number = 3; k < 12; ++k)
      near(actualAligned[k], expectedW[k], 1e-12, `aligned.rot[${k}]`);
  });

  test("names a body that is not there, and hands nothing on to it", (): void => {
    const frame: IFrame = made([[on(4, 0), 1], [on(9, 0), 1]]);
    assert.equal(prepareFrameReader(frame, bodies), 9);
    assert.deepEqual(prepareFrameLoad(frame, bodies, 0).links, []);
  });

  test("keeps the first missing nested carrier and ignores a zero share in a mean", (): void => {
    const nested: IFrame = made([[on(11, 0), 0], [on(12, 0), 2]]);
    const frame: IFrame = made([[nested, 1], [on(13, 0), 1]]);
    assert.equal(prepareFrameReader(frame, bodies), 12);
    assert.deepEqual(prepareFrameLoad(frame, bodies, 0).links, []);
  });

  test("tells where its members have no nearest attitude", (): void => {
    const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const told: (readonly [second: number, doubt: string])[] = [];
    const frame: IFrame = {
      type: "made", at: still, undecided: (...one) => told.push(one),
      members: [{ x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 0, z: 0, w: 0 }].map((rotation) => ({ frame: { type: "link", body: 7, link: 0, at: { ...still, rotation } }, weight: 1 })),
    };
    const links: Float64Array = new Float64Array(FRAME);
    writeStillFrame(still, links, 0);
    read(frame, [new Float64Array(2 * FRAME), links]);
    assert.deepEqual(told, [[0, "attitudes-apart"]]);
  });

  test("prepares nested made frames in linear member visits without throwaway frame readers (IF1)", (): void => {
    const still: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (const depth of [8, 16]) {
      let memberReads: number = 0;
      const countedMember = (
        target: IFrame,
        weight: number,
      ): AutoMoviePhysicsInfluencePreparing.IFrameMade.IMember => ({
        weight,
        get frame(): IFrame {
          ++memberReads;
          return target;
        },
      });
      let chain: IFrame = on(4, 0);
      for (let level: number = 0; level < depth; ++level) {
        chain = {
          type: "made",
          at: still,
          members: [countedMember(chain, 1), countedMember(on(7, 0), 1)],
        };
      }
      const OriginalFloat64 = globalThis.Float64Array;
      let floatAllocations: number = 0;
      globalThis.Float64Array = new Proxy(OriginalFloat64, {
        construct(target, args, newTarget) {
          ++floatAllocations;
          return Reflect.construct(target, args, newTarget) as Float64Array;
        },
      });
      let load: IFrameLoad;
      try {
        load = prepareFrameLoad(chain, bodies, 0);
      } finally {
        globalThis.Float64Array = OriginalFloat64;
      }
      assert.deepEqual(load.links, [0]);
      // Linear O(depth): each of the 2 * depth members is read strictly once (old O(depth^2)
      // read depth * (depth + 1) times and allocated throwaway Float64Array(18) readers).
      assert.equal(memberReads, 2 * depth, `depth=${depth}: got ${memberReads} member reads`);
      assert.equal(floatAllocations, 0, `depth=${depth}: expected 0 Float64Array allocations`);

      // Verify actual distributed wrench on body 0 equals exact 1 / 2^depth share of unit force.
      const reader = prepareFrameReader(chain, bodies);
      assert.equal(typeof reader, "function");
      const posed: readonly Float64Array[] = [
        new Float64Array(2 * FRAME),
        new Float64Array(FRAME),
      ];
      writeStillFrame(still, posed[0]!, 0);
      writeStillFrame(still, posed[1]!, 0);
      const outFrame: Float64Array = new Float64Array(FRAME);
      const shares = (reader as Exclude<typeof reader, number>)(0, posed, outFrame);
      const wrench: Float64Array = new Float64Array(6 * 2);
      load.add(shares, posed, outFrame, [1, 0, 0], [0, 0, 0], wrench);
      near(wrench[0], 1 / 2 ** depth, 1e-12, `depth=${depth} force share`);
    }
  });
});
