import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "../../index";
import { readAuthoredHumanMotion } from "../action-placement/readAuthoredHumanMotion";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { preparePacedHumanPhases } from "../motion-compiler/timing/preparePacedHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { extendHumanAuthoringContext } from "./extendHumanAuthoringContext";
import { preserveHumanSettlement } from "./preserveHumanSettlement";

type Mode = "unread" | "direct" | "over" | "nested" | "paced" | "paced-unread";
const modes: readonly Mode[] = ["unread", "direct", "over", "nested", "paced", "paced-unread"] as const;
test.each(modes)(
  "settles a layered stand only when the template reads settlement (%s)",
  async (mode: Mode): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const attempts: string[] = [];
    const read: boolean = mode !== "unread" && mode !== "paced-unread";
    const state: HumanPerformanceState = new HumanPerformanceState({
      seed: "stand",
      performers: [{
        subject: "walker",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("walker").play({
        name: "stand",
        params: { hold: 1.5, sway: 0 },
        template(
          context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
        ): ReturnType<typeof AutoMovieMotionHumanEveryday.stand> {
          if (mode === "paced" || mode === "paced-unread")
            return preparePacedHumanPhases(context, (entered: typeof context): ReturnType<typeof AutoMovieMotionHumanEveryday.stand> => {
              assert.equal(entered.params, context.params);
              return stand(entered);
            });
          const first: IAutoMovieMotionHumanActionContext = mode === "direct"
            ? context
            : extendHumanAuthoringContext(context, []);
          const layer: IAutoMovieMotionHumanActionContext = mode === "nested"
            ? extendHumanAuthoringContext(first, [])
            : first;
          return stand(layer);
          function stand(active: IAutoMovieMotionHumanActionContext): ReturnType<typeof AutoMovieMotionHumanEveryday.stand> {
            const family: string = read && active.settled === true ? "settled" : "initial";
            attempts.push(family);
            const result: ReturnType<typeof AutoMovieMotionHumanEveryday.stand> =
              AutoMovieMotionHumanEveryday.stand(context);
            assert.ok(result.success);
            result.value.family = family;
            return result;
          }
        },
      }).node,
    });
    assert.deepEqual(state.diagnostics, []);
    assert.deepEqual(attempts, read ? ["initial", "settled"] : ["initial"]);
    assert.equal(state.people[0]!.segments[0]!.motion.family, read ? "settled" : "initial");
  },
);

test("a kneel observes settlement through the base command's parameter binding", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {
    kind: "one", knee: "right", hold: 0.5, rise: false,
  });
  delete context.settled;
  let observed: boolean = false;
  const result: ReturnType<typeof readAuthoredHumanMotion> =
    readAuthoredHumanMotion(context, AutoMovieMotionHumanEveryday.kneel, (): void => {
      observed = true;
    });
  assert.ok(result.success);
  assert.ok(observed);
});

test("extends enumerable settlement as a value and leaves the caller's getter intact", async (): Promise<void> => {
  const { context }: Awaited<ReturnType<typeof standingPerformanceState>> = await standingPerformanceState();
  let reads: number = 0;
  const source: IAutoMovieMotionHumanActionContext = {
    ...context,
    get settled(): true {
      ++reads;
      return true;
    },
  };
  const extended: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(source, []);
  assert.equal(reads, 1);
  assert.equal(extended.settled, true);
  assert.equal(reads, 1);
  assert.equal(source.settled, true);
  assert.equal(reads, 2);
});

test("making the placement observer enumerable gives it ordinary spread semantics", async (): Promise<void> => {
  const { context, state }: Awaited<ReturnType<typeof standingPerformanceState>> = await standingPerformanceState();
  const source: IAutoMovieMotionHumanActionContext = { ...context };
  delete source.settled;
  let reads: number = 0;
  readAuthoredHumanMotion(source, (active: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
    const observer: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(active, "settled");
    assert.ok(observer?.get);
    Object.defineProperty(active, "settled", { enumerable: true });
    assert.equal(Object.getOwnPropertyDescriptor(active, "settled")?.get, observer.get);
    const layer: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(active, []);
    assert.equal(reads, 1);
    assert.ok(Object.hasOwn(layer, "settled"));
    assert.equal(Object.getOwnPropertyDescriptor(layer, "settled")?.get, undefined);
    assert.equal(layer.settled, undefined);
    // A projection that omits this enumerable field must not recover a
    // hidden observer just because its getter identity still matches.
    const omitted: IAutoMovieMotionHumanActionContext = { ...source };
    assert.ok(!Object.hasOwn(preserveHumanSettlement(active, omitted), "settled"));
    return state.people[0]!.segments[0]!.motion;
  }, (): void => {
    ++reads;
  });
  assert.equal(reads, 1);
});

test("a caller can remove or replace the hidden observer before extending the context", async (): Promise<void> => {
  const { context, state }: Awaited<ReturnType<typeof standingPerformanceState>> = await standingPerformanceState();
  const source: IAutoMovieMotionHumanActionContext = { ...context };
  delete source.settled;
  let reads: number = 0;
  readAuthoredHumanMotion(source, (active: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
    assert.ok(Object.getOwnPropertyDescriptor(active, "settled")?.get);
    delete active.settled;
    assert.ok(!Object.hasOwn(extendHumanAuthoringContext(active, []), "settled"));
    Object.defineProperty(active, "settled", {
      get(): never {
        throw new Error("A replacement is private to the caller.");
      },
    });
    assert.ok(!Object.hasOwn(extendHumanAuthoringContext(active, []), "settled"));
    return state.people[0]!.segments[0]!.motion;
  }, (): void => {
    ++reads;
  });
  assert.equal(reads, 0);
  assert.ok(!Object.hasOwn(source, "settled"));
});

test("extending an external proxy only inspects settlement during its ordinary spread", async (): Promise<void> => {
  const { context }: Awaited<ReturnType<typeof standingPerformanceState>> = await standingPerformanceState();
  const source: IAutoMovieMotionHumanActionContext = { ...context, settled: true };
  let probes: number = 0;
  const proxy: IAutoMovieMotionHumanActionContext = new Proxy(source, {
    getOwnPropertyDescriptor(target: IAutoMovieMotionHumanActionContext, key: string | symbol): PropertyDescriptor | undefined {
      if (key === "settled") ++probes;
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
  assert.equal(extendHumanAuthoringContext(proxy, []).settled, true);
  assert.equal(probes, 1);
});
