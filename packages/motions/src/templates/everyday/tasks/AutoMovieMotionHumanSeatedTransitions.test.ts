import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanSeatedTransitions,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
describe("everyday seated transition outputs plan", () => {
  /**
   * Preserve authored cues and chair support for seated continuations.
   *
   * Scenarios:
   * 1. A rise releases the seat and opens the stand cut on its own clock.
   * 2. A shift keeps seat support and opens another rise at the reseat; a
   *    shift with no authored seconds takes them from the measured slide.
   * 3. An ankle cross keeps the seat and returns the lifted foot before a cut.
   * 4. A standing entry cannot use the grounded rise, and a hold cannot be negative.
   * 5. Three heel beats keep their cadence, the seat, and the two foot supports.
   */
  test("Preserve authored cues and chair support for seated continuations", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry = motionActionContext(body, {
      seat: {
        at: {
          x: 0,
          y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
          z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    });
    const sit: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanSeatedTransitions.sit(
      entry,
    ));
    assert.ok(sit.ends?.kind === "seated");
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
      sit.end - 1e-6,
      [],
      undefined,
      entry.entry.posture,
    );
    const seated = {
      posture,
      base: sit.ends,
      supports: sit.contacts.filter(({ end }) => end === 1),
    };

    const rise: AutoMovieMotionHumanSeatedTransitions.IRise = {
      seatOff: 0.9,
      standing: 2.15,
      seconds: 2.5,
    };
    const raised: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanSeatedTransitions.rise(
      motionActionContext(body, rise, seated),
    ));
    assert.equal(raised.ends?.kind, "standing");
    assert.equal(raised.decisive, "standing");
    assert.equal(raised.end, rise.seconds);
    assert.equal(
      raised.events.find(({ name }) => name === "seatOff")?.time,
      rise.seatOff,
    );
    assert.equal(
      raised.events.find(({ name }) => name === "standing")?.time,
      rise.standing,
    );
    const released = raised.contacts.find(({ kind }) => kind === "seat");
    assert.ok(released && nclose(released.end * raised.end, rise.seatOff));
    assert.equal(raised.interrupts.stand?.[0]?.window.start, "standing");

    const shift: AutoMovieMotionHumanSeatedTransitions.IShift = {
      by: 0.05,
      seatOff: 0.16,
      seatContact: 0.71,
      seconds: 0.9,
    };
    const shiftContext = motionActionContext(body, shift, seated);
    const shifted: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanSeatedTransitions.shift(shiftContext));
    assert.equal(shifted.ends, shiftContext.entry.base);
    assert.equal(shifted.family, "shift");
    assert.equal(shifted.decisive, "seatContact");
    assert.equal(shifted.end, shift.seconds);
    assert.equal(
      shifted.events.find(({ name }) => name === "seatOff")?.time,
      shift.seatOff,
    );
    assert.equal(
      shifted.events.find(({ name }) => name === "seatContact")?.time,
      shift.seatContact,
    );
    const supported = shifted.contacts.find(({ kind }) => kind === "seat");
    assert.ok(supported?.start === 0 && supported.end === 1);
    assert.equal(shifted.interrupts.rise?.[0]?.window.start, "seatContact");

    const measured = motionActionContext(body, { by: 0.05 }, seated);
    const slid: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanSeatedTransitions.shift(measured));
    assert.ok(
      slid.end > 0,
      "a shift with unstated seconds takes a positive measured duration",
    );
    assert.ok(
      slid.events.find(({ name }) => name === "seatOff")!.time <
        slid.events.find(({ name }) => name === "seatContact")!.time &&
        slid.events.find(({ name }) => name === "seatContact")!.time <= slid.end,
      "the measured shift keeps seatOff before seatContact and ends at the reseat",
    );
    const farther = requireMotionValue(AutoMovieMotionHumanSeatedTransitions.shift(
      motionActionContext(body, { by: 0.12 }, seated),
    ));
    assert.ok(
      farther.end > slid.end,
      "a farther shift takes longer when the seconds are measured from the slide",
    );

    const crossSit = motionActionContext(body, {
      seat: {
        at: {
          x: 0,
          y:
            body.measure.ankleHeight +
            body.measure.shank -
            body.measure.thighRadius,
          z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
      back: "slump" as const,
    });
    const crossSeat = requireMotionValue(AutoMovieMotionHumanSeatedTransitions.sit(crossSit));
    assert.ok(crossSeat.ends?.kind === "seated");
    const crossPosture = AutoMovieMotionHumanEvaluator.prepareRead(body, crossSeat)(
      crossSeat.end - 1e-6,
      [],
      undefined,
      crossSit.entry.posture,
    );
    const cross = motionActionContext(
      body,
      { hold: 0.5 },
      {
        base: crossSeat.ends,
        posture: crossPosture,
        supports: crossSeat.contacts.filter(({ end }) => end === 1),
        tempo: 1.25,
      },
    );
    const crossed: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee(cross));
    const contact: number = 0.85 * 1.25;
    const release: number = contact + 0.5;
    assert.ok(nclose(crossed.end, release + contact));
    assert.equal(crossed.ends ?? cross.entry.base, cross.entry.base);
    assert.equal(crossed.decisive, "ankleContact");
    assert.deepEqual(
      crossed.events.map(({ name }) => name),
      ["ankleContact", "ankleRelease", "footDown"],
    );
    assert.ok(nclose(crossed.events[0]!.time, contact));
    assert.ok(nclose(crossed.events[1]!.time, release));
    assert.ok(nclose(crossed.events[2]!.time, crossed.end));
    for (const part of ["seat", "leftFoot"] as const) {
      const kept = crossed.contacts.filter((window) => window.part === part);
      assert.equal(kept.length, 1);
      assert.ok(kept[0]?.start === 0 && kept[0].end === 1);
    }
    const readCross = AutoMovieMotionHumanEvaluator.prepareRead(body, crossed);
    const displayCross = AutoMovieMotionHumanPosture.prepareDisplay(
      body,
      cross.entry.pose,
    );
    const ankleAt = (time: number) =>
      body.poseResolution.resolveMap(
        displayCross(readCross(time, [], undefined, cross.entry.posture)),
      )[AutoMovieGeometryBoneIndex.rightFoot]!.worldPosition;
    const ankleEntry = ankleAt(0);
    const ankleHeld = ankleAt((contact + release) / 2);
    const ankleEnd = ankleAt(crossed.end);
    assert.ok(
      ankleHeld.y - ankleEntry.y > 0.08,
      `the right ankle lifts ${ankleHeld.y - ankleEntry.y} m toward the left knee`,
    );
    assert.ok(
      nclose(
        AutoMovieGeometryVector3.distance(ankleEnd, ankleEntry),
        0,
        0.02,
      ),
      "the right foot returns to its entry plant after the hold",
    );
    assert.equal(crossed.accepts?.sit?.[0]?.window.start, "seated");
    assert.equal(crossed.interrupts.rise?.[0]?.window.start, "footDown");

    assert.equal(
      readMotionFinding(
        AutoMovieMotionHumanSeatedTransitions.rise(motionActionContext(body, rise)),
      ).kind,
      "base",
    );
    assert.equal(
      readMotionFinding(
        AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee({
          ...cross,
          params: { hold: -0.01 },
        }),
      ).path,
      "timing.phases[1].length",
    );

    const heel = motionActionContext(
      body,
      { side: "left", count: 3, cadence: 5, amplitude: 6 } as const,
      { ...seated, tempo: 1.25 },
    );
    const bounced = requireMotionValue(AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce(heel));
    assert.equal(bounced.ends ?? heel.entry.base, heel.entry.base);
    assert.equal(bounced.decisive, "heelDown");
    assert.ok(nclose(bounced.end, 0.6));
    assert.deepEqual(
      bounced.events.map(({ name }) => name),
      ["heelPeak", "heelDown"],
    );
    assert.ok(nclose(bounced.events[0]!.time, 0.1));
    assert.ok(nclose(bounced.events[1]!.time, 0.6));
    const ball = bounced.contacts.find(
      ({ part, socket }) => part === "leftFoot" && socket === "ball",
    );
    assert.ok(ball?.start === 0 && ball.end === 1);
    for (const part of ["seat", "rightFoot"] as const) {
      const kept = bounced.contacts.find((window) => window.part === part);
      assert.ok(kept?.start === 0 && kept.end === 1);
    }
    assert.equal(bounced.interrupts.rise?.[0]?.window.start, "heelDown");
  });
});
/**
 * A raised seat on a moving carrier carries the sitter from contact onward.
 *
 * Scenarios:
 *
 * 1. sitCarried mounts an ordinary fixed seat to a seated end with the seat
 *    bearing from seatContact and both feet planted through the action.
 * 2. A distant seat beyond the legs' reach is refused on its contact target.
 * 3. A raised seat owned by a moving carrier reports seat bearing on the
 *    carrier prop from seatContact through the seated end.
 */
describe("everyday sit carried plan", () => {
  function ordinarySeat(body: IAutoMovieMotionHumanBody) {
    return {
      at: {
        x: 0,
        y:
          body.measure.ankleHeight +
          body.measure.shank -
          body.measure.thighRadius,
        z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    };
  }

  test("mounts a raised carrier seat and refuses a distant seat", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const seat = ordinarySeat(body);
    const fixed = requireMotionValue(
      AutoMovieMotionHumanSeatedTransitions.sitCarried(
        motionActionContext(body, { seat, hold: 0.5 }),
      ),
    );
    assert.equal(fixed.ends?.kind, "seated");
    assert.equal(fixed.decisive, "seatContact");
    const fixedContact = fixed.events.find(({ name }) => name === "seatContact");
    const fixedSeated = fixed.events.find(({ name }) => name === "seated");
    assert.ok(fixedContact && fixedSeated);
    assert.ok(fixedContact.time < fixedSeated.time && fixedSeated.time < fixed.end);
    const fixedBearing = fixed.contacts.find(({ part }) => part === "seat");
    assert.ok(
      fixedBearing?.kind === "seat" &&
        fixedBearing.support.kind === "ground" &&
        nclose(fixedBearing.start * fixed.end, fixedContact.time, 1e-6) &&
        fixedBearing.end === 1,
    );
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        fixed.contacts.some(
          ({ part: foot, kind, support }) =>
            foot === part && kind === "plant" && support.kind === "ground",
        ),
        `${part} stays planted on the fixed seat`,
      );

    const distantSeat = {
      ...seat,
      at: {
        ...seat.at,
        z: -2 * (body.measure.thigh + body.measure.shank),
      },
    };
    const distant = readMotionFinding(
      AutoMovieMotionHumanSeatedTransitions.sitCarried(
        motionActionContext(body, { seat: distantSeat }),
      ),
    );
    assert.deepEqual(
      [distant.kind, distant.path],
      ["reach", "operands[0].props.contacts[2].target"],
    );

    const carrier = {
      subject: "platform",
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      motion(time: number) {
        return {
          ...this.frame,
          position: { x: time * 0.005, y: 0, z: 0 },
        };
      },
    };
    const carried = requireMotionValue(
      AutoMovieMotionHumanSeatedTransitions.sitCarried(
        motionActionContext(
          body,
          {
            seat: {
              ...seat,
              at: { ...seat.at, y: seat.at.y * 1.25 },
              carrier: carrier.subject,
            },
            hold: 0.5,
          },
          { props: [carrier] },
        ),
      ),
    );
    assert.equal(carried.ends?.kind, "seated");
    assert.equal(carried.decisive, "seatContact");
    const contact = carried.events.find(({ name }) => name === "seatContact");
    const settled = carried.events.find(({ name }) => name === "seated");
    assert.ok(contact && settled && contact.time < settled.time);
    const bearing = carried.contacts.find(({ part }) => part === "seat");
    assert.ok(
      bearing?.kind === "seat" &&
        bearing.support.kind === "prop" &&
        bearing.support.subject === carrier.subject &&
        nclose(bearing.start * carried.end, contact.time, 1e-6) &&
        bearing.end === 1,
    );
  });
});
