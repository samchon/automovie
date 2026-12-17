import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { vehicleRiderFixture } from "../test/motions/fixtures/vehicleRiderFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { vehicleRidingRideElephant } from "./vehicleRidingRideElephant";

describe("vehicleRidingRideElephant", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seat: ReturnType<typeof vehicleRiderFixture.create> = vehicleRiderFixture.create(body, true);
  const seated: motionActionContext.IOptions = {
    posture: seat.posture,
    props: seat.props,
    base: { kind: "seated" },
    supports: [],
    offset: vehicleRiderFixture.OFFSET,
    seed: "vehicle-riding",
  };
  const carrier: AutoMovieMotionHumanVehicleRiding.ISeatRide = { site: seat.seat, duration: 2, share: 0 };

  test("rides astride for the declared duration with the seat and both thighs carried", () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      vehicleRidingRideElephant(motionActionContext(body, carrier, seated)),
    );
    assert.ok(nclose(plan.end, 2, 1e-9));
    for (const part of ["seat", "leftUpperLeg", "rightUpperLeg"])
      assert.ok(plan.contacts.some((contact): boolean => contact.part === part), part);
  });

  test("refuses a standing entry and a non-positive duration before the ride is prepared", () => {
    const standing: IAutoMovieMotionError = readMotionFinding(
      vehicleRidingRideElephant(motionActionContext(body, carrier, { ...seated, base: { kind: "standing" } })),
    );
    assert.equal(standing.kind, "base");
    assert.equal(standing.axis, "base");
    const instant: IAutoMovieMotionError = readMotionFinding(
      vehicleRidingRideElephant(motionActionContext(body, { ...carrier, duration: 0 }, seated)),
    );
    assert.equal(instant.axis, "duration");
  });
});
