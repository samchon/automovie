import type { IAutoMovieProductionReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import type { IFilmBodies } from "./IFilmBodies";
import { prepareFilmBodies } from "./prepareFilmBodies";

/** A model that keeps the last x of its root, or null while it is hidden. */
function model(lists: Partial<IAutoMovieRenderFilmProduction.IStagedBody> = {}): IAutoMovieRenderFilmProduction.IStagedBody & { readonly at: () => number | null } {
  let x: number | null = null;
  return { ...lists, at: () => x, write: (sample): void => void (x = sample.type === "present" ? sample.frames[0]! : null) };
}

function codes(bodies: IFilmBodies): readonly (readonly [string, string])[] {
  return bodies.diagnostics().findings.map(({ code, paths }) => [paths[0]!, code] as const);
}

function edit(): IAutoMovieProductionReader {
  return createTestProduction(["a", "b", "c"].map((shot) => ({ shot, duration: 1 })), 4);
}

describe("prepareFilmBodies", (): void => {
  test("writes the bodies of the play that is shown and hides those of the play before", (): void => {
    const cart = model();
    const horse = model();
    const asked: string[] = [];
    const bodies: IFilmBodies = prepareFilmBodies(
      stageTestProduction(edit(), { "play-0": { bodies: ["cart"] }, "play-1": { bodies: ["cart", "horse"] } }),
      (entryId): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> => {
        asked.push(entryId);
        return entryId === "play-0" ? { cart } : { cart, horse };
      })!;
    const seen = (seconds: number): readonly (number | null)[] => {
      bodies.place(seconds);
      return [cart.at(), horse.at()];
    };
    assert.deepEqual(seen(0.25), [0.25, null]);
    assert.deepEqual(seen(1.5), [0.5, 0.5]);
    // The last play is performed, so no body of a staging stands in it.
    assert.deepEqual(seen(2.5), [null, null]);
    assert.deepEqual(seen(0.5), [0.5, null]);
    assert.deepEqual(asked, ["play-0", "play-1"]);
    assert.deepEqual(codes(bodies), []);
    // A placed shot names its own play.
    bodies.place(1.25, { shot: "b", time: 0.25 });
    assert.equal(horse.at(), 0.25);
  });

  test("names a present body without a model and what a model does not show", (): void => {
    const bodies: IFilmBodies = prepareFilmBodies(
      stageTestProduction(edit(), {
        "play-0": { bodies: ["cart", "horse", "dog"], gone: ["dog"] }, "play-1": { bodies: ["flag"] },
      }),
      (entryId): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> => entryId === "play-1" ? {} : {
        cart: model({ bare: ["axle"], silent: [], loose: ["tarp", "rope"] }), crow: model(),
      })!;
    bodies.place(0.5);
    assert.deepEqual(codes(bodies), [
      ["cart", "links-undrawn"], ["cart", "loose-undrawn"], ["horse", "body-undrawn"], ["crow", "body-unknown"],
    ]);
    const { findings, coverage } = bodies.diagnostics();
    assert.match(findings[1]!.message, /tarp, rope/u);
    // The picture is given with what it lacks.
    assert.ok(findings.every(({ blocks }) => blocks === false));
    assert.deepEqual(coverage.map(({ key }) => key), findings.map(({ key }) => key));
    bodies.place(1.5);
    assert.deepEqual(codes(bodies), [["flag", "body-undrawn"]]);
    bodies.place(2.5);
    assert.deepEqual(codes(bodies), []);
  });

  test("names every body of a film that supplies no model, and has nothing to do without a staging", (): void => {
    const bodies: IFilmBodies = prepareFilmBodies(stageTestProduction(edit(), { "play-0": { bodies: ["cart"] } }))!;
    bodies.place(0);
    assert.deepEqual(codes(bodies), [["cart", "body-undrawn"]]);
    assert.equal(prepareFilmBodies(edit(), () => ({})), undefined);
  });
});
