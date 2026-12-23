import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanCarrier as Carrier } from "./AutoMovieMotionHumanCarrier";

const arrival = { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const steps = { lead: "left", length: 0.45, period: 0.6, swing: 0.7, lift: 0.08 } as const;
const cart: Carrier.IPushCart = {
  carrier: "cart", steps, arrival, resistance: { type: "force", newtons: 10 },
  handles: [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }],
};

for (const play of [
  Carrier.approachCart({ cart: "cart", station: { type: "world", transform: arrival }, steps, reach: 0.4 }),
  Carrier.holdHandles({ on: "cart", duration: 1, transition: 0.2 }),
  Carrier.push({ ...cart, direction: "push", to: arrival.position }),
  Carrier.pushCart({ ...cart, to: arrival.position }),
]) {
  test(`${play.name} refuses the unstaged cart`, () => {
    const location = {
      file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts", line: 24, column: 20,
    };
    const result = motionSession().motion.author.prepare({
      type: "performance", id: "missing", location,
      performers: [humanPerformer(location, "pusher", [play])],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some((finding) =>
      finding.path.length > 0 && JSON.stringify(finding).includes("cart"),
    ), JSON.stringify(result.errors));
  });
}

test("a retained push keeps the walker's offset and omits the release after settling", () => {
  const { binding } = Carrier.pushCart({ ...cart, retain: true, settle: 0.5, blend: 0.3 });
  const route = binding?.operands?.walk;
  const load = binding?.operands?.load;
  assert.ok(route?.type === "travel" && load?.type === "custodyPush");
  assert.deepEqual(route.props.target, {
    type: "kept", of: { type: "root" }, from: { type: "root", entity: "cart" },
    to: { type: "world", transform: arrival },
  });
  assert.equal(route.props.end, "stop");
  assert.equal(load.props.release, undefined);
  assert.deepEqual(binding?.interrupts?.stand?.[0]?.keep, ["grip"]);
});

const PUSHED = {
  carrier: "trolley", handles: { left: "leftHandle", right: "rightHandle" }, resistance: { type: "force", newtons: 10 },
} as const;
const STEER = { mode: "steer", ...PUSHED, route: { target: { type: "world", transform: arrival } }, settle: 0.5 } as const;
const partsOf = (play: ReturnType<typeof Carrier.pushStrollerOrCart>) => play.binding?.groups?.work ?? [];
const namesOf = (play: ReturnType<typeof Carrier.pushStrollerOrCart>) => play.binding?.timing?.phases.map(({ name }) => name);
const pushOf = (play: ReturnType<typeof Carrier.pushStrollerOrCart>) => {
  const part = partsOf(play).find(({ type }) => type === "custodyPush");
  assert.ok(part?.type === "custodyPush");
  return part.props;
};
const feetOf = (play: ReturnType<typeof Carrier.pushStrollerOrCart>) => {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  return base.props;
};

test("both hands steer for the whole walk where nothing is taken", () => {
  const play = Carrier.pushStrollerOrCart(STEER);
  assert.deepEqual(namesOf(play), ["opening", "stopped"]);
  assert.deepEqual(pushOf(play).handles, [{ side: "left", site: "leftHandle" }, { side: "right", site: "rightHandle" }]);
  assert.deepEqual([pushOf(play).start, pushOf(play).end], ["start", "stopped"]);
});

test("the hand that takes something is off the handle, and the walk keeps its own length", () => {
  const play = Carrier.pushStrollerOrCart({
    ...STEER, pickUp: {
      prop: "bottle", grip: "body", side: "left", to: { type: "rest", on: { type: "site", entity: "trolley", site: "load" } },
      after: 0.5, reach: 0.75, bring: 1, withdraw: 0.25,
    },
  });
  assert.deepEqual(namesOf(play), ["opening", "reaching", "itemTaken", "itemPlaced", "rollingOn", "stopped"]);
  assert.deepEqual(pushOf(play).handles, [{ side: "right", site: "rightHandle" }]);
  const phases = play.binding?.timing?.phases ?? [];
  assert.ok(phases.slice(0, -1).every(({ fixed }) => fixed === true));
  const rest = phases.find(({ name }) => name === "rollingOn")?.length;
  assert.ok(typeof rest === "object" && rest.type === "split");
  assert.deepEqual([rest.lead, rest.exact, rest.take], [2.5, true, "rest"]);
});

test("a kerb takes the carrier from where it stands through each pose, with the feet named for them", () => {
  const pose = { type: "world", transform: arrival } as const;
  const play = Carrier.pushStrollerOrCart({
    mode: "kerbMount", ...PUSHED, lift: 0.1, settle: 0.5, moves: [
      { name: "tipped", seconds: 0.6, pose, foot: { side: "left", to: { type: "site", entity: "trolley", site: "axleStep" }, point: "ball" } },
      { name: "over", seconds: 0.8, pose, foot: { side: "right", to: pose } },
    ],
  });
  assert.deepEqual(namesOf(play), ["opening", "tipped", "over"]);
  const { path, end } = pushOf(play);
  assert.equal(end, "over");
  assert.deepEqual(path?.map(({ time }) => time), ["start", "tipped", "over"]);
  assert.deepEqual(path?.[0]?.pose, { type: "root", entity: "trolley" });
  assert.deepEqual(feetOf(play).steps.map(({ side, point, leave, time }) => [side, point, leave, time]), [
    ["left", "ball", "start", "tipped"], ["right", "sole", "tipped", "over"],
  ]);
});

test("the other foot bears the body while one works the brake, which is freed by rest", () => {
  const play = Carrier.pushStrollerOrCart({
    mode: "parkingBrake", carrier: "pram", foot: "right", handles: { left: "handle" }, travel: "rest", seconds: { step: 0.6, press: 0.3, hold: 0.2 },
  });
  assert.deepEqual(namesOf(play), ["opening", "onPedal", "braked", "leaving"]);
  assert.deepEqual(feetOf(play).weight?.map(({ time, side, share }) => [time, side, share]), [
    ["start", "left", 0], ["onPedal", "left", 1], ["leaving", "left", 1], ["end", "left", 0],
  ]);
  const drive = partsOf(play).find(({ type }) => type === "drive");
  assert.ok(drive?.type === "drive");
  assert.deepEqual(drive.props.keys.map(({ time, travel }) => [time, travel]), [["onPedal", 0], ["braked", "rest"]]);
  assert.deepEqual(partsOf(play).flatMap((part) => part.type === "gripOn" ? [part.props.side] : []), ["left"]);
});
