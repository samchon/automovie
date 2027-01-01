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

  for (const registered of [false, true])
    test(`the ${registered ? "registered" : "inline"} book keeps scene aliases, default mass and detached readers`, () => {
      const declaration = AutoMovieArchetypePart.model("book", AutoMovieArchetypePart.use(
        AutoMovieArchetypeBook.part(), {
          slot: {
            demand: { sites: { bookmark: {}, grip: {} } },
            names: { sites: { bookmark: "page-edge", grip: "face" } },
          },
        },
      ));
      const executed: string[] = [];
      const session = new AutoMovieCompiler({
        observe({ type, name }) { if (type === "execute") executed.push(name); },
      });
      const readers: IAutoMoviePreparedModelReader[] = [];
      try {
        const model = (() => {
          try {
            if (registered) assert.ok(session.replace([declaration]).success);
            const source = registered ? { target: "part-model", id: "book" } as const : declaration;
            // Preparing by source selects the provider. A publication already
            // owns its mass and cannot expose an eager mass query here.
            executed.length = 0;
            const direct = session.model.prepare(source, {
              tables: ["pose"], sites: [], poseAffordances: "scene",
            });
            if (!direct.success) assert.fail(JSON.stringify(direct.errors));
            readers.push(direct.value);
            assert.deepEqual(executed.filter((name) => name === "partModel.mass" || name === "partModel.bodyMass"), []);
            const publication = session.model.compile(source);
            if (!publication.success) assert.fail(JSON.stringify(publication.errors));
            assert.ok(executed.includes("partModel.mass"));
            const standard = session.model.prepare(publication.value, { tables: ["pose"], sites: [] });
            if (!standard.success) assert.fail(JSON.stringify(standard.errors));
            readers.push(standard.value);
            const projected = session.model.prepare(publication.value, {
              tables: ["pose"], sites: [], poseAffordances: "scene",
            });
            if (!projected.success) assert.fail(JSON.stringify(projected.errors));
            readers.push(projected.value);
            const prepared = prepareArchetypeModel(declaration, session);
            if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
            readers.push(prepared.value.reader as IAutoMoviePreparedModelReader);
            return prepared.value;
          } finally {
            session.close();
          }
        })();
        assert.ok(model.body && Math.abs(model.body.mass - 0.25) < 1e-12);
        const ids = model.affordances.map(({ id }) => id);
        assert.deepEqual([...ids].sort(), ["bookmark", "cover", "cover-edge", "edge", "face", "grip", "hinge", "page", "page-edge"]);
        assert.equal(ids.at(-1), "bookmark");
        const frames = [];
        for (const page of [0, 90, 9999, 0]) {
          const request = { type: "pose", state: { page: [page] } } as const;
          const standard = readers[1]!.read(request);
          const scene = model.reader.read(request);
          assert.deepEqual(readers[0]!.read(request), scene);
          assert.deepEqual(readers[2]!.read(request), scene);
          assert.equal(standard.success, page !== 9999);
          assert.equal(scene.success, standard.success);
          if (!standard.success && !scene.success) assert.deepEqual(scene.errors, standard.errors);
          assert.deepEqual(scene.warnings, standard.warnings);
          assert.ok(standard.value && scene.value);
          assert.deepEqual(scene.value.parts, standard.value.parts);
          assert.deepEqual(standard.value.affordances.map(({ id }) => id), ids.filter((id) => !["cover", "hinge", "page"].includes(id)));
          assert.deepEqual(scene.value.affordances.map(({ id }) => id), ids);
          const places = new Map(scene.value.affordances.map((place) => [place.id, place]));
          assert.deepEqual(places.get("bookmark"), { ...places.get("page-edge"), id: "bookmark" });
          assert.deepEqual(places.get("grip"), { ...places.get("face"), id: "grip" });
          if (page === 0 || page === 90) {
            // The 133 mm page swings about the spine at half thickness.
            const point = places.get("bookmark")!.frame.translation;
            const x = page === 0 ? 0.0665 : -0.0665;
            const y = page === 0 ? 0.012 : 0.145;
            assert.ok(Math.hypot(point.x - x, point.y - y, point.z) < 1e-12,
              JSON.stringify({ registered, page, point }));
          }
          frames.push(places.get("bookmark")!.frame);
        }
        assert.notDeepEqual(frames[0], frames[1]);
        assert.deepEqual(frames[0], frames[3]);
      } finally {
        for (const reader of readers) reader.close();
      }
      for (const reader of readers) {
        const stale = reader.read({ type: "pose", state: {} });
        assert.ok(!stale.success && stale.value === null);
        assert.equal(stale.errors[0]!.kind, "stale");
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
    const ids = preparedModel.affordances.map(({ id }) => id);
    assert.deepEqual([...ids].sort(), ["cover", "cover-edge", "edge", "face", "grip", "hinge", "page", "page-edge"]);
    assert.deepEqual(posedValue.affordances.map(({ id }) => id), ids);
    const partial = prepareArchetypeModel.pose(preparedModel, { hinge: [9999] });
    assert.ok(!partial.success && partial.value !== null);
    assert.deepEqual(partial.value.affordances.map(({ id }) => id), ids);
    const recovered = prepareArchetypeModel.pose(partial.value, { hinge: [0] });
    if (!recovered.success) assert.fail(JSON.stringify(recovered.errors));
    assert.deepEqual(recovered.value.affordances.map(({ id }) => id), ids);
    assert.deepEqual(recovered.value.parts, preparedModel.parts);
  });
});
