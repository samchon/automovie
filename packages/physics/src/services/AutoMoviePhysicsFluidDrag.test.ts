import { nclose } from "@automovie/config";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFluidDrag } from "../index";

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
