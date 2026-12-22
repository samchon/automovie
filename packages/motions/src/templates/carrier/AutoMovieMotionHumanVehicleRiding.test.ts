import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanVehicleRiding } from "./AutoMovieMotionHumanVehicleRiding";
import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";

const SITE = (entity: string, site: string) => ({ type: "site" as const, entity, site });
const FEET = (entity: string, left: string, right: string) => ({
  left: SITE(entity, left),
  right: SITE(entity, right),
});
const GLIDE = {
  duration: 0.8,
  approach: 0.2,
  feet: FEET("deck", "leftFoot", "rightFoot"),
  grips: FEET("deck", "leftGrip", "rightGrip"),
  pull: { toward: { type: "root", entity: "boat" }, newtons: 120 },
} as const;

test("a bike transfer asks the ride to keep the race line in both directions", () => {
  const line = { x: 0, z: 1, heading: 30 };
  const stance = { x: 0, z: 0.4, heading: 30 };
  const request = {
    on: "bike", line, seat: "saddle", feet: { left: "pedalL", right: "pedalR" },
    pivot: "left", seconds: 2, switchAt: 0.8, lift: 0.05,
  } as const;
  for (const [play, stated] of [
    [AutoMovieMotionHumanVehicleRiding.bikeTransfer({ ...request, mode: "mount" }), undefined],
    [AutoMovieMotionHumanVehicleRiding.bikeTransfer({ ...request, mode: "dismount", stance }), stance],
  ] as const) {
    const ride = play.binding?.operands?.carrier;
    assert.ok(ride?.type === "ride");
    assert.deepEqual(ride.props.transfer?.line, line);
    assert.deepEqual(ride.props.transfer?.stance, stated);
    assert.deepEqual(play.binding?.timing?.phases.map((phase) => phase.length), [0.8, { type: "at", time: 2 }]);
  }
});

function absent(play: ReturnType<typeof AutoMovieMotionHumanVehicleRiding.rollerSkate>, subject: string): void {
  const location = {
    file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts",
    line: 37, column: 18,
  };
  const result = motionSession().motion.author.prepare({
    type: "performance", location, id: "missing-carrier",
    performers: [humanPerformer(location, "rider", [play])],
  });
  assert.ok(!result.success);
  assert.ok(result.errors.some((finding) =>
    finding.path.length > 0 && JSON.stringify(finding).includes(subject),
  ), JSON.stringify(result.errors));
}

/** rollerSkate refuses runners that are not staged under the feet. */
test("vehicle riding rollerSkate refuses unstaged skate runners", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.rollerSkate({
      leftPush: 0.2,
      rightPush: 0.2,
      coast: 0.2,
      feet: FEET("skates", "leftRunner", "rightRunner"),
      path: [{ x: 0, y: 0, z: 1 }],
      speed: 2,
    }), "skates");
});

/** unicycle refuses a saddle and pedals that are not staged. */
test("vehicle riding unicycle refuses an unstaged unicycle", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.unicycle({
      duration: 0.8,
      share: 0, site: SITE("unicycle", "saddle"),
      pedals: FEET("unicycle", "leftPedal", "rightPedal"),
    }), "unicycle");
});

/** windsurf refuses a board whose deck and boom are not staged. */
test("vehicle riding windsurf refuses an unstaged windsurf board", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.windsurf(GLIDE), "deck");
});

/** kitesurf refuses a board whose deck and bar are not staged. */
test("vehicle riding kitesurf refuses an unstaged kiteboard", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.kitesurf(GLIDE), "deck");
});

/** waterSki refuses skis and a tow handle that are not staged. */
test("vehicle riding waterSki refuses unstaged skis", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.waterSki(GLIDE), "deck");
});

/** rideElephant refuses a saddle site that is not staged on an elephant. */
test("vehicle riding rideElephant refuses an unstaged elephant saddle", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.rideElephant({
      duration: 0.8,
      share: 0, site: SITE("elephant", "saddle"),
    }), "elephant");
});

/** rideMechanicalBull refuses a handle and saddle that are not staged. */
test("vehicle riding rideMechanicalBull refuses an unstaged bull", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.rideMechanicalBull({
      duration: 0.8,
      approach: 0.2,
      share: 0, site: SITE("bull", "saddle"),
      handle: SITE("bull", "handle"),
      hand: "right",
    }), "bull");
});

/** rideMotorcycle refuses bar grips and rests that are not staged. */
test("vehicle riding rideMotorcycle refuses an unstaged motorcycle", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.rideMotorcycle({
      approach: 0.2,
      duration: 0.8,
      site: SITE("bike", "seat"),
      feet: FEET("bike", "leftFootrest", "rightFootrest"),
      grips: FEET("bike", "leftGrip", "rightGrip"),
    }), "bike");
});

/** rideScooter refuses its floorboard and moving bar grips when unstaged. */
test("vehicle riding rideScooter refuses an unstaged scooter", (): void => {
  absent(AutoMovieMotionHumanVehicleRiding.rideScooter({
      approach: 0.2,
      duration: 0.8,
      site: SITE("scooter", "seat"),
      feet: FEET("scooter", "leftFoot", "rightFoot"),
      grips: FEET("scooter", "leftGrip", "rightGrip"),
    }), "scooter");
});

test("seat, rigid pegs and moving grips share a single ten-second ride", () => {
  const { binding } = AutoMovieMotionHumanVehicleRiding.rideSeated({
    on: "bike", posture: "astride", share: 0, duration: 10, approach: 0.7, seat: "seat",
    feet: { left: "leftFootrest", right: "rightFootrest" },
    hands: { left: "leftGrip", right: "rightGrip" },
  });
  const ride = binding?.operands?.carrier;
  assert.ok(ride?.type === "ride");
  assert.deepEqual(ride.props.feet, FEET("bike", "leftFootrest", "rightFootrest"));
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.length), [0.7, { type: "at", time: 10 }]);
  const contacts = binding?.groups?.contacts ?? [];
  assert.equal(contacts.length, 2);
  for (const grip of contacts) {
    assert.ok(grip.type === "gripOn");
    assert.equal(grip.props.time, "gripsHeld");
    assert.equal(grip.props.take, false);
  }
});
test("a stopped mount separates floor departure, peg contact and the seated dwell", () => {
  const mount = AutoMovieMotionHumanVehicleRiding.mountSeated({
    on: "bike", seat: "seat", feet: { left: "pegL", right: "pegR" },
    flanks: { left: "tankL", right: "tankR" },
    leave: 0.2, transfer: 0.5, dwell: 0.3, lift: 0.1,
  });
  const part = mount.binding?.operands?.mount;
  assert.ok(part?.type === "support" && part.props.contacts);
  assert.deepEqual(part.props.contacts.map((c) => [c.start, c.end, c.target, c.lift]), [
    [undefined, undefined, SITE("bike", "seat"), undefined],
    [undefined, "leave", undefined, 0.1],
    ["land", undefined, SITE("bike", "pegL"), undefined],
    ["land", undefined, SITE("bike", "tankL"), undefined],
    [undefined, "leave", undefined, 0.1],
    ["land", undefined, SITE("bike", "pegR"), undefined],
    ["land", undefined, SITE("bike", "tankR"), undefined],
  ]);
});
