import { nclose } from "@automovie/config";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFluidDrag, AutoMoviePhysicsInfluencePreparing } from "../index";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const LAID = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
const ORIGIN = { x: 0, y: 0, z: 0 };
const PLACE: IAutoMovieRigidTransform = { position: ORIGIN, rotation: STILL };

function link(
  id: string,
  ...solids: readonly IAutoMovieRigSolid[]
): IAutoMovieRigLink {
  return { id, mass: null, solids };
}

const plate: IAutoMovieRigSolid = {
  kind: "box",
  id: "plate",
  material: "wood",
  transform: PLACE,
  halfExtents: { x: 0.3, y: 0.01, z: 0.2 },
};
const knob: IAutoMovieRigSolid = {
  kind: "sphere",
  id: "knob",
  material: "wood",
  transform: PLACE,
  radius: 0.05,
};
const sail: IAutoMovieRigSolid = {
  kind: "mesh",
  id: "sail",
  material: "cloth",
  transform: PLACE,
  closed: false,
  positions: Float64Array.of(0, 0, 0, 2, 0, 0, 0, 0, 2),
  indices: Uint32Array.of(0, 2, 1),
};
const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map([
  ["board", PLACE],
  ["leaf", { position: ORIGIN, rotation: LAID }],
]);

describe("Fluid drag area measurement and whole-body drag normalization", (): void => {
  test.each([300, -300])("keeps the projected area and multiplier at a length scale of 2^%i", (power) => {
    const side: number = 2 ** power;
    const area: number = side * side;
    const half: number = side / 2;
    const links = [link("board", { ...plate, halfExtents: { x: half, y: half, z: half } })];
    const out = { x: 0, y: 1, z: 0 };
    assert.equal(shown({ links, out, frames, flow: { drag: 1 } }), area);
    const normalized = AutoMoviePhysicsFluidDrag.normalizeLinks({
      links, frames, drag: { out, area, coefficient: area },
      report: (finding) => assert.fail(finding.reason),
    });
    assert.equal(normalized[0]!.flow!.drag, area);
  });

  test("reports an unrepresentable positive multiplier without cancelling drag", () => {
    const links = [link("board", plate)];
    const findings: string[] = [];
    const result = AutoMoviePhysicsFluidDrag.normalizeLinks({
      links, frames, drag: { out: { x: 0, y: 1, z: 0 }, area: 0.01, coefficient: Number.MIN_VALUE },
      report: ({ kind }) => findings.push(kind),
    });
    assert.equal(result, links);
    assert.deepEqual(findings, ["range"]);
  });

  test("matches the push of unit pressure on a compound link after a solid edit and undo", () => {
    const interval = { start: 0, end: 1 };
    const flow = { drag: 1.25 };
    const out = { x: 0, y: 1, z: 0 };
    const solids: IAutoMovieRigSolid[] = [plate, knob];
    const links = [link("board", ...solids)];
    const request = { links, frames, out, flow };
    const first = AutoMoviePhysicsFluidDrag.measureArea(request);
    for (const radius of [0.05, 0.1, 0.05]) {
      links[0] = link("board", plate, { ...knob, radius });
      const area = AutoMoviePhysicsFluidDrag.measureArea(request);
      assert.ok(area.success);
      assert.ok(nclose(area.value, 1.25 * (0.24 + Math.PI * radius * radius), 1e-12));
      if (radius === 0.05) assert.deepEqual(area, first);
      const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
        body: { body: 0, links: [{ mass: 1, centre: ORIGIN, solids: links[0]!.solids, flow, moves: null }] },
        gravity: ORIGIN, interval, tolerance: 1e-4,
        laws: [{
          type: "fluid", on: [0], statement: 0, during: interval, size: null,
          bounded: false, density: 2, viscosity: 0, flow: out,
          surface: { type: "told", read: (_, frame) => {
            frame.fill(0);
            frame[3] = frame[7] = frame[11] = 1;
          } },
        }],
      });
      assert.ok(prepared.success);
      const force = new Float64Array(6);
      prepared.value.read(0, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), force);
      assert.ok(nclose(force[1]!, area.value, 1e-12));
      for (const i of [0, 2, 3, 4, 5]) assert.ok(force[i] === 0);
    }
  });

  test.each([8, 16])("measures %i framed links once for all multipliers", (count) => {
    let reads: number = 0;
    const poses = new Map<string, IAutoMovieRigidTransform>();
    const links = Array.from({ length: count }, (_, index) => {
      const id = String(index);
      poses.set(id, { position: ORIGIN, get rotation() { ++reads; return STILL; } });
      return link(id, plate);
    });
    const out = { x: 0, y: 1, z: 0 };
    const ask = (coefficient: number) => AutoMoviePhysicsFluidDrag.normalizeLinks({
      links, frames: poses, drag: { coefficient, area: 0.48 * count, out },
    });
    assert.equal(ask(-1), links);
    assert.equal(reads, 0);
    const result = ask(1);
    assert.equal(reads, count);
    for (const one of result) assert.ok(nclose(one.flow!.drag!, 2, 1e-12));
    reads = 0;
    for (const [index, one] of result.entries()) assert.deepEqual(ask(1)[index], one);
    assert.equal(reads, count * count);
  });

  test("reports failed projections in order and restores normalized drag after frame edits", () => {
    const links = [link("board", plate), link("leaf", knob)];
    const poses = new Map(frames);
    const out = { x: 0, y: 1, z: 0 };
    const findings: unknown[] = [];
    const input: AutoMoviePhysicsFluidDrag.INormalizeProps = {
      links, frames: poses, drag: { coefficient: 1, area: 0.5, out },
      report: (finding) => findings.push(finding),
    };
    const first = AutoMoviePhysicsFluidDrag.normalizeLinks(input);
    assert.notEqual(first, links);
    assert.deepEqual(findings, []);
    for (const step of ["missing", "direction", "restore"]) {
      findings.length = 0;
      if (step === "missing") poses.clear();
      else for (const [key, value] of frames) poses.set(key, value);
      out.y = step === "direction" ? 0 : 1;
      const result = AutoMoviePhysicsFluidDrag.normalizeLinks(input);
      const fresh = AutoMoviePhysicsFluidDrag.measureArea({
        links, frames: new Map(poses), out: { ...out }, flow: { drag: 1 },
      });
      assert.equal(fresh.success, step === "restore");
      if (fresh.success) {
        assert.deepEqual(result, first);
        assert.deepEqual(findings, []);
      } else {
        assert.equal(result, links);
        assert.deepEqual(findings, fresh.errors);
        assert.deepEqual(fresh.errors.map(({ kind }) => kind),
          step === "missing" ? ["reference", "reference"] : ["range"]);
      }
    }
  });

  test("a direction of subnormal length shows the same area and emits no extra findings", () => {
    const input = { links: [link("board", plate)], frames, flow: { drag: 1 } };
    const measure = (y: number) => AutoMoviePhysicsFluidDrag.measureArea({ ...input, out: { x: 0, y, z: 0 } });
    assert.deepEqual(measure(Number.MIN_VALUE), measure(1));
  });

  test("matches whole-body measured drag from both directions along the measurement axis", (): void => {
    for (const links of [
      [link("board", plate)],
      [link("board", plate, knob), link("leaf", plate)],
    ]) {
      for (const out of [
        { x: 0, y: 3, z: 0 },
        { x: 0, y: 0, z: -1 },
        { x: 0.6, y: 0.8, z: 0 },
      ]) {
        const normalized = AutoMoviePhysicsFluidDrag.normalizeLinks({
          drag: { coefficient: 1.6, area: 0.25, out },
          links,
          frames,
        });
        for (const way of [1, -1] as const) {
          const direction = { x: way * out.x, y: way * out.y, z: way * out.z };
          const push: number = normalized.reduce(
            (sum: number, one: IAutoMovieRigLink): number =>
              sum +
              shown({
                links: [one],
                frames,
                out: direction,
                flow: one.flow ?? null,
              }),
            0,
          );
          assert.ok(nclose(push, 0.4, 1e-9), `${push} for ${JSON.stringify(direction)}`);
        }
      }
    }
  });

  test("shows no less than the outline over the root of 3 and no more than the greatest area along an own axis", (): void => {
    const place = { id: "one", material: "wood", transform: PLACE };
    const [x, y, z, r, h] = [0.3, 0.01, 0.2, 0.05, 0.4];
    const across = (f: IAutoMovieVector3): number => Math.sqrt(f.x * f.x + f.z * f.z);
    const end: number = Math.PI * r * r;
    /** A sheet with one corner a metre out on each axis. */
    const corner: IAutoMovieRigSolid = {
      ...place, kind: "mesh", closed: false,
      positions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), indices: Uint32Array.of(0, 1, 2),
    };
    // Each solid with its outline along a unit direction, the greatest one along an own axis and the most that a direction shows over the law.
    const solids: readonly (readonly [IAutoMovieRigSolid, (f: IAutoMovieVector3) => number, number, number])[] = [
      [{ ...place, kind: "sphere", radius: r }, () => end, end, 1],
      [
        { ...place, kind: "box", halfExtents: { x, y, z } },
        (f) => 4 * (y * z * Math.abs(f.x) + z * x * Math.abs(f.y) + x * y * Math.abs(f.z)), 4 * z * x, Math.sqrt(3),
      ],
      [{ ...place, kind: "cylinder", radius: r, halfLength: h }, (f) => 4 * r * h * across(f) + end * Math.abs(f.y), 4 * r * h, Math.SQRT2],
      [{ ...place, kind: "capsule", radius: r, halfLength: h }, (f) => 4 * r * h * across(f) + end, 4 * r * h + end, Math.SQRT2],
      // Half a square metre lies over each plane of the axes.
      [corner, (f) => Math.abs(f.x + f.y + f.z) / 2, 0.5, Math.sqrt(3)],
    ];
    for (const [solid, outline, greatest, most] of solids)
      for (const out of [
        { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
        { x: 1, y: 1, z: 1 }, { x: 1, y: -2, z: 0.5 }, { x: 0.1, y: 5, z: -0.1 }, { x: 3, y: 0.2, z: 3 },
      ]) {
        const length: number = Math.hypot(out.x, out.y, out.z);
        const f: IAutoMovieVector3 = { x: out.x / length, y: out.y / length, z: out.z / length };
        const law: number = shown({ links: [link("board", solid)], frames, out, flow: { drag: 1 } });
        assert.ok(outline(f) <= most * law * (1 + 1e-12), `${solid.kind} ${outline(f)} ${law}`);
        assert.ok(law <= greatest * (1 + 1e-12));
        // What is convex shows no less than the law, and all of it along its own axes.
        if (solid.kind !== "mesh") assert.ok(outline(f) >= law * (1 - 1e-12));
        if (Math.max(Math.abs(f.x), Math.abs(f.y), Math.abs(f.z)) === 1) assert.ok(nclose(outline(f), law, 1e-12));
      }
    // The sheet reaches the root of 3 along its normal, and counts along its own plane where it shows nothing.
    const sheet = (out: IAutoMovieVector3): number => shown({ links: [link("board", corner)], frames, out, flow: { drag: 1 } });
    assert.ok(nclose(sheet({ x: 1, y: 1, z: 1 }), 0.5, 1e-12));
    assert.ok(nclose(sheet({ x: 1, y: -1, z: 0 }), 0.5, 1e-12));
    // A plate in the shade of an equal one counts as if it stood free.
    const behind: IAutoMovieRigSolid = { ...plate, id: "behind", transform: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } };
    const pair: number = shown({ links: [link("board", plate, behind)], frames, out: { x: 0, y: 1, z: 0 }, flow: { drag: 1 } });
    assert.ok(nclose(pair, 2 * 0.24, 1e-12));
  });

  test("normalizes a single sphere without an explicit direction, and leaves unmeasurable or undirected links unchanged", (): void => {
    const sphereLinks: readonly IAutoMovieRigLink[] = [link("board", knob)];
    const expectedSphereArea: number = 0.47 * Math.PI * 0.05 * 0.05;
    const sphereNormalized = AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: { coefficient: 0.47, area: Math.PI * 0.05 * 0.05 },
      links: sphereLinks,
      frames,
    });
    assert.ok(sphereNormalized[0]!.flow !== undefined);
    for (const out of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 1, z: 1 },
    ]) {
      const measured = AutoMoviePhysicsFluidDrag.measureArea({
        links: sphereNormalized,
        frames,
        out,
        flow: sphereNormalized[0]!.flow!,
      });
      assert.equal(measured.success, true);
      assert.ok(
        nclose(measured.value, expectedSphereArea, 1e-9),
        `normalized sphere C_D*A=${measured.value} vs ${expectedSphereArea} along ${JSON.stringify(out)}`,
      );
    }

    const mixed: readonly IAutoMovieRigLink[] = [link("board", plate, knob)];
    assert.equal(
      AutoMoviePhysicsFluidDrag.normalizeLinks({
        drag: { coefficient: 1, area: 0.1 },
        links: mixed,
        frames,
      }),
      mixed,
    );
    assert.equal(
      AutoMoviePhysicsFluidDrag.normalizeLinks({
        drag: null,
        links: mixed,
        frames,
      }),
      mixed,
    );
    const flat: readonly IAutoMovieRigLink[] = [link("board", sail)];
    assert.equal(
      AutoMoviePhysicsFluidDrag.normalizeLinks({
        drag: { coefficient: 1, area: 0.1, out: { x: 1, y: 0, z: 0 } },
        links: flat,
        frames,
      }),
      flat,
    );
  });

  test("rescales measured area quadratically with length and keeps normalized drag multiplier dimensionless", (): void => {
    const sL: number = 2.5;
    const scaledPlate: IAutoMovieRigSolid = {
      ...plate,
      halfExtents: {
        x: plate.halfExtents.x * sL,
        y: plate.halfExtents.y * sL,
        z: plate.halfExtents.z * sL,
      },
    };
    const out = { x: 0, y: 1, z: 0 };
    const baseArea: number = shown({
      links: [link("board", plate)],
      frames,
      out,
      flow: { drag: 1 },
    });
    const scaledArea: number = shown({
      links: [link("board", scaledPlate)],
      frames,
      out,
      flow: { drag: 1 },
    });
    assert.ok(nclose(scaledArea / baseArea, sL * sL, 1e-9));

    const baseNorm = AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: { coefficient: 1.4, area: 0.2, out },
      links: [link("board", plate)],
      frames,
    });
    const scaledNorm = AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: { coefficient: 1.4, area: 0.2 * sL * sL, out },
      links: [link("board", scaledPlate)],
      frames,
    });
    const baseDrag: number | undefined = baseNorm[0]?.flow?.drag;
    const scaledDrag: number | undefined = scaledNorm[0]?.flow?.drag;
    assert.ok(baseDrag !== undefined && scaledDrag !== undefined);
    assert.ok(nclose(baseDrag, scaledDrag, 1e-9));
  });

  test("preserves existing flow lift and settles fields and leaves links unchanged on invalid drag inputs", (): void => {
    const carried: readonly IAutoMovieRigLink[] = [
      { id: "board", mass: null, solids: [plate], flow: { drag: 0.5, lift: 0.6, settles: 0.8 } },
    ];
    const normalized = AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: { coefficient: 1.2, area: 0.2, out: { x: 0, y: 1, z: 0 } },
      links: carried,
      frames,
    });
    assert.equal(normalized[0]!.flow?.lift, 0.6);
    assert.equal(normalized[0]!.flow?.settles, 0.8);
    assert.ok(normalized[0]!.flow?.drag !== undefined && normalized[0]!.flow.drag > 0);

    for (const invalid of [
      { coefficient: -1, area: 0.2, out: { x: 0, y: 1, z: 0 } },
      { coefficient: 1, area: 0, out: { x: 0, y: 1, z: 0 } },
      { coefficient: 1, area: -0.5, out: { x: 0, y: 1, z: 0 } },
    ]) {
      assert.equal(
        AutoMoviePhysicsFluidDrag.normalizeLinks({ drag: invalid, links: carried, frames }),
        carried,
      );
    }
  });

  test("warns once of each reason for which a stated drag is not laid on the links", (): void => {
    const up = { x: 0, y: 1, z: 0 };
    for (const [drag, solids, kind] of [
      [{ coefficient: -1, area: 0.2, out: up }, [plate], "range"],
      [{ coefficient: 1, area: 0, out: up }, [plate], "range"],
      [{ coefficient: 1, area: 0.1 }, [plate, knob], "missing"],
      // The sail lies level and shows nothing to its edge.
      [{ coefficient: 1, area: 0.1, out: { x: 1, y: 0, z: 0 } }, [sail], "range"],
      // The multiplier that this load needs is greater than any number.
      [{ coefficient: Number.MAX_VALUE, area: 1, out: up }, [plate], "range"],
    ] as const) {
      const links = [link("board", ...solids)];
      const findings: { readonly kind: string; readonly severity: string }[] = [];
      const report = (finding: { readonly kind: string; readonly severity: string }): void => { findings.push(finding); };
      assert.equal(AutoMoviePhysicsFluidDrag.normalizeLinks({ drag, links, frames, report }), links);
      assert.deepEqual(findings.map((one) => [one.kind, one.severity]), [[kind, "warning"]]);
    }
  });

  test("a direction without a length and a link without a frame show nothing, and are told", (): void => {
    for (const out of [
      { x: 0, y: 0, z: 0 },
      { x: Number.POSITIVE_INFINITY, y: 0, z: 0 },
    ]) {
      const none = AutoMoviePhysicsFluidDrag.measureArea({
        links: [link("board", plate)],
        frames,
        out,
        flow: { drag: 1 },
      });
      assert.ok(!none.success);
      assert.equal(none.value, 0);
      assert.deepEqual(told(none.errors), [["range", [out.x, 0, 0]]]);
    }
    // A link absent from the frame map contributes 0 while a framed link beside it is measured.
    const up = { x: 0, y: 1, z: 0 };
    const onlyBoard: number = shown({ links: [link("board", plate)], frames, out: up, flow: { drag: 1 } });
    const withUnframed = AutoMoviePhysicsFluidDrag.measureArea({
      links: [link("board", plate), link("unframed", knob)],
      frames,
      out: up,
      flow: { drag: 1 },
    });
    assert.ok(onlyBoard > 0 && !withUnframed.success);
    assert.equal(withUnframed.value, onlyBoard);
    assert.deepEqual(told(withUnframed.errors), [["reference", 1]]);
    // One without a solid shows nothing wherever it lies.
    assert.equal(shown({ links: [link("unframed")], frames, out: up, flow: null }), 0);
  });

  test.each([8, 16])("reads %i unframed links once and refuses partial normalization", (count) => {
    let reads = 0;
    const links = Array.from({ length: count }, (_, index) => ({
      ...link(String(index), knob),
      get id() { ++reads; return String(index); },
    }));
    const out = { x: 0, y: 1, z: 0 };
    const measured = AutoMoviePhysicsFluidDrag.measureArea({ links, frames, out, flow: { drag: 1 } });
    assert.ok(!measured.success);
    assert.deepEqual(measured.errors.map(({ value }) => value), links.map((_, i) => i));
    assert.equal(reads, count);
    const partial = [link("board", plate), ...links];
    const drag = { area: 1, coefficient: 1, out };
    assert.equal(AutoMoviePhysicsFluidDrag.normalizeLinks({ links: partial, frames, drag }), partial);
    const board = [partial[0]!];
    assert.equal(AutoMoviePhysicsFluidDrag.normalizeLinks({
      links: board, frames, drag: { ...drag, coefficient: Number.MAX_VALUE },
    }), board);
  });

  test("a drag that nobody states is that of an equal number, and is told once for all links", (): void => {
    const asked = { links: [link("board", plate), link("leaf", knob)], frames, out: { x: 0, y: 2, z: 0 } };
    const assumed = AutoMoviePhysicsFluidDrag.measureArea({ ...asked, flow: { lift: 0.6 } });
    assert.ok(assumed.success);
    assert.deepEqual(told(assumed.warnings), [["missing", 1]]);
    assert.equal(assumed.value, shown({ ...asked, flow: { drag: 1 } }));
    // The box shows 0.6 by 0.4 metres to it and the ball its disc.
    assert.ok(nclose(assumed.value, 0.24 + Math.PI * 0.0025, 1e-9));
  });
});

/** The area of a request that has no fault. */
function shown(props: AutoMoviePhysicsFluidDrag.IMeasureProps): number {
  const measured = AutoMoviePhysicsFluidDrag.measureArea(props);
  assert.ok(measured.success);
  return measured.value;
}

function told(
  findings: readonly { readonly kind: string; readonly value?: unknown }[] = [],
): readonly (readonly [string, unknown])[] {
  return findings.map(({ kind, value }) => [kind, value] as const);
}
