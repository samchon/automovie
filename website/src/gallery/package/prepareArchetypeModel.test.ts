import { AutoMovieArchetypeBook, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { prepareArchetypeModel } from "./prepareArchetypeModel";

type ReadResult = ReturnType<IAutoMovieModelReader["read"]>;

/** Wrap a reader with call recording without mutating the frozen public reader. */
function recording(
  reader: IAutoMovieModelReader,
  replace?: (request: IAutoMovieModelReader.IRequest) => ReadResult,
): {
  readonly wrapped: IAutoMovieModelReader;
  readonly calls: IAutoMovieModelReader.IRequest[];
  readonly batches: () => number;
} {
  const calls: IAutoMovieModelReader.IRequest[] = [];
  let batches = 0;
  const wrapped: IAutoMovieModelReader = {
    joints: reader.joints,
    read: (<Request extends IAutoMovieModelReader.IRequest>(request: Request) => {
      calls.push(request);
      return (replace?.(request) ?? reader.read(request)) as ReadResult;
    }) as IAutoMovieModelReader["read"],
    batch: (<const Requests extends readonly IAutoMovieModelReader.IRequest[]>(
      requests: Requests,
    ) => {
      ++batches;
      return reader.batch(requests);
    }) as IAutoMovieModelReader["batch"],
  };
  return { wrapped, calls, batches: (): number => batches };
}

describe("prepareArchetypeModel.pose", (): void => {
  const chopsticks = ArchetypeRegistry.get("createChopsticks");
  assert.ok(chopsticks !== undefined);
  const built = ArchetypeRegistry.construct(chopsticks, { id: "sticks" });
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  const model: prepareArchetypeModel.IModel = built.value;
  assert.ok(model !== null);
  const hinge = model.affordances.find(({ id }): boolean => id === "pinch");
  if (hinge === undefined || hinge.kind !== "hinge" || hinge.travel === undefined || !(hinge.travel > 0))
    assert.fail("the chopsticks expose a finite pinch hinge travel");
  const travel: number = hinge.travel!;
  const closed = prepareArchetypeModel.pose(model, { pinch: [travel] });
  const rest = prepareArchetypeModel.pose(model, {});
  if (!closed.success || !rest.success) assert.fail("rest and full-travel poses are accepted");
  const closedValue = closed.value;
  const restValue = rest.value;
  assert.ok(closedValue !== null && restValue !== null);

  test("passes through the reader's posed sample and findings without local clamping or probing", (): void => {
    assert.notDeepEqual(closedValue.parts, restValue.parts);
    for (const pinch of [2 * travel, -travel] as const) {
      const request = { type: "pose", state: { pinch: [pinch] } } as const;
      const direct = model.reader.read(request);
      if (direct.success) assert.fail(`${pinch} is reported`);
      assert.ok(direct.errors.length > 0, `${pinch} has findings`);
      const directValue = direct.value;
      assert.ok(directValue !== null);
      const recorder = recording(model.reader);
      const input: prepareArchetypeModel.IModel = { ...model, reader: recorder.wrapped };
      const posed = prepareArchetypeModel.pose(input, { pinch: [pinch] });
      assert.deepEqual(recorder.calls, [request]);
      assert.equal(recorder.batches(), 0);
      if (posed.success) assert.fail(`${pinch} is reported through the pose`);
      assert.deepEqual(posed.errors, direct.errors);
      assert.deepEqual(posed.warnings, direct.warnings);
      const posedValue = posed.value;
      assert.ok(posedValue !== null);
      assert.deepEqual(posedValue.parts, directValue.parts);
      assert.deepEqual(posedValue.affordances, directValue.affordances);
    }
  });

  test("keeps the current model when the reader fails without a fallback pose", (): void => {
    const request = { type: "pose", state: { pinch: [2 * travel] } } as const;
    const direct = model.reader.read(request);
    if (direct.success) assert.fail("the out-of-range pose is reported");
    assert.ok(direct.errors.length > 0);
    const failure: ReadResult = {
      success: false,
      value: null,
      errors: direct.errors,
      warnings: direct.errors,
    } as unknown as ReadResult;
    const recorder = recording(model.reader, () => failure);
    const input: prepareArchetypeModel.IModel = { ...model, reader: recorder.wrapped };
    const posed = prepareArchetypeModel.pose(input, { pinch: [2 * travel] });
    assert.deepEqual(recorder.calls, [request]);
    assert.equal(recorder.batches(), 0);
    if (posed.success) assert.fail("a failure without a fallback is reported");
    assert.equal(posed.value, input);
    assert.deepEqual(posed.errors, direct.errors);
    assert.deepEqual(posed.warnings, direct.errors);
  });

  test("keeps the current model when a closed reader returns no pose", (): void => {
    const declaration = AutoMovieArchetypePart.model(
      "book",
      AutoMovieArchetypePart.use(AutoMovieArchetypeBook.part()),
    );
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    let preparedModel: prepareArchetypeModel.IModel | undefined;
    try {
      const prepared = prepareArchetypeModel(declaration, session);
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const value = prepared.value;
      assert.ok(value !== null);
      preparedModel = value;
    } finally {
      session.close();
      if (preparedModel !== undefined)
        (preparedModel.reader as IAutoMoviePreparedModelReader).close();
    }
    if (preparedModel === undefined) assert.fail("the model was prepared");
    const direct = preparedModel.reader.read({ type: "pose", state: { hinge: [90] } });
    if (direct.success) assert.fail("the closed reader reports a stale finding");
    assert.equal(direct.value, null);
    assert.ok(direct.errors.length > 0);
    assert.equal(direct.errors[0]!.producer, "model.reader");
    assert.equal(direct.errors[0]!.kind, "stale");
    const posed = prepareArchetypeModel.pose(preparedModel, { hinge: [90] });
    if (posed.success) assert.fail("the closed reader reports a stale finding");
    assert.equal(posed.value, preparedModel);
    assert.deepEqual(posed.errors, direct.errors);
    assert.deepEqual(posed.warnings, direct.warnings);
  });

  test("a joint the model does not have is reported and the others keep their pose", (): void => {
    for (const state of [{ wing: [1], pinch: [travel] }, { pinch: [travel], wing: [1] }]) {
      const posed = prepareArchetypeModel.pose(model, state);
      if (posed.success) assert.fail("the unknown joint is reported");
      assert.ok(posed.errors.length > 0);
      const posedValue = posed.value;
      assert.ok(posedValue !== null);
      assert.deepEqual(posedValue.parts, closedValue.parts);
    }
  });

  test("reuses a supplied compiler session without closing it", (): void => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const closeSpy = vi.spyOn(session, "close");
    try {
      const first = ArchetypeRegistry.construct(chopsticks, { id: "sticks-a" }, undefined, session);
      const second = ArchetypeRegistry.construct(chopsticks, { id: "sticks-b" }, undefined, session);
      assert.ok(first.success && second.success);
      assert.equal(closeSpy.mock.calls.length, 0);
    } finally {
      closeSpy.mockRestore();
      session.close();
    }
  });

  test("compiles and poses a part-model declaration", (): void => {
    const declaration = AutoMovieArchetypePart.model(
      "book",
      AutoMovieArchetypePart.use(AutoMovieArchetypeBook.part()),
    );
    const prepared = prepareArchetypeModel(declaration);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const preparedModel = prepared.value;
    assert.ok(preparedModel !== null);
    const hinge = preparedModel.reader.joints.find(({ id }): boolean => id === "hinge");
    assert.ok(hinge !== undefined);
    const posed = prepareArchetypeModel.pose(preparedModel, { hinge: [90] });
    if (!posed.success) assert.fail(JSON.stringify(posed.errors));
    const posedValue = posed.value;
    assert.ok(posedValue !== null);
    assert.notDeepEqual(posedValue.parts, preparedModel.parts);
  });
});
