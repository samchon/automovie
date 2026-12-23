import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanVehicleCabin as Cabin } from "./AutoMovieMotionHumanVehicleCabin";

for (const entity of ["car", "aircraft"] as const) {
  test(`the ${entity} cabin keeps the primary grip through the lever stroke and requires its carrier`, () => {
    const site = (id: string) => ({ type: "site", entity, site: id } as const);
    const cabin: Cabin.ICabin = {
      seat: { site: site("seat"), share: 0 },
      feet: { left: site("leftPedal"), right: site("rightPedal") },
      primaryHand: "left", approach: 0.2, scan: 0.2, stroke: 0.2, recover: 0.2,
    };
    const play = entity === "car"
      ? Cabin.drive({ ...cabin, wheel: site("wheel"), mirror: site("mirror"), selector: { target: site("selector"), angle: 20 } })
      : Cabin.pilot({ ...cabin, yoke: site("yoke"), instrument: site("instrument"), throttle: { target: site("throttle"), angle: 15 } });
    const [control, look, lever] = play.binding?.groups?.controls ?? [];
    assert.ok(control?.type === "gripOn" && look?.type === "lookAt" && lever?.type === "gripDrive");
    assert.equal(control.props.release, undefined);
    assert.equal(control.props.time, look.props.start);
    assert.equal(look.props.end, lever.props.time);
    assert.equal(lever.props.effector.side, "right");
    assert.equal(lever.props.release, "recover");
    const location = {
      file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts", line: 30, column: 20,
    };
    const result = motionSession().motion.author.prepare({
      type: "performance", location, id: "missing-cabin",
      performers: [humanPerformer(location, "driver", [play])],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some((finding) =>
      finding.path.length > 0 && JSON.stringify(finding).includes(entity),
    ), JSON.stringify(result.errors));
  });
}

const at = (site: string) => ({ type: "site", entity: "car", site }) as const;
const SITTING = {
  car: "car", seat: { site: at("driverSeat"), share: 0 }, feet: { left: at("driverLeftRest"), right: at("accelerator") },
} as const satisfies Cabin.ISitting;

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

/** The travels of each driven joint. */
const drives = (play: IAutoMovieMotionHumanPlay) => new Map(operations(play).flatMap((part) => part.type === "drive"
  ? [[part.props.articulation, part.props.keys.map(({ time, travel }) => [time, travel])] as const] : []));

const instants = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases.map(({ name }) => name);
};

test("the tongue ends in the buckle when fastened and at its rest when let out", () => {
  const belt = { ...SITTING, ...Cabin.BELT, belt: "driver", tongue: "tongue" } as const;
  const placed = (play: IAutoMovieMotionHumanPlay) => operations(play).flatMap((part) =>
    part.type === "gripOn" && part.props.place !== undefined ? [part.props.place.target] : []);
  assert.deepEqual(placed(Cabin.seatbeltFastenUnfasten({ ...belt, action: "fasten" })),
    [{ type: "mount", entity: "car", site: "driverSeatbeltBuckle" }]);
  const out = Cabin.seatbeltFastenUnfasten({ ...belt, action: "unfasten" });
  assert.deepEqual(placed(out), [{ type: "mount", entity: "car", site: "driverSeatbeltTongue" }]);
  assert.deepEqual(instants(out).slice(1), ["pressed", "freed", "crossed", "stowed"]);
});

test("an engine starts only while the brake is down", () => {
  const hand = { ...SITTING, hand: "right", wheel: "leftSteeringGrip" } as const;
  const key = Cabin.ignitionAndControls({ ...hand, ...Cabin.CONTROLS.ignitionKey });
  const order = instants(key);
  assert.ok(order.indexOf("braked") < order.indexOf("cranked") && order.indexOf("running") < order.indexOf("started"));
  assert.deepEqual(drives(key).get("brakePedal"), [["footed", 0], ["braked", 0.03], ["started", 0.03], ["lifted", 0]]);
  const turns = drives(key).get("ignition")?.map(([, travel]) => travel);
  assert.deepEqual([turns?.[0], turns?.at(-1)], [0, -50]);
  assert.ok(turns?.includes(-75));
  const button = Cabin.ignitionAndControls({ ...hand, ...Cabin.CONTROLS.pushStart });
  assert.ok(instants(button).indexOf("braked") < instants(button).indexOf("button1"));
});

test("a stalk goes opposite ways for the two turns and a parking brake goes down to its own zero", () => {
  const last = (play: IAutoMovieMotionHumanPlay, joint: string) => drives(play).get(joint)?.at(-1)?.[1];
  const hand = { ...SITTING, hand: "left" } as const;
  assert.equal(last(Cabin.ignitionAndControls({ ...hand, ...Cabin.CONTROLS.signalUp }), "turnSignalStalk"), -8);
  assert.equal(last(Cabin.ignitionAndControls({ ...hand, ...Cabin.CONTROLS.signalDown }), "turnSignalStalk"), 8);
  assert.equal(last(Cabin.ignitionAndControls({ ...hand, ...Cabin.CONTROLS.brakeOff }), "parkingBrake"), "rest");
});

test("hand over hand, one hand holds the rim while the other goes over", () => {
  const play = Cabin.steerAndDrive({ ...SITTING, ...Cabin.HAND_OVER_HAND });
  assert.deepEqual(drives(play).get("wheel"), [
    ["start", 0], ["turnIn", 0], ["cross", 50], ["pull", 120], ["round", 240], ["end", 240],
  ]);
  const grips = operations(play).flatMap((part) => part.type === "gripOn"
    ? [[part.props.side, part.props.time, part.props.release]] : []);
  assert.deepEqual(grips, [["left", "turnIn", "cross"], ["right", "turnIn", "pull"]]);
  // The left hand is back on the rim at the instant the right one lets go.
  const taken = operations(play).flatMap((part) => part.type === "reachArm"
    ? [[part.props.side, part.props.stages?.map(({ start }) => start)]] : []);
  assert.deepEqual(taken, [["left", ["pull"]], ["right", ["round"]]]);
});
