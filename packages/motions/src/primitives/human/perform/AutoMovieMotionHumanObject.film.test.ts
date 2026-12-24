import { AutoMovieArchetypeFieldGoal, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingDuring, actingEvent, actingOrder } from "../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";
import { cockpitCaseCar } from "../../../executable/cases/internal/cockpitCaseCar";
import { here } from "../../../internal/test/here";
import { humanBasePlay } from "../../../internal/test/motions/humanBasePlay";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanCar } from "../../../templates/carrier/AutoMovieMotionHumanCar";
import { AutoMovieMotionHumanClearance } from "../authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanBase } from "../authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject as Stage } from "./AutoMovieMotionHumanObject";

const session = motionSession.file();
const location = here();
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** The bodies, with a seat each reaches with its soles down, metres. */
const SEATS = [["m-average", 0.45, 0.36], ["f-small", 0.4, 0.33]] as const;

/** Someone standing in the plane of a goal has to have so much room about the head and the shoulders. */
function stands(name: string, body: string, height: number, id?: string): string[] {
  const goal = Stage.prop({
    id: "goal", location, fixed: true, frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    subject: AutoMovieArchetypeFieldGoal.create({
      location, id: "goal", kind: "footballGoal", sizes: "specimen", width: 1.8, height, bar: 0.05, mass: 9, pocket: null,
    }),
  });
  return playHumanOperand({
    name: `${name}-${body}`, location, props: [goal], performers: [{ subject: "a", body }],
    phases: [{ name: "reach", length: 0.4, event: true }, { name: "pass", length: 0.4, event: true }],
    declare: () => [AutoMovieMotionHumanClearance.keep<"reach" | "pass">({
      regions: ["crown", "shoulderLeft", "shoulderRight"], obstacle: Stage.aperture("goal", id), gap: 0.02, start: "reach", end: "pass",
    })],
    promises: [{
      type: "travel", point: { type: "region", region: "crown" }, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01,
    }],
  }, session);
}

test("the only opening of a prop is taken without its name, and a name it does not have is refused", () => {
  for (const [body] of SEATS) {
    assert.deepEqual(stands("mouth", body, 2), [], body);
    assert.deepEqual(stands("mouth-named", body, 2, "mouth"), [], body);
    // The same opening with its bar at the chest.
    assert.match(stands("mouth-low", body, 1.2).join(), /clear|gap/, body);
    assert.match(stands("mouth-unknown", body, 2, "door").join(), /aperture/, body);
  }
});

/** Getting in through the open door of a sedan, which has several seats and several doors. */
function getsIn(name: string, seat: string | undefined, door: string | undefined, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand.feature({
    name, location, promises, performers: [cockpitCaseCar.outside("driver")], props: [cockpitCaseCar()],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "act", location,
      ...AutoMovieMotionHumanCar.getIn({
        seat: Stage.prepareSeat("car", seat), through: Stage.aperture("car", door),
        approach: { type: "site", entity: "car", site: "driverSeat" },
        first: "foot", gap: 0.02, settling: 0.25, transfer: 1.8, swing: 1, hold: 0.5,
      }),
    }),
  }, session);
}

test("one seat and one door of several are taken by name, and refused without it", () => {
  assert.deepEqual(getsIn("car-named", "driverSeat", "driverAperture", [
    { type: "contact", part: "seat", with: "car", open: true, during: actingDuring("seated", "end") },
    { type: "end", base: "seated" },
  ]), []);
  assert.notDeepEqual(getsIn("car-any-seat", undefined, "driverAperture", []), []);
  assert.match(getsIn("car-any-door", "driverSeat", undefined, []).join(), /multiple apertures/);
});

test("the only seat of a carrier is taken without its name", () => {
  for (const [body, seatHeight, behind] of SEATS) {
    const chair: IAutoMovieMotionPerformance.IProp = Stage.prop({
      id: "chair", location, fixed: true, frame: { position: { x: 0, y: 0, z: -behind }, rotation: IDENTITY },
      subject: AutoMovieArchetypeSeat.create({ location, kind: "armchair", mass: 22, seatWidth: 0.48, seatHeight }, 1),
    });
    for (const seat of [Stage.prepareSeat("chair"), Stage.prepareSeat("chair", "seat")])
      assert.deepEqual(playHumanOperand.feature({
        name: `seat-${seat.point ?? "only"}-${body}`, location, performers: [{ subject: "a", body }], props: [chair],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "act", location,
          ...humanBasePlay(AutoMovieMotionHumanBase.sitDown<string>({
            seat, times: { forward: "forward", contact: "contact", seated: "seated" },
          }), [
            { name: "descent", length: 0.9 }, { name: "forward", length: 0.6 },
            { name: "contact", length: 0.5 }, { name: "seated", length: 0.5 },
          ]),
        }),
        promises: [
          actingOrder("forward", "contact", "seated"),
          { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("contact", "end") },
          { type: "end", base: "seated" },
        ],
      }, session), [], body);
  }
});
