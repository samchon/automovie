import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCopyDriver,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieNode,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";

type Frame = ReturnType<AutoMovieRenderExport.IClip["read"]>;
type Sample = NonNullable<IAutoMovieExportSource.IClip["sample"]>;

const prop: AutoMovieRenderExport.IResolvedChannel = {
  node: "token", parent: "van", source: ["scene", "stage", "placement", "token"],
  path: "translation", times: [0, 0.5, 1],
};

function prepare(props: AutoMovieRenderExport.IClip): Sample {
  const result: ReturnType<typeof AutoMovieRenderExport.prepareClip> = AutoMovieRenderExport.prepareClip(props);
  assert.ok(result.success, JSON.stringify(result));
  return result.value.sample!;
}

test("expresses a handoff in its fixed exported parent and reads one final frame per seek", (): void => {
  const seeks: string[] = [];
  const scratch: number[] = [0];
  const sample: Sample = prepare({
    id: "pass", duration: 1, clock: { sourceStartSeconds: 2, rate: 2 },
    channels: [
      prop, { ...prop, path: "rotation" }, { ...prop, path: "scale" },
      { ...prop, path: "weights", parent: null, source: [...prop.source, "part", "face"] },
    ],
    read(time: number, side: "before" | "at" | "after"): Frame {
      seeks.push(time + "/" + side);
      // The van turns its local x onto world y and doubles it. At the
      // release the token stops following the van but keeps its orientation.
      scratch[0] = time < 3 || (time === 3 && side === "before") ? 1 : 0;
      return {
        world: new Map([
          ["van", [0, 2, 0, 0, -3, 0, 0, 0, 0, 0, 1, 0, 4, time, 0, 1]],
          ["token", [-3, 0, 0, 0, 0, -2, 0, 0, 0, 0, 1, 0, 4, Math.min(time, 3) + 6, 0, 1]],
        ]),
        weights: new Map([["token", scratch]]), deferredDrivers: [],
      };
    },
    additional: [{
      id: "camera", duration: 1, channels: [{
        source: ["scene", "stage", "camera", "eye"], path: "translation",
        interpolation: "LINEAR", times: [0, 1],
      }],
      sample(time: number): number[][] {
        scratch[0] = 9;
        return [[time, 0, 0]];
      },
    }],
  });
  const released: ReturnType<Sample> = sample(1, "at");
  const left: ReturnType<Sample> = sample(0.5, "before");
  const at: ReturnType<Sample> = sample(0.5, "at");
  const opening: ReturnType<Sample> = sample(0, "after");
  assert.ok(!("domain" in released) && !("domain" in left) && !("domain" in at) && !("domain" in opening));
  assert.deepEqual(seeks, ["4/at", "3/before", "3/at", "2/after"]);
  // A quarter turn, its inverse and extraction involve binary64 rounding.
  const tolerance: number = 32 * Number.EPSILON;
  assert.ok(Math.abs(released[0]![0]! - 2.5) <= tolerance);
  assert.ok(Math.abs(released[0]![1]!) <= tolerance);
  assert.ok(Math.abs(released[1]![2]! - Math.SQRT1_2) <= tolerance);
  assert.ok(Math.abs(released[1]![3]! - Math.SQRT1_2) <= tolerance);
  assert.ok(Array.from(released[2]!).every((v: number): boolean => Math.abs(v - 1) <= tolerance));
  assert.ok(Math.abs(opening[0]![0]! - 3) <= tolerance);
  assert.deepEqual(left[0], at[0]);
  assert.deepEqual(left[3], [1]);
  assert.deepEqual(at[3], [0]);
  assert.deepEqual(at[4], [0.5, 0, 0]);
  assert.deepEqual(sample(1, "at"), released);
});

test("uses the final driver result and refuses the same pose if a driver is unresolved", (): void => {
  function node(id: string, parent: string | null, x: number): IAutoMovieNode {
    return {
      id, name: null, parent, kind: "group", mesh: null, camera: null, light: null, skin: null,
      transform: {
        translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
      },
    };
  }
  const copy: IAutoMovieCopyDriver = {
    type: "copy", source: "handle", owner: "token", influence: 0.5,
    translation: true, rotation: false, scale: false,
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished((): void => compiler.close());
  const prepared: ReturnType<typeof compiler.motion.prepareScene> =
    compiler.motion.prepareScene({
      nodes: [node("van", null, 8), node("handle", "van", 6), node("token", "van", 2)],
      clip: null, limits: [], drivers: [copy],
    });
  assert.ok(prepared.success);
  const reader = prepared.value;
  const read = (time: number): Frame => {
    const result: ReturnType<typeof reader.read> = reader.read(time);
    assert.ok(result.success);
    return result.value;
  };
  const props: AutoMovieRenderExport.IClip = { id: "carry", duration: 1, channels: [prop], read };
  // Half the local distance from 2 to 6 gives 4 exactly, while world x is 12.
  assert.deepEqual(prepare(props)(0, "at"), [[4, 0, 0]]);
  const deferred: Sample = prepare({
    ...props, read: (time: number): Frame => ({ ...read(time), deferredDrivers: [copy] }),
  });
  const error: ReturnType<Sample> = deferred(0, "at");
  assert.ok("domain" in error);
  assert.equal(error.path, "frame.deferredDrivers");
});

test("keeps an authored step instant through a non-integral clip clock", (): void => {
  const cut: number = 1 / 3.7;
  // Direct round-trip multiplication lands one binary64 value below 1.
  assert.ok(cut * 3.7 < 1);
  const output: ReturnType<typeof AutoMovieRenderExport.prepareClip> = AutoMovieRenderExport.prepareClip({
    id: "grip", duration: 1, clock: { sourceStartSeconds: 0, rate: 3.7 },
    channels: [{
      ...prop, parent: null, path: "weights", timeDomain: "source", times: [0, 1, 3.7], interpolation: "STEP",
    }],
    read(second: number, side: "before" | "at" | "after"): Frame {
      const open: boolean = second > 1 || (second === 1 && side !== "before");
      return { world: new Map(), weights: new Map([["token", [open ? 1 : 0]]]), deferredDrivers: [] };
    },
  });
  assert.ok(output.success);
  assert.deepEqual(output.value.channels![0]!.times, [0, cut, 1]);
  const sample: Sample = output.value.sample!;
  assert.deepEqual(sample(cut, "after"), [[1]]);
  assert.deepEqual(sample(cut, "before"), [[0]]);
  assert.deepEqual(sample(cut, "at"), [[1]]);
  assert.deepEqual(sample(0.25, "at"), [[0]]);
});

test("refuses two distinct source cuts that collapse to zero on the output clock", (): void => {
  const output: ReturnType<typeof AutoMovieRenderExport.prepareClip> = AutoMovieRenderExport.prepareClip({
    id: "collapsed", duration: 1, clock: { sourceStartSeconds: 0, rate: 4 },
    channels: [{ ...prop, timeDomain: "source", times: [Number.MIN_VALUE] }],
    read(): never { throw new Error("unreachable"); },
  });
  assert.ok(!output.success);
  assert.deepEqual(output.errors.map((e: IAutoMovieExportError): string => e.path), ["channels[0].times[0]"]);
});

test("reports independent declaration errors before evaluating the frame", (): void => {
  const result: ReturnType<typeof AutoMovieRenderExport.prepareClip> = AutoMovieRenderExport.prepareClip({
    id: "", duration: 1, clock: { sourceStartSeconds: -1, rate: NaN },
    channels: [prop, { ...prop, parent: prop.node, times: [0.5, 0.5, Infinity] }],
    additional: [{ id: "other", duration: 2 }],
    read(): never { throw new Error("unreachable frame"); },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e: IAutoMovieExportError): string => e.path), [
    "id", "clock.sourceStartSeconds", "clock.rate", "channels[1].parent",
    "channels[1].source", "channels[1].times[1]", "channels[1].times[2]",
    "additional[0].duration", "additional[0]",
  ]);
});

test("recovers a rotation under a thin rotated parent and rejects a real local shear", (): void => {
  // The parent rotates by atan2(4, 3) after scaling Y by 1/100.
  // Its product with a local rotation (cos=7/25, sin=24/25) is
  // written out so the expected quaternion needs no matrix inverse.
  const parent: number[] = [0.6, 0.8, 0, 0, -0.008, 0.006, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const child: number[] = [0.16032, 0.22976, 0, 0, -0.57824, -0.76632, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const sample: Sample = prepare({
    id: "hinge", duration: 1, channels: [{ ...prop, path: "rotation" }, { ...prop, path: "scale" }],
    read: (): Frame => ({
      world: new Map([["van", parent], ["token", child]]), weights: new Map(), deferredDrivers: [],
    }),
  });
  const rows: ReturnType<Sample> = sample(0, "at");
  assert.ok(!("domain" in rows));
  // Keep the same binary64 basis threshold as the shear check.
  const error: number = 64 * Number.EPSILON;
  assert.ok(Math.abs(rows[0]![2]! - 0.6) <= error);
  assert.ok(Math.abs(rows[0]![3]! - 0.8) <= error);
  assert.ok(Array.from(rows[1]!).every((v: number): boolean => Math.abs(v - 1) <= error));
  child[4] = child[4]! + 1e-9;
  const refused: ReturnType<Sample> = sample(0, "at");
  assert.ok("domain" in refused);
  assert.equal(refused.path, "world.token");
});

test("rejects an invalid local basis before reading any later track", (): void => {
  const unit: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const world: Map<string, number[]> = new Map([["token", unit]]);
  const sample: Sample = prepare({
    id: "bad", duration: 1, channels: [prop],
    read: (): Frame => ({ world, weights: new Map(), deferredDrivers: [] }),
    additional: [{
      id: "later", duration: 1, channels: [{ ...prop, interpolation: "LINEAR", path: "scale" }],
      sample(): never { throw new Error("unreachable track"); },
    }],
  });
  function refuses(path: string): void {
    const error: ReturnType<Sample> = sample(0.5, "before");
    assert.ok("domain" in error);
    assert.equal(error.path, path);
    assert.equal(error.value, 0.5);
  }
  refuses("world.van");
  world.set("van", [0, ...unit.slice(1)]);
  refuses("world.van");
  world.set("van", unit);
  const shear: number[] = unit.slice();
  shear[4] = 0.5;
  world.set("token", shear);
  refuses("world.token");
  for (const axis of [0, -1, NaN, Infinity, Number.MAX_VALUE]) {
    world.set("token", [axis, ...unit.slice(1)]);
    refuses("world.token");
  }
});

test("independent clips share a clock and may borrow one scratch row", (): void => {
  const scratch: number[] = [0, 0, 0];
  function clip(id: string, value: number): IAutoMovieExportSource.IClip {
    return {
      id, duration: 1, channels: [{
        source: ["scene", "stage", "placement", id], path: "translation",
        interpolation: "LINEAR", times: [0, 1],
      }],
      sample(): number[][] { scratch[0] = value; return [scratch]; },
    };
  }
  const sample: Sample = prepare({
    id: "together", duration: 1, channels: [],
    additional: [clip("one", 1), clip("two", 2)],
    read(): never { throw new Error("no world requested"); },
  });
  assert.deepEqual(sample(0, "at"), [[1, 0, 0], [2, 0, 0]]);
});
