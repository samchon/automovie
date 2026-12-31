import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import { disturbsPlacedSteps } from "./disturbsPlacedSteps";
import { readPlacedSteps } from "./readPlacedSteps";

describe("readPlacedSteps", (): void => {
  const gap: IAutoMovieRenderDrawScene.IPlacedStep = {
    id: "gap",
    phase: "observe",
    disturbedBy: AutoMovieRenderInspectionEffect.GEOMETRY,
    run: (): undefined => undefined,
  };

  test("reads each placed id once including the first duplicate", (): void => {
    const counts = [8, 16].map((size) => {
      let reads = 0;
      const placedSteps = Array.from({ length: size }, (_, at) => ({
        ...gap, get id(): string { ++reads; return String(at); },
      }));
      const result = readPlacedSteps({ placedSteps });
      const first = reads;
      for (const [at, entry] of placedSteps.entries()) assert.equal(result[at], entry);
      reads = 0;
      assert.throws(() => readPlacedSteps({ placedSteps: [...placedSteps, placedSteps[0]!, gap] }),
        /Two placed steps have the id "0"/u);
      return [first, reads];
    });
    assert.deepEqual(counts, [[8, 9], [16, 17]]);
  });

  test("lists the observation, the subject's own steps and the drawing work in order", (): void => {
    assert.deepEqual(readPlacedSteps({}), []);
    assert.deepEqual(
      readPlacedSteps({
        inspectPlaced: ({ time }) => ({
          scope: "s",
          time,
          findings: [],
          coverage: [],
        }),
        placedSteps: [gap],
        beforeDraw: (): void => {},
      }).map(({ id, phase }): string => `${phase} ${id}`),
      ["observe inspectPlaced", "observe gap", "prepare beforeDraw"],
    );
  });

  test("keeps a subject's list until a function or a step changes", (): void => {
    let reads: number = 0;
    const step = (id: string): IAutoMovieRenderDrawScene.IPlacedStep => ({
      ...gap,
      get id(): string {
        ++reads;
        return id;
      },
    });
    const steps: IAutoMovieRenderDrawScene.IPlacedStep[] = [step("a"), step("b")];
    const subject: Pick<IAutoMovieRenderDrawScene, "placedSteps" | "beforeDraw"> = {
      placedSteps: steps,
      beforeDraw: (): void => {},
    };
    const first = readPlacedSteps(subject);
    reads = 0;
    assert.equal(readPlacedSteps(subject), first);
    assert.equal(reads, 0);

    // A step changed in place, another function and another list each rebuild it.
    steps[1] = step("c");
    const changed = readPlacedSteps(subject);
    assert.deepEqual(changed.map(({ id }) => id), ["a", "c", "beforeDraw"]);
    subject.beforeDraw = undefined;
    assert.deepEqual(readPlacedSteps(subject).map(({ id }) => id), ["a", "c"]);
    steps.push(step("a"));
    assert.throws((): unknown => readPlacedSteps(subject), /Two placed steps have the id "a"/u);
    assert.throws((): unknown => readPlacedSteps(subject), /Two placed steps have the id "a"/u);
  });

  test("refuses two steps of one id", (): void => {
    assert.throws(
      (): unknown => readPlacedSteps({ placedSteps: [gap, gap] }),
      /Two placed steps have the id "gap"/u,
    );
    assert.throws(
      (): unknown =>
        readPlacedSteps({
          placedSteps: [{ ...gap, id: "beforeDraw" }],
          beforeDraw: (): void => {},
        }),
      /"beforeDraw"/u,
    );
  });

  test("is disturbed only by an effect that one of its steps names", (): void => {
    const { GEOMETRY, MATERIAL, SCREEN, VISIBILITY } =
      AutoMovieRenderInspectionEffect;
    const everything: number =
      AutoMovieRenderInspectionEffect.APPEARANCE | SCREEN;
    assert.equal(disturbsPlacedSteps({}, everything), false);
    assert.equal(disturbsPlacedSteps({ placedSteps: [gap] }, VISIBILITY), false);
    assert.equal(
      disturbsPlacedSteps({ placedSteps: [gap] }, VISIBILITY | GEOMETRY),
      true,
    );
    const mirror: Pick<IAutoMovieRenderDrawScene, "beforeDraw"> = {
      beforeDraw: (): void => {},
    };
    assert.equal(disturbsPlacedSteps(mirror, MATERIAL), true);
    assert.equal(disturbsPlacedSteps(mirror, SCREEN), false);
  });
});
