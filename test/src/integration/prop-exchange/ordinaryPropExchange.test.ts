import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieProductionCheckMeasurement } from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { build } from "esbuild";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "vitest";

import { MOTION_HUMAN_PEOPLE } from "../../internal/people/MOTION_HUMAN_PEOPLE";
import { registerTestModule } from "../../registerTestModule.mts";
import { workspaceSourcePlugins } from "../../workspaceSourcePlugins.mts";

interface IOrdinaryPropExchangeModule {
  exchangeChecks(
    prepare: () => unknown,
    dependencies: readonly string[],
  ): {
    checks: readonly { id: string }[];
  };
  prepareExchange(input: {
    body: ReturnType<typeof AutoMovieMotionHumanBody.create>;
    carton: ReturnType<typeof AutoMovieMotionHumanObject.prop>;
    passage?: string;
  }): unknown;
  prepareIndependentSetup(
    body: ReturnType<typeof AutoMovieMotionHumanBody.create>,
  ): unknown;
  transferWitness(prepared: unknown): {
    placed: number;
    released: number;
    closed: number;
    lifted: number;
    join: number;
    liftMetres: number;
  };
}

async function loadOrdinaryPropExchange(): Promise<IOrdinaryPropExchangeModule> {
  const samplePath: string = path.resolve(
    __dirname,
    "../../../../packages/template/scaffold/instructions/.agents/skills/motion/compose/ordinary-prop-exchange.ts",
  );
  const { outputFiles } = await build({
    stdin: {
      contents: fs.readFileSync(samplePath, "utf8"),
      resolveDir: __dirname,
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    target: "node22",
    plugins: workspaceSourcePlugins,
  });
  const mod = registerTestModule(
    path.join(__dirname, ".ordinary-prop-exchange.mjs"),
    outputFiles[0]!.text,
  );
  try {
    return (await import(/* @vite-ignore */ mod.url)) as IOrdinaryPropExchangeModule;
  } finally {
    mod.deregister();
  }
}

/*
 * The scaffold ships the ordinary prop exchange as an instruction a production
 * follows: a Motions performance hands over a carton that Archetypes builds.
 * Neither package depends on the other, so only this composition, made through
 * both public facades as the instruction's adapter makes it, shows that the
 * carton rests on the counter and that the receiver lifts it.
 */
void describe("ordinary prop exchange", () => {
  void test("rests the carton on the counter, lifts it with the receiver and withholds the witness from the other passages", async () => {
    const {
      exchangeChecks,
      prepareExchange,
      prepareIndependentSetup,
      transferWitness,
    } = await loadOrdinaryPropExchange();

    // The instruction's adapter, with the stock average man as both performers.
    const person = MOTION_HUMAN_PEOPLE["m-average"];
    const canonical = AutoMovieHumanCanonicalBody.prepare(person.params, {
      id: "prop-exchange-body",
      mass: person.mass,
    });
    const body = AutoMovieMotionHumanBody.create(
      canonical.skeleton,
      canonical.profile,
      canonical.anthropometry,
    );
    const cartonModel = AutoMovieArchetypeBox.create({
      id: "carton",
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    });
    const carton = AutoMovieMotionHumanObject.prop("carton", cartonModel, {
      at: { x: 0, y: 0.8, z: 0.45 },
      yaw: 0,
    });
    const prepare = () => prepareExchange({ body, carton });

    // The witness refuses a carton more than 0.01 m from the counter mark.
    const witness = transferWitness(prepare());
    assert.ok(
      witness.placed < witness.released && witness.released < witness.closed,
    );
    assert.ok(
      witness.closed < witness.lifted &&
        witness.lifted <= witness.join &&
        witness.join < 8,
    );
    const lift = exchangeChecks(prepare, ["pnpm-lock.yaml"]).checks.find(
      ({ id }) => id === "receiver-lift",
    ) as IAutoMovieProductionCheckMeasurement;
    const measured: number = await lift.measure("");
    assert.equal(measured, witness.liftMetres);
    assert.ok(
      measured >= lift.minimum!,
      `lift ${measured} m below ${lift.minimum} m`,
    );

    assert.throws(
      () =>
        transferWitness(
          prepareExchange({ body, carton, passage: "withdraw" }),
        ),
      /set-down or take occurrence/u,
    );
    assert.throws(
      () =>
        transferWitness(
          prepareExchange({ body, carton, passage: "receiver-unavailable" }),
        ),
      /receiver participant/u,
    );
    assert.throws(() => prepareIndependentSetup(body));
  });
});
