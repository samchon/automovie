import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, qclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieProductionCheckMeasurement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { gripMiss } from "../../internal/export/gripMiss";
import { checkPropDeliveries } from "../export/checkPropDeliveries";
import { createExportProp } from "../export/createExportProp";
import { prepareExportHandover } from "../export/prepareExportHandover";
import { ordinaryPropExchange } from "./ordinaryPropExchange";

/**
 * Verify holds and timing across a counter using the public SDK.
 *
 * Scenarios, with the stock average man as giver and receiver:
 *
 * 1. Bounded (`widen: false`) and widened exchanges agree on the placed,
 *    released, closed, lifted and join times. The giver lifts the carton, holds
 *    it for 0.8 s, sets it on the counter mark and lets go 0.2 s after the touch.
 *    The receiver begins when the giver's hand is back, and holds the carton for
 *    0.6 s from the join.
 * 2. In the middle of each hold both feet stand where they stood at first, and the
 *    left hand is at the carton's own bar (giver left, receiver right). At the join
 *    the carton is 0.1 m over the mark in both exchanges. The giver holds it until
 *    it lets go, the receiver from its grip to the end.
 * 3. The receiver-lift measurement equals the witness's lift and meets its
 *    minimum. External players preserve the carton and bottle handle geometry.
 * 4. Withdrawing and an unavailable receiver refuse the witness and its
 *    measurement with the same reason.
 */
export async function test_e2e_prop_exchange_ordinary_prop_exchange(): Promise<void> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    await exchange(compiler);
  } finally {
    compiler.close();
  }
}

async function exchange(compiler: AutoMovieCompiler): Promise<void> {
  const { counterMark, exchangeChecks, heading, holdsOf, initialHold, lift, prepareExchange, resultHold, transferWitness } = ordinaryPropExchange;
  const location: IAutoMovieCompilerLocation = {
    file: "test_e2e_prop_exchange_ordinary_prop_exchange.ts",
    line: 51,
    column: 3,
  };
  const body = sdkBody("prop-exchange-body");
  const carton = AutoMovieArchetypeBox.create({
    id: "carton",
    location,
    width: 0.43,
    height: 0.33,
    depth: 0.36,
    mass: 0.6,
    load: 0,
    sideHandles: true,
  });
  const { radius } = AutoMovieArchetypeBox.BUILD.bar;
  const bounded = prepareExchange({
    compiler,
    body,
    carton,
    radius,
    widen: false,
  });
  const wide = prepareExchange({ compiler, body, carton, radius });
  const observed = transferWitness(bounded);
  const end: number = wide.motion.interval.end;

  // 1. The bounded and widened films share the exchange's times and chain its segments.
  const widened = transferWitness(wide);
  for (
    const time of
    ["placed", "released", "closed", "lifted", "join"] as const
  )
    assert.ok(nclose(observed[time], widened[time], SECOND_ERROR), time);
  assert.ok(
    nclose(
      wide.second("sets/begin") - wide.second("picks/end"),
      initialHold,
      SECOND_ERROR,
    ),
  );
  assert.ok(
    nclose(wide.second("takes/begin"), wide.second("sets/end"), SECOND_ERROR),
  );
  assert.ok(nclose(widened.released - widened.placed, 0.2, SECOND_ERROR));
  assert.ok(nclose(end - widened.join, resultHold, SECOND_ERROR));
  assert.ok(nclose(bounded.motion.interval.end, observed.join, SECOND_ERROR));

  // 2. Planted holds on the carton's own bar, its holders and the lift.
  for (const [person, bar, second] of [
    [
      "giver",
      "left",
      (wide.second("picks/end") + wide.second("sets/begin")) / 2,
    ],
    ["receiver", "right", (widened.join + end) / 2],
  ] as const) {
    for (const sole of ["leftSole", "rightSole"]) {
      const moved: number = AutoMovieGeometryVector3.distance(
        wide.place(person, sole, 0).position,
        wide.place(person, sole, second).position,
      );
      assert.ok(
        moved <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        `The ${sole} of the ${person} moves ${moved} m.`,
      );
    }
    const miss: number = gripMiss(
      wide,
      {
        person,
        side: "left",
        before: radius,
        thing: carton.id,
        part: bar,
        at: { x: 0, y: 0, z: 0 },
      },
      second,
    );
    assert.ok(
      miss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `The hand of the ${person} is ${miss} m beside the ${bar} bar.`,
    );
  }
  const turned: number = (heading * Math.PI) / 360;
  for (const played of [bounded, wide]) {
    const { position, rotation }: IAutoMovieRigidTransform = played.place(
      carton.id,
      null,
      observed.join,
    );
    assert.ok(
      AutoMovieGeometryVector3.distance(position, { ...counterMark, y: counterMark.y + lift }) <= PLACE_ERROR,
    );
    assert.ok(
      qclose(
        rotation,
        { x: 0, y: Math.sin(turned), z: 0, w: Math.cos(turned) },
        TURN_ERROR,
      ),
    );
  }
  const holds = holdsOf(wide);
  assert.deepEqual(
    holds.map(({ person }) => person),
    ["giver", "receiver"],
  );
  const [giverHold, receiverHold] = holds;
  assert.ok(
    nclose(giverHold!.start, wide.second("picks/contact"), SECOND_ERROR),
  );
  assert.ok(nclose(giverHold!.end, widened.released, SECOND_ERROR));
  assert.ok(nclose(receiverHold!.start, widened.closed, SECOND_ERROR));
  assert.ok(nclose(receiverHold!.end, end, SECOND_ERROR));
  assert.ok(nclose(observed.liftMetres, lift, 0.01));

  // 3. The receiver-lift measurement reads the witness's lift and meets its minimum.
  await checkPropDeliveries([
    createExportProp(compiler, carton, wide, {
      left: "left-handle",
      right: "right-handle",
    }),
    prepareExportHandover(compiler),
  ]);
  const measurement = exchangeChecks(() => wide, ["pnpm-lock.yaml"]).checks.find(
    ({ id }) => id === "receiver-lift",
  ) as IAutoMovieProductionCheckMeasurement;
  const measured: number = (await measurement.measure(".")) as number;
  assert.equal(measured, widened.liftMetres);
  assert.ok(
    measured >= measurement.minimum!,
    `lift ${measured} m below ${measurement.minimum} m`,
  );

  // 4. Handoffs that do not happen supply no witness or measurement.
  for (const [passage, reason] of [
    ["withdraw", /set-down or take occurrence/u],
    ["receiver-unavailable", /receiver participant/u],
  ] as const) {
    const prepare = () => prepareExchange({
      compiler,
      body,
      carton,
      radius,
      passage,
    });
    assert.throws(() => transferWitness(prepare()), reason);
    const refused = exchangeChecks(prepare, []).checks.find(
      ({ id }) => id === "receiver-lift",
    ) as IAutoMovieProductionCheckMeasurement;
    assert.throws(() => refused.measure("."), reason);
  }
}

/** Seconds of agreement between film clocks that read the same authored times. */
const SECOND_ERROR: number = 1e-9;

/** Metres and degrees by which the staging lets a declared place be missed, the degrees as a quaternion component. */
const PLACE_ERROR: number = 0.001;
const TURN_ERROR: number = Math.sin((0.5 * Math.PI) / 360);
