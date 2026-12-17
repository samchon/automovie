import type {
  IAutoMovieMotionOutput,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOperandValue,
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "./AutoMovieMotionCompiler";

function compile(...roots: IAutoMovieMotionDefinition[]): IAutoMovieMotionPlan {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots });
  assert.ok(compiled.success);
  return compiled.value;
}

test("two calls share one parent computation, select a port and carry only its result", (): void => {
  const increment: IAutoMovieMotionOperandValue = { type: "value", value: 1 } as const;
  const output: number[] = [0, 2];
  const call: IAutoMovieMotionCall = {
    type: "call", source: "advance", port: 1,
    definition: {
      name: "advance",
      parameters: [{ name: "unused", type: "scalar" }, { name: "x", type: "scalar" }],
      commands: [
        { type: "read", source: "unused", input: "unused" },
        { type: "read", source: "argument", input: "x" },
        { type: "compute", source: "advance", operator: "add", left: { type: "slot", slot: 1 }, right: increment },
      ],
      outputs: output,
    },
    bindings: [{ type: "slot", slot: 1, target: "x" }, { type: "input", source: "costly", target: "unused" }],
  };
  const plan: IAutoMovieMotionPlan = compile({
    name: "series",
    parameters: [{ name: "input", type: "scalar" }, { name: "costly", type: "scalar" }],
    commands: [
      { type: "read", source: "original", input: "input" },
      { type: "compute", source: "double", operator: "multiply",
        left: { type: "slot", slot: 0 }, right: { type: "value", value: 2 } },
      call, call,
      { type: "repeat", source: "run", count: { type: "value", value: 3 }, body: call, carry: "x" },
      { type: "compute", source: "finish", operator: "add",
        left: { type: "slot", slot: 3 }, right: { type: "slot", slot: 4 } },
    ],
    outputs: [2, 3, 4, 5],
  });
  output.reverse();
  let reads: number = 0;
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([
    { type: "scalar", name: "input", get value(): number { ++reads; return 2; } },
    { type: "scalar", name: "costly", get value(): number { throw new Error("Inactive port"); } },
  ]);
  assert.ok(result.success);
  assert.deepEqual(result.value.map((item: IAutoMovieMotionOutput): number | false => item.type === "scalar" && item.value), [5, 5, 7, 12]);
  assert.equal(reads, 1);
});

test("changing the choice reaches just one delayed argument and preserves signed zero", (): void => {
  function arm(slot: number): IAutoMovieMotionCall {
    return {
      type: "call", source: "sample", port: 0,
      definition: {
        name: "sample", parameters: [{ type: "scalar", name: "x" }],
        commands: [{ type: "read", source: "x", input: "x" }], outputs: [0],
      },
      bindings: [{ type: "slot", slot, target: "x" }],
    };
  }
  const plan: IAutoMovieMotionPlan = compile({
    name: "diamond",
    parameters: [{ type: "scalar", name: "a" }, { type: "scalar", name: "b" }, { type: "selector", name: "side" }],
    commands: [
      { type: "read", source: "a", input: "a" },
      { type: "read", source: "b", input: "b" },
      { type: "choice", source: "side", selector: "side", labels: ["left", "right"],
        cases: [{ label: "left", call: arm(0) }, { label: "right", call: arm(1) }] },
    ],
    outputs: [2],
  });
  let reads: number = 0;
  for (const side of ["left", "right", "left"]) {
    const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([
      { type: "selector", name: "side", value: side },
      { type: "scalar", name: "a", value: -0 },
      { type: "scalar", name: "b", get value(): number { ++reads; return 0; } },
    ]);
    assert.ok(result.success);
    const output: IAutoMovieMotionOutput = result.value[0]!;
    assert.ok(output.type === "scalar" && Object.is(output.value, side === "left" ? -0 : 0));
  }
  assert.equal(reads, 1);
  const missing: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([{ type: "selector", name: "side", value: "other" }]);
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]!.origin, "side");
});

test("a reached refusal retains an earlier value and skips a live suffix", (): void => {
  const plan: IAutoMovieMotionPlan = compile({
    name: "guard", parameters: [{ type: "opaque", name: "later" }],
    commands: [
      { type: "compute", source: "initial", operator: "add",
        left: { type: "value", value: 1 }, right: { type: "value", value: 1 } },
      { type: "check", source: "guard", minimum: 0, maximum: 1, input: { type: "slot", slot: 0 } },
      { type: "opaque", source: "later", input: "later" },
    ], outputs: [0, 2],
  });
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([{ type: "opaque", name: "later", read: (): never => { throw new Error("After refusal"); } }]);
  assert.ok(!result.success);
  assert.equal(result.value?.length, 1);
  assert.equal(result.errors[0]!.origin, "guard");
});

test("invalid edges and independent cycles are all reported without activating declaration accessors", (): void => {
  function cycle(name: string): IAutoMovieMotionDefinition {
    const commands: IAutoMovieMotionCommand[] = [];
    const definition: IAutoMovieMotionDefinition = { name, parameters: [], commands, outputs: [2] };
    commands.push({ type: "call", source: name, definition, bindings: [] });
    return definition;
  }
  const invalid: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [cycle("red"), cycle("blue")] });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error: IAutoMovieMotionProgramError): string => error.origin), ["red", "blue", "red", "blue"]);
  const rejected: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
    roots: [
      { name: "live", parameters: [], outputs: [], get commands(): never { throw new Error("Live"); } },
      { name: "clean", parameters: [], outputs: [5], commands: [] },
    ],
  });
  assert.ok(!rejected.success);
  assert.equal(rejected.errors[0]!.path, "roots[0].commands");
  assert.equal(rejected.errors[1]!.path, "roots[1].outputs[0]");
});

test("a deep definition chain binds without consuming the JavaScript call stack", (): void => {
  let root: IAutoMovieMotionDefinition = {
    name: "tip", parameters: [{ type: "scalar", name: "x" }],
    commands: [{ type: "read", source: "tip", input: "x" }], outputs: [0],
  };
  for (let i: number = 0; i < 2048; ++i)
    root = {
      name: "next", parameters: root.parameters, outputs: [0],
      commands: [{ type: "call", source: "descend", definition: root,
        bindings: [{ type: "input", source: "x", target: "x" }] }],
    };
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compile(root).bind([{ type: "scalar", name: "x", value: 3 }]);
  assert.ok(result.success);
  assert.equal(result.value[0]!.occurrence.path.length, 2049);
});

test("joint coordinates stay unwrapped and rigid frame samples remain independent", (): void => {
  const plan: IAutoMovieMotionPlan = compile({
    name: "tracks",
    parameters: [{ type: "seconds", name: "a" }, { type: "seconds", name: "b" }],
    commands: [
      { type: "curve", source: "spin", start: "a", end: "b", shape: "linear",
        keys: { type: "joint", channel: { type: "joint", name: "shaft", entity: "wheel", frame: "axle" },
          from: [0, 0, 0], to: [0, 0, 720] } },
      { type: "curve", source: "travel", start: "a", end: "b", shape: "minimumJerk",
        keys: { type: "transform",
          channel: { type: "transform", name: "root", entity: "wheel", fromFrame: "axle", toFrame: "world" },
          from: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          to: { position: { x: 8, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: -1 } } } },
      { type: "hold", source: "rest", start: "b", end: "b",
        constant: { type: "scalar", channel: { type: "scalar", name: "travel", entity: "wheel", unit: "metres" },
          value: -0 } },
    ],
    outputs: [0, 1, 2],
  });
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([{ type: "seconds", name: "a", value: 2 }, { type: "seconds", name: "b", value: 6 }]);
  assert.ok(result.success);
  const [spin, travel, rest]: readonly IAutoMovieMotionOutput[] = result.value;
  assert.ok(spin?.type === "track" && spin.value.type === "joint");
  assert.ok(travel?.type === "track" && travel.value.type === "transform");
  assert.ok(rest?.type === "track" && rest.value.type === "scalar");
  assert.deepEqual(spin.value.at(4), [0, 0, 360]);
  assert.equal(travel.value.channel.toFrame, "world");
  assert.equal(travel.value.at(3).position.x, 0.828125);
  assert.equal(Math.abs(travel.value.at(4).rotation.w), 1);
  travel.value.at(6).position.x = 0;
  assert.equal(travel.value.at(7).position.x, 8);
  assert.ok(Object.is(rest.value.at(6), -0));
});

test("effects-only calls with a scalar port publish reached events once without forcing unused data", (): void => {
  const call: IAutoMovieMotionCall = {
    type: "call", source: "child", port: 0,
    bindings: [{ type: "input", target: "time", source: "time" }, { type: "input", target: "x", source: "x" }],
    definition: {
      name: "child", parameters: [{ type: "seconds", name: "time" }, { type: "scalar", name: "x" }],
      commands: [
        { type: "emit", instant: "time", name: "step", source: "step" },
        { type: "read", input: "x", source: "x" },
      ],
      outputs: [1],
    },
  };
  const parent: IAutoMovieMotionDefinition = {
    name: "parent", parameters: call.definition.parameters,
    commands: [
      call,
      { type: "check", source: "deny", input: { type: "value", value: 2 }, minimum: 0, maximum: 1 },
    ], outputs: [],
  };
  const plan: IAutoMovieMotionPlan = compile(parent);
  const events: string[] = [];
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([
    { type: "seconds", name: "time", value: 3 },
    { type: "scalar", name: "x", get value(): number { throw new Error("Unrequested port"); } },
  ], (event: IAutoMovieMotionEmitOutput): void => {
    events.push(event.name);
    const nested: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([]);
    assert.ok(!nested.success);
    assert.equal(nested.errors[0]!.origin, "deny");
  });
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.origin, "deny");
  assert.deepEqual(events, ["step"]);
  assert.throws((): unknown => plan.bind([{ type: "seconds", name: "time", value: 3 }], (): never => {
    throw new Error("Observer interrupted");
  }), /Observer interrupted/);
  const resumed: ReturnType<IAutoMovieMotionPlan["bind"]> = compile({
    ...parent,
    commands: [call, { type: "compute", source: "double", operator: "add",
      left: { type: "slot", slot: 0 }, right: { type: "slot", slot: 0 } }],
    outputs: [1],
  }).bind([{ type: "seconds", name: "time", value: 1 }, { type: "scalar", name: "x", value: 3 }],
    (event: IAutoMovieMotionEmitOutput): void => { events.push(event.name); });
  assert.ok(resumed.success);
  const doubled: IAutoMovieMotionOutput = resumed.value[0]!;
  assert.ok(doubled.type === "scalar" && doubled.value === 6);
  assert.deepEqual(events, ["step", "step"]);
});

test("independent inactive and active references receive their actual source paths", (): void => {
  const invalid: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    name: "paths", parameters: [], outputs: [],
    commands: [
      { type: "solve", source: "launch", law: { type: "flightLaunch", launch: "unknown" } },
      { type: "solve", source: "footfalls", law: { type: "leggedFootfalls", timing: 0 } },
      { type: "compute", source: "sum", operator: "add",
        left: { type: "value", value: 1 }, right: { type: "slot", slot: 4 } },
    ],
  }] });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[0].law.launch", "roots[0].commands[1].law.timing", "roots[0].commands[2].right.slot",
  ]);
  const first: IAutoMovieMotionDefinition = {
    name: "bounds", parameters: [{ type: "seconds", name: "time" }],
    commands: [{ type: "emit", name: "note", source: "note", instant: "time" }], outputs: [0],
  };
  const missing: ReturnType<IAutoMovieMotionPlan["bind"]> = compile(first, first).bind([]);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map((error: IAutoMovieMotionProgramError): string => error.path), [
    "roots[0].commands[0].instant", "roots[1].commands[0].instant",
  ]);
});

test("refusal paths stay in the declaration and identify the failing iteration independently", (): void => {
  let reads: number = 0;
  const plan: IAutoMovieMotionPlan = compile({
    name: "intro",
    parameters: [{ type: "opaque", name: "sample" }],
    commands: [{
      type: "repeat", source: "visits", count: { type: "value", value: 4 },
      body: {
        type: "call", source: "frame", bindings: [{ type: "input", source: "sample", target: "measure" }],
        definition: {
          name: "frame", parameters: [{ type: "opaque", name: "measure" }],
          commands: [{ type: "opaque", source: "read", input: "measure" }], outputs: [0],
        },
      },
    }],
    outputs: [0],
  });
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([{ type: "opaque", name: "sample", read: (): number => ++reads === 3 ? NaN : reads }]);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.path, "roots[0].commands[0].body.definition.commands[0].input");
  assert.deepEqual(result.errors[0]!.occurrence, { root: 0, path: [0, 0], iterations: [2] });
  assert.equal(reads, 3);
  assert.equal(result.value?.length, 2);
});

test("finite opposite extremes have a finite midpoint and invalid sample clocks never escape as poses", (): void => {
  const plan: IAutoMovieMotionPlan = compile({
    name: "position", parameters: [{ type: "seconds", name: "open" }, { type: "seconds", name: "close" }],
    commands: [{
      type: "curve", source: "translate", start: "open", end: "close", shape: "linear",
      keys: { type: "position", channel: { type: "position", name: "root", entity: "point", frame: "world" },
        from: { x: Number.MAX_VALUE, y: 0, z: 0 }, to: { x: -Number.MAX_VALUE, y: 2, z: 0 } },
    }], outputs: [0],
  });
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([{ type: "seconds", name: "open", value: 0 }, { type: "seconds", name: "close", value: 1 }]);
  assert.ok(result.success);
  const track: IAutoMovieMotionOutput = result.value[0]!;
  assert.ok(track.type === "track" && track.value.type === "position");
  assert.deepEqual(track.value.at(0.5), { x: 0, y: 1, z: 0 });
  assert.throws((): unknown => track.value.at(NaN), RangeError);
});

test("each independently invalid literal is diagnosed before any operand read", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [{
    name: "invalid", parameters: [], commands: [
      { type: "compute", source: "sum", operator: "add", left: { type: "value", value: Infinity },
        right: { type: "value", value: NaN } },
      { type: "check", source: "limit", minimum: NaN, maximum: -Infinity, input: { type: "slot", slot: 0 } },
    ], outputs: [1],
  }] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((issue: IAutoMovieMotionProgramError): string => issue.path), [
    "roots[0].commands[0].left.value", "roots[0].commands[0].right.value",
    "roots[0].commands[1].minimum", "roots[0].commands[1].maximum",
  ]);
});
