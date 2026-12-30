import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import { test } from "vitest";

import { FigureWork } from "./FigureWork";
import type { IFigure } from "./IPerson";
import { describeFigure } from "./describeFigure";

const adult = { sex: "male", age: 30, height: 175, weight: 76 } as const;
const taller = { ...adult, height: 176 };

test("each edit keeps independent query counts and closes nested work on its own record", () => {
  const first = new FigureWork();
  const surface = { name: "human.skinSurface", entry: "figure", revision: 1, type: "service" } as const;
  const close: (() => void)[] = [];
  first.observe({ ...surface, name: "human.boundSkin" }, (done) => close.push(done));
  first.observe(surface, (done) => close.push(done));
  assert.deepEqual(first.queryMs, {});
  close.pop()!();
  assert.deepEqual(Object.keys(first.queryMs), ["human.skinSurface"]);
  close.pop()!();
  const edit = new FigureWork();
  edit.observe({ ...surface, type: "reuse" });
  edit.observe({ ...surface, type: "verify" });
  edit.observe({ ...surface, type: "execute", name: "human.worn" }, (done) => done());
  const saved = structuredClone(edit);
  assert.equal(saved.execute, 1);
  assert.equal(saved.reuse, 1);
  assert.equal(saved.verify, 1);
  assert.deepEqual(Object.keys(saved.queryMs), ["human.worn"]);
  assert.equal(first.service, 2);
  assert.equal(first.execute, 0);
  assert.equal(first.reuse, 0);
  assert.deepEqual(Object.keys(first.queryMs), ["human.skinSurface", "human.boundSkin"]);
});

test("independent slider preparations execute again for changed and repeated measurements before binding or painting", () => {
  function prepare(figure: IFigure, local = false) {
    const work = new FigureWork();
    const compiler = new AutoMovieCompiler({ observe: (event, close) => work.observe(event, close) });
    const skin = {
      type: "skin", id: "figure", detail: "draw",
      human: { type: "human", id: "figure", ...describeFigure(figure) },
    } as const;
    try {
      const replaced = compiler.replace([skin]);
      if (!replaced.success) assert.fail(JSON.stringify(replaced.errors));
      const result = compiler.model.product(
        local ? skin : { target: "skin", id: skin.id }, { type: "skinPreparation" },
      );
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.equal(result.value.parameters.body.anatomy.stature, figure.height * 10);
      assert.ok("human.parameterRig" in work.queryMs);
      assert.equal(work.queryMs["human.skinSurface"], undefined);
      assert.equal(work.queryMs["human.boundSkin"], undefined);
      assert.equal(work.queryMs["human.skinPaint"], undefined);
      return result;
    } finally {
      compiler.close();
    }
  }
  const first = prepare(adult);
  const second = prepare(taller);
  assert.deepEqual(prepare(adult, true), first);
  assert.deepEqual(prepare(taller, true), second);
  assert.notDeepEqual(first.value.bind, second.value.bind);
  assert.deepEqual(prepare(taller), second);
  assert.deepEqual(prepare(adult), first);
});
