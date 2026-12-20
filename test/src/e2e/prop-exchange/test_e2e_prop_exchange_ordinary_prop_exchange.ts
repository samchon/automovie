import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionCheckMeasurement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { checkPropDeliveries } from "../export/checkPropDeliveries";
import { ordinaryPropExchange } from "./ordinaryPropExchange";

/**
 * Verify custody and timing across a counter using the public SDK.
 *
 * Scenarios, with the stock average man as giver and receiver:
 *
 * 1. Bounded (`widen: false`) and widened exchanges agree on the placed,
 *    released, closed, lifted and join times. The film chains a lead-in from
 *    0 to 0.8 s, the set-down, the take and a 0.6 s result from the join; the
 *    carton rests 0.2 s on the counter mark between release and the take.
 * 2. Each standing hold keeps both feet planted throughout and grips the
 *    carton's own handle with the left hand (giver left, receiver right), and
 *    the carton's frame at the widened result's entry equals the bounded frame
 *    at the join. Its holds are the giver's to the placement and the
 *    receiver's from the grip's closing, and the receiver lifts it 0.1 m.
 * 3. The receiver-lift measurement equals the witness's lift and meets its
 *    minimum. External players preserve the carton and bottle handle geometry.
 * 4. Withdrawing and an unavailable receiver refuse the witness and its
 *    measurement with the same reason, and an independent setup refuses a
 *    hold parameter while retaining the performer's opening pose.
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
  const {
    counterMark,
    exchangeChecks,
    prepareExchange,
    prepareIndependentSetup,
    transferWitness,
  } = ordinaryPropExchange;
  const location: IAutoMovieCompilerLocation = {
    file: "test_e2e_prop_exchange_ordinary_prop_exchange.ts", line: 51, column: 3,
  };
  const body = sdkBody("prop-exchange-body");
  const box = AutoMovieArchetypeBox.create({
    id: "carton", location,
    width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, load: 0, sideHandles: true,
  });
  const carton = AutoMovieMotionHumanObject.prop({
    id: "carton", location, subject: box,
    frame: { position: { x: 0, y: 0.8, z: 0.45 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const bounded = prepareExchange({ compiler, body, carton, widen: false });
  const wide = prepareExchange({ compiler, body, carton });
  const frame = (reader: IAutoMoviePerformanceReader, filmSecond: number): IAutoMovieRigidTransform => {
    const result = reader.prop("carton", { filmSecond });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  const observed = transferWitness(bounded);

  // 1. The bounded and widened films share the exchange's times and chain its segments.
  {
    const widened = transferWitness(wide);
    const opening = wide.read({ filmSecond: 0 });
    if (!opening.success) assert.fail(JSON.stringify(opening.errors));
    assert.deepEqual(
      opening.value.performers.map(({ id }) => id),
      ["giver", "receiver"],
    );
    for (const time of [
      "placed",
      "released",
      "closed",
      "lifted",
      "join",
    ] as const)
      assert.ok(nclose(observed[time], widened[time], SECOND_ERROR), time);
    assert.ok(
      observed.placed < observed.released &&
        observed.released < observed.closed &&
        observed.closed < observed.lifted &&
        observed.lifted <= observed.join &&
        observed.join < 8,
    );
  }
  const lead = wide.actions.find((row) => row.performer === "giver" && row.action === "lead-in")!;
  const setDown = wide.actions.find((row) => row.performer === "giver" && row.action === "set-down")!;
  const take = wide.actions.find((row) => row.performer === "receiver" && row.action === "take")!;
  const result = wide.actions.find((row) => row.performer === "receiver" && row.action === "result")!;
  assert.ok(nclose(lead.entry, 0, SECOND_ERROR));
  assert.ok(nclose(lead.interval.end, 0.8, SECOND_ERROR));
  assert.ok(nclose(setDown.entry, lead.interval.end, SECOND_ERROR));
  assert.ok(nclose(take.entry, setDown.interval.end, SECOND_ERROR));
  assert.ok(nclose(observed.released - observed.placed, 0.2, SECOND_ERROR));
  assert.ok(nclose(result.entry, observed.join, SECOND_ERROR));
  assert.ok(nclose(result.interval.end - result.entry, 0.6, SECOND_ERROR));

  // 2. Planted holds on the carton's own handle, custody and the lift.
  {
    for (const [actor, stand, own, other] of [
      ["giver", lead, "left", "right"],
      ["receiver", result, "right", "left"],
    ] as const) {
      assert.deepEqual(
        wide.custody.filter((row) => row.carrier === actor &&
          row.interval.start <= stand.entry && row.interval.end > stand.entry)
          .map(({ prop, site }) => [prop, site]),
        [["carton", "gripLeft"]],
      );
      assert.deepEqual(
        wide.contacts.filter((row) => row.performer === actor && row.action === stand.action)
          .filter(
            ({ kind, start, end, support }) =>
              kind === "plant" &&
              start === 0 &&
              end === 1 &&
              support.kind === "ground",
          )
          .map(({ part }) => part)
          .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
        ["leftFoot", "rightFoot"],
      );
      const middle: number = (stand.entry + stand.interval.end) / 2;
      const sample = wide.read({ filmSecond: middle });
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      const grip = sample.value.performers.find(({ id }) => id === actor)?.frames[0];
      assert.ok(grip?.type === "site" && grip.path[0] === "gripLeft");
      const socket: IAutoMovieVector3 = grip.world.translation;
      const near = wide.aim(actor, { kind: "prop", subject: "carton", point: own }, { filmSecond: middle });
      const far = wide.aim(actor, { kind: "prop", subject: "carton", point: other }, { filmSecond: middle });
      assert.ok(
        near.success,
        near.success ? undefined : JSON.stringify(near.errors),
      );
      assert.ok(
        far.success,
        far.success ? undefined : JSON.stringify(far.errors),
      );
      assert.ok(
        AutoMovieGeometryVector3.distance(socket, near.value.point) <
          AutoMovieGeometryVector3.distance(socket, far.value.point),
        `${actor} grips the ${own} handle`,
      );
    }
    const boundedFrame = frame(bounded, observed.join);
    const wideFrame = frame(wide, result.entry);
    assert.ok(
      vclose(wideFrame.position, boundedFrame.position, POSITION_ERROR),
    );
    assert.ok(
      qclose(wideFrame.rotation, boundedFrame.rotation, POSITION_ERROR),
    );
    const holds = wide.custody.filter(({ prop }) => prop === "carton");
    assert.deepEqual(
      holds.map(({ carrier, site }) => [carrier, site]),
      [
        ["giver", "gripLeft"],
        ["receiver", "gripLeft"],
      ],
    );
    const [giverHold, receiverHold] = holds;
    assert.ok(giverHold!.interval.start <= lead.entry);
    assert.ok(nclose(giverHold!.interval.end, observed.placed, SECOND_ERROR));
    assert.ok(nclose(receiverHold!.interval.start, observed.closed, SECOND_ERROR));
    assert.ok(receiverHold!.interval.end >= result.interval.end);
    assert.ok(
      vclose(
        frame(bounded, (observed.released + observed.closed) / 2)
          .position,
        counterMark,
        0.01,
      ),
    );
    assert.ok(nclose(observed.liftMetres, 0.1, 0.01));
  }

  // 3. The receiver-lift measurement reads the witness's lift and meets its minimum.
  {
    const scene = compiler.model.product(box, { type: "scene" });
    if (!scene.success) assert.fail(JSON.stringify(scene.errors));
    await checkPropDeliveries(compiler, scene.value, wide);
    const lift = exchangeChecks(() => wide, ["pnpm-lock.yaml"]).checks.find(
      ({ id }) => id === "receiver-lift",
    ) as IAutoMovieProductionCheckMeasurement;
    const measured: number = (await lift.measure(".")) as number;
    assert.equal(measured, transferWitness(wide).liftMetres);
    assert.ok(
      measured >= lift.minimum!,
      `lift ${measured} m below ${lift.minimum} m`,
    );
  }

  // 4. Refused handoffs supply no witness or measurement; an independent setup refuses its hold.
  for (const [passage, reason] of [
    ["withdraw", /set-down or take occurrence/u],
    ["receiver-unavailable", /receiver participant/u],
  ] as const) {
    const prepare = () => prepareExchange({ compiler, body, carton, passage });
    assert.throws(() => transferWitness(prepare()), reason);
    const lift = exchangeChecks(prepare, []).checks.find(
      ({ id }) => id === "receiver-lift",
    ) as IAutoMovieProductionCheckMeasurement;
    assert.throws(() => lift.measure("."), reason);
  }
  const independent = prepareIndependentSetup(compiler, body);
  assert.ok(
    !independent.success,
    "the invalid hold must refuse the independent setup",
  );
  const refusal = independent.errors[0];
  assert.ok(refusal?.domain === "motion" && "axis" in refusal, "the refusal identifies the invalid hold");
  assert.deepEqual(
    [refusal.kind, refusal.axis, refusal.severity],
    ["parameter", "hold", "error"],
  );
  assert.deepEqual(
    [refusal.performer, refusal.act, refusal.instance, refusal.value],
    ["extra", "stand", 1, -1],
  );
  assert.ok(
    refusal.fix.trim().length > 0,
    "the hold refusal tells the author how to correct it",
  );
  assert.ok(independent.value);
  assert.deepEqual(
    independent.value.actions,
    [],
    "the refused stand never plays",
  );
  const opening = independent.value.read({ filmSecond: 0 });
  if (!opening.success) assert.fail(JSON.stringify(opening.errors));
  const hips = opening.value.performers.find(({ id }) => id === "extra")?.frames[0];
  assert.ok(hips, "the fallback still resolves the standing performer");
  assert.ok(
    hips.world.translation.y > 0 && Object.values(hips.world.translation).every(Number.isFinite),
    "the fallback keeps the performer upright at its opening pose",
  );
}

/** Seconds of agreement between film clocks that read the same authored times. */
const SECOND_ERROR: number = 1e-9;

/** Metres and quaternion components of agreement between equal carton frames. */
const POSITION_ERROR: number = 1e-6;
