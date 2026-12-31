import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { GROUND } from "../../internal/test/staging/GROUND";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeGesturer } from "../../internal/test/staging/placeGesturer";
import { playActs } from "../../internal/test/staging/playActs";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { traceContact } from "../../internal/test/staging/traceContact";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../internal/test/staging/withStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

useStageCompiler();

/** Metres within which an end meets its target and a foothold stays. */
const MET: number = 0.005;
const SOLES = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"] as const;
const BODY = placeGesturer("a");
const HEIGHT: number = BODY.start!.place!.position.y;

/** Before the right shoulder, 0.48 m from it, and the arm is 0.63 m long. */
const TARGET: IAutoMovieVector3 = { x: -0.2 * HEIGHT, y: 1.25 * HEIGHT, z: 0.5 * HEIGHT };
const beside = (metres: number): IAutoMovieVector3 => ({ ...TARGET, x: TARGET.x - metres });

/** A standing body brings a palm to a place within one second. */
function reaching(target: IAutoMovieVector3, stance: Partial<IAutoMovieMotionStance> = {}, side: AutoMovieBodySide = "right", change: (act: IAutoMovieStagingStatement) => IAutoMovieStagingStatement = (act) => act): Required<IPlayedActs> {
  return playActs({
    seconds: 1.2, bodies: [GROUND, BODY],
    statements: [change(AutoMovieMotionReach.bring({
      id: "goes", from: STAGE_START, end: onPart("a", `${side}Palm`), target: worldAt(target), arrives: 1,
      stance: { ...UNSTATED, bearings: SOLES.map((end) => ({ type: "stays", end: onPart("a", end), on: onPart("ground", "top") })), ...stance },
    }))],
  });
}

type IPose = readonly (IAutoMovieStagingValue & { readonly value: number })[];

function based([first, ...rest]: IPose, symmetry?: string): Pick<IAutoMovieMotionStance, "joints"> {
  assert.ok(first);
  return { joints: [{ body: "a", ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values: [first, ...rest] }], ...(symmetry === undefined ? {} : { symmetry }) }] };
}

/** The joints that have turned farthest from a pose at the arrival, degrees. */
const changes = (played: IPlayedActs, pose: IPose) =>
  pose.map(({ of, axis, value }) => ({ of, axis, change: Math.abs(played.value("a", of, 1, axis ?? null) - value) })).sort((a, b) => b.change - a.change).slice(0, 3);

const missed = (played: IPlayedActs, target: IAutoMovieVector3, second: number = 1): number => distanceOf(played.frame("a", "rightPalm", second).position, target);

/** The ends that the engine has to assume as bearing. */
const assumed = ({ report }: IPlayedActs): readonly string[] =>
  report.statements.flatMap((one) => one.assumed.flatMap((share) => (share.type === "bearing" ? share.ends : [])));

function compareHolds(kept: Required<IPlayedActs>, stated: Required<IPlayedActs>, seconds: readonly number[]): void {
  const misses = [];
  for (const second of seconds) for (const side of ["left", "right"] as const) {
    const before = kept.pose("a", second, side);
    const after = stated.pose("a", second, side);
    for (const part of [null, "rightPalm", "head", ...SOLES]) {
      const a = before(part).position;
      const b = after(part).position;
      const gap = distanceOf(a, b);
      if (gap <= MET) continue;
      const trace = (played: Required<IPlayedActs>) => traceContact(played, [0, second], { a: ["rightPalm", ...SOLES] });
      misses.push({ second, side, part, gap, a, b,
        first: misses.length === 0 ? { kept: trace(kept), stated: trace(stated) } : undefined });
    }
  }
  const stance = (played: Required<IPlayedActs>) => {
    const actor = played.motion.bodies.find(({ id }) => id === "a")!;
    return {
      placements: actor.placements.map(({ type, interval, place }) => ({
        type, interval, knots: played.motion.curves[place]!.times.length,
      })),
      roots: [0, 1, 1.2].map((second) => played.frame("a", null, second).position),
    };
  };
  assert.deepEqual(misses, [], JSON.stringify({
    gaps: misses.map(({ second, side, part, gap }) => ({ second, side, part, gap })),
    placement: misses.length ? [stance(kept), stance(stated)] : undefined,
    poses: misses[0]?.first,
  }));
}

describe("The reach of a body that stands on its soles", (): void => {
  /** A reach without a pose of its own, and the pose in which it has arrived. */
  let first: Required<IPlayedActs>;
  let rest: ReturnType<Required<IPlayedActs>["pose"]> | undefined;
  const neutral = () => {
    rest ??= playActs({ seconds: 0.1, gravity: 0, bodies: [BODY], statements: [] }).pose("a", 0);
    return rest;
  };
  let pose: IPose;
  beforeAll((): void => {
    first = reaching(TARGET);
    const actor = first.motion.bodies.findIndex(({ id }) => id === "a");
    const sample = first.reader.read({ second: 1, side: "right" }).bodies[actor];
    assert.ok(sample?.type === "present");
    pose = first.motion.bodies[actor]!.rig.coordinates.map(({ of, axis }, i) =>
      ({ of, ...(axis === null ? {} : { axis }), value: sample.values[i]! }));
  });

  test.each(["paced", "unpaced"] as const)("a solved pose that is stated again is kept, %s", (mode): void => {
    const without = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
      if (one.type === "group") return { ...one, statements: one.statements.map(without) };
      if (one.type !== "goal" || one.aim.type !== "frame") return one;
      const { approach: _approach, ...rest } = one;
      return rest;
    };
    const target = mode === "paced" ? TARGET : beside(0.01);
    const again = reaching(target, based(pose), "right", mode === "paced" ? undefined : without);
    assertNear(missed(again, target), 0, "target", MET);
    const farthest = changes(again, pose);
    assert.ok(farthest[0]!.change <= 5, JSON.stringify(farthest));
  });

  test.each([1, 4, 10])("a solved pose is kept where the target moves by %d cm", (centimetres): void => {
    const target = beside(centimetres / 100);
    const played = reaching(target, based(pose));
    assertNear(missed(played, target), 0, "target", MET);
    // A swing of the arm by 1 cm turns a joint by 3 to 4 degrees where it is nearest.
    const farthest = changes(played, pose);
    assert.ok(farthest[0]!.change <= 5 * centimetres, JSON.stringify(farthest));
  });

  test.each([["position", 0], ["pose", 0], ["pose", 1]] as const)("the %s of the root that the reach had is stated beside its joints, for a target %d cm aside", (setting, centimetres): void => {
    const root: IAutoMovieFrameOffset = { type: "offset", from: { type: "world" }, by: first.frame("a", null, 1) };
    const target = beside(centimetres / 100);
    const played = reaching(target, {
      ...based(pose),
      root: { frame: onPart("a"), in: root, place: ORIGIN, spread: { distance: 0.001, angle: 0.5 }, ...(setting === "pose" ? { leans: 0, facing: 0, tips: 0 } : {}) },
    });
    assertNear(missed(played, target), 0, "target", MET);
    assertNear(distanceOf(played.frame("a", null, 1).position, root.by.position), 0, "root", MET);
    for (const sole of SOLES) assertNear(distanceOf(played.frame("a", sole, 1).position, played.frame("a", sole, 0).position), 0, sole, MET);
    const farthest = changes(played, pose);
    assert.ok(farthest[0]!.change <= 5, JSON.stringify(farthest));
  });

  test("a mirrored pose reaches on the other side alike", (): void => {
    const right = reaching(TARGET, based(pose));
    const left = reaching({ ...TARGET, x: -TARGET.x }, based(pose, "mirror"), "left");
    for (const second of [0.3, 0.6, 1]) for (const [part, axis, sign] of [["LowerArm", "flexion", 1], ["UpperArm", "x", 1], ["UpperArm", "y", -1]] as const)
      assertNear(left.value("a", `left${part}`, second, axis), sign * right.value("a", `right${part}`, second, axis), `${part} ${axis} at ${second}`, 1);
  });

  test("the target is met where the wish for the root cannot be, and the miss is told", (): void => {
    // No leg is as long as this from a foot that stays below the hips.
    const away: number = -1.3 * HEIGHT;
    const played = reaching(TARGET, { root: { frame: onPart("a"), in: { type: "world" }, place: { z: away }, spread: { distance: 0.01, angle: 1 } } });
    assertNear(missed(played, TARGET), 0, "target", MET);
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "root")?.answers ?? [];
    const told = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
    assert.ok(told?.type === "nearest" || told?.type === "impossible", JSON.stringify(answers));
    assertNear(Math.abs(told.remains.value), played.frame("a", null, 1).position.z - away, "metres that are told", 0.02);
  });

  test("footholds that stay until the close agree with those stated until the close", () => {
    const extend = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
      if (one.type === "group") return { ...one, statements: one.statements.map(extend) };
      return one.type === "relation" && one.id.startsWith("bearing") && one.during.type === "interval"
        ? { ...one, during: { ...one.during, to: null } }
        : one;
    };
    const keep = () => reaching(TARGET, {}, "right", extend);
    const state = () => reaching(TARGET, { bearings: SOLES.map((end) => ({
      type: "on", end: onPart("a", end), since: STAGE_START, until: null,
      on: worldAt({ ...neutral()(end).position, y: 0 }),
    })) });
    const kept = keep();
    const stated = state();
    // An edit of a hold has to agree with a fresh compile of that same
    // declaration, even when the other version used different axes.
    for (const [played, act] of [[kept, keep], [stated, state]] as const) {
      const session = new AutoMovieCompiler();
      try {
        const cold = withStageCompiler(session, act);
        for (const second of [0, 0.25, 0.5, 0.75, 1, 1.2])
          for (const side of ["left", "right"] as const) {
            const actual = played.pose("a", second, side);
            const fresh = cold.pose("a", second, side);
            for (const part of [null, "rightPalm", "head", ...SOLES])
              assert.deepEqual(actual(part), fresh(part), `replayed ${part} at ${second} on the ${side}`);
          }
      } finally {
        session.close();
      }
    }
    compareHolds(kept, stated, [0, 0.25, 0.5, 0.75, 1, 1.2]);
    assert.deepEqual(assumed(stated), []);
    for (const end of ["leftHeel", "leftToes", "rightHeel", "rightToes"]) assert.ok(assumed(kept).includes(end), end);
  });

  test.each(["exact", "level", "longer"] as const)("footholds that are stated instead of kept change nothing and are no assumption, %s", (mode): void => {
    const bearings = SOLES.map((end) => {
      const rest = neutral()(end);
      const by = AutoMovieGeometryRigidTransform.prepareCompose(rest)({ position: ORIGIN, rotation: rotatedBy("z", 180) });
      return {
        type: "on" as const, end: onPart("a", end), since: STAGE_START, until: mode === "longer" ? null : { type: "instant" as const, id: "goes/end" },
        on: mode === "exact" ? { type: "offset" as const, from: { type: "world" as const }, by } : worldAt({ ...rest.position, y: 0 }),
      };
    });
    const stated = reaching(TARGET, { bearings });
    compareHolds(first, stated, [0, 0.25, 0.5, 0.75, 1]);
    assert.deepEqual(assumed(stated), []);
    for (const end of ["leftHeel", "leftToes", "rightHeel", "rightToes"]) assert.ok(assumed(first).includes(end), `${end} is only kept and not told: ${assumed(first)}`);
  });
});
