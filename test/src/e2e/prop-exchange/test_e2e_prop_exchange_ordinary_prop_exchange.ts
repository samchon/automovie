import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, qclose } from "@automovie/config";
import {
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";

import { SDK_MISS } from "../../fixtures/e2e-template-sdk/internal/SDK_MISS";
import { SDK_STAGE_TOLERANCE } from "../../fixtures/e2e-template-sdk/internal/SDK_STAGE_TOLERANCE";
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
 * 3. External players preserve the carton and bottle handle geometry.
 * 4. The giver alone holds the carton where the exchange is withdrawn and where
 *    there is no receiver.
 *
 * The compiler finds nothing in any of them, so the carton never jumps and stands or is held as
 * the staging states.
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
  const { counterMark, heading, holdsOf, initialHold, lift, prepareExchange, resultHold } = ordinaryPropExchange;
  const body = sdkBody("prop-exchange-body");
  const carton = AutoMovieArchetypeBox.create({
    id: "carton",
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
  const [observed, widened] = [bounded, wide].map(({ second }) => ({
    placed: second("sets/contact"),
    released: second("sets/leaves"),
    closed: second("takes/contact"),
    lifted: second("takes/lifts"),
    join: second("takes/end"),
  })) as [ITimes, ITimes];
  const end: number = wide.motion.interval.end;

  // 1. The bounded and widened films share the exchange's times and chain its segments.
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
        moved <= SDK_MISS,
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
      miss <= SDK_MISS,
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

  // 3. The delivered files keep the handles.
  await checkPropDeliveries([
    createExportProp(compiler, carton, wide, {
      left: "left-handle",
      right: "right-handle",
    }),
    prepareExportHandover(compiler),
  ]);

  // 4. Handoffs that do not happen leave the carton with the giver.
  for (const passage of ["withdraw", "receiver-unavailable"] as const)
    assert.deepEqual(
      holdsOf(prepareExchange({ compiler, body, carton, radius, passage })).map(({ person }) => person),
      ["giver"],
      passage,
    );
}

/** Seconds at which the exchange goes on. */
interface ITimes {
  readonly placed: number;
  readonly released: number;
  readonly closed: number;
  readonly lifted: number;
  readonly join: number;
}

/** Seconds of agreement between film clocks that read the same authored times. */
const SECOND_ERROR: number = 1e-9;

/** Metres and radians by which the staging lets a declared place or rotation be missed. */
const PLACE_ERROR: number = SDK_STAGE_TOLERANCE.distance;
const TURN_ERROR: number = (SDK_STAGE_TOLERANCE.angle * Math.PI) / 180;
