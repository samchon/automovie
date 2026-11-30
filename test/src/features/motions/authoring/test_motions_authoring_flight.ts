import { AutoMovieEngineGravity, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFlight } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { makeRng } from "../../internal/makeRng";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The flight owner solves a ballistic take-off in closed form and moves the
 * root along its parabola.
 *
 * On a trained m-average performer standing at the origin, with seeded world
 * points and a reach's phases (the arc from `start` to `contact`):
 *
 * 1. `solve` with an apex: the vertical speed reaches exactly the apex
 *    (`vy² / 2g`), and the projectile from `from` arrives at `to` after the
 *    returned seconds.
 * 2. `solve` with a time: the projectile arrives at `to` after exactly that
 *    time.
 * 3. `solve` refuses neither or both of apex and time and a non-positive one
 *    with `parameter`, and an apex below the rise with `reach`.
 * 4. `arc` holds the root's take-off place at `from` and moves it by
 *    `v τ - g τ² / 2` after; its vertical rate vanishes at `vy / g`; `gravity:
 *    0` coasts on a straight line.
 * 5. `arc` carries the plan's `flight` over its window only with `momentum`,
 *    emits `land` at `to` only with `land`, refuses a landing it misses by
 *    more than a centimetre, and refuses an end before the take-off and a
 *    negative gravity. Without a velocity, it solves the projectile from the
 *    posture before it at take-off to where that posture holds the root at
 *    `to`.
 * 6. Two writes of the same second agree exactly in either order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the closed forms, the refusals, the flight record and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the owner's solves and parts and reads their writers' postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Every expectation is the drag-free projectile's closed form recomputed in the test.
 */
export async function test_motions_authoring_flight(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const projectile = (
    from: IAutoMovieVector3,
    v: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => ({
    x: from.x + v.x * t,
    y: from.y + v.y * t - (g * t * t) / 2,
    z: from.z + v.z * t,
  });

  // 1 and 2: seeded pairs of points, each solved by apex and by time.
  const rng: () => number = makeRng(4331);
  let apexHolds: boolean = true;
  let timeHolds: boolean = true;
  for (let i: number = 0; i < 16; ++i) {
    const from: IAutoMovieVector3 = {
      x: rng() * 4 - 2,
      y: 0.8 + rng() * 0.6,
      z: rng() * 4 - 2,
    };
    const to: IAutoMovieVector3 = {
      x: rng() * 4 - 2,
      y: 0.5 + rng() * 2.6,
      z: rng() * 4 - 2,
    };
    const apex: number = Math.max(0, to.y - from.y) + 0.05 + rng() * 0.8;
    const byApex: IAutoMovieMotionHumanFlight.ISolved =
      AutoMovieMotionHumanFlight.solve(context, {
        from: world(from),
        to: world(to),
        apex,
      });
    apexHolds &&=
      nclose((byApex.velocity.y * byApex.velocity.y) / (2 * g), apex, 1e-9) &&
      vclose(projectile(from, byApex.velocity, byApex.seconds), to, 1e-9);
    const seconds: number = 0.3 + rng() * 0.9;
    const byTime: IAutoMovieMotionHumanFlight.ISolved =
      AutoMovieMotionHumanFlight.solve(context, {
        from: world(from),
        to: world(to),
        seconds,
      });
    timeHolds &&=
      byTime.seconds === seconds &&
      vclose(projectile(from, byTime.velocity, seconds), to, 1e-9);
  }
  TestValidator.predicate(
    "an apex-solved flight peaks at the apex and arrives at the target",
    apexHolds,
  );
  TestValidator.predicate(
    "a time-solved flight arrives at the target after that time",
    timeHolds,
  );

  // 3: the solve's refusals.
  function refusal(build: () => unknown): readonly [string, string] | null {
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      build,
    );
    return caught === null ? null : [caught.kind, caught.axis];
  }
  const low: IAutoMovieMotionFrameTarget = world({ x: 0, y: 1, z: 0 });
  const rim: IAutoMovieMotionFrameTarget = world({ x: 0, y: 3.05, z: 1 });
  TestValidator.equals(
    "solve refuses neither or both, a non-positive value and an apex below the rise",
    [
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, { from: low, to: rim }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          from: low,
          to: rim,
          apex: 3,
          seconds: 1,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          from: low,
          to: rim,
          seconds: 0,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          from: low,
          to: rim,
          apex: 1,
        }),
      ),
    ],
    [
      ["parameter", "apex"],
      ["parameter", "apex"],
      ["parameter", "seconds"],
      ["reach", "apex"],
    ],
  );

  // 4: the arc's root.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.2, release: 0.4 },
  );
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const start: number = phases.at("start");
  const contact: number = phases.at("contact");
  const velocity: IAutoMovieVector3 = { x: 0.4, y: 2.2, z: 1.1 };
  const rooted = (
    part: IAutoMovieMotionHumanAuthoring.IPart,
  ): ((seconds: number) => IAutoMovieVector3) => {
    const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
    primitive.prepare?.(before);
    return (seconds: number): IAutoMovieVector3 =>
      primitive.write(entry, seconds, before).root;
  };
  const arc: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanFlight.arc(
    context,
    { phases, from: "start", to: "contact", velocity },
  );
  const root: (seconds: number) => IAutoMovieVector3 = rooted(arc);
  const peak: number = start + velocity.y / g;
  const h: number = 1e-5;
  TestValidator.predicate(
    "the root leaves its place and rides the parabola, level at vy / g",
    vclose(root(start), entry.root, 0) &&
      vclose(
        root(contact),
        projectile(entry.root, velocity, contact - start),
        1e-12,
      ) &&
      nclose((root(peak + h).y - root(peak - h).y) / (2 * h), 0, 1e-6),
  );
  const coast: (seconds: number) => IAutoMovieVector3 = rooted(
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      from: "start",
      to: "contact",
      velocity,
      gravity: 0,
    }),
  );
  TestValidator.predicate(
    "no gravity coasts on a straight line",
    vclose(
      coast(contact),
      AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(velocity, contact - start),
      ),
      1e-12,
    ),
  );

  // 5: the flight record, the landing and the arc's refusals.
  const turning: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      from: "start",
      to: "contact",
      velocity,
      momentum: { kind: "turns", somersault: 1, twist: 0 },
    });
  TestValidator.predicate(
    "only an arc with momentum carries the flight, over its window",
    arc.flight === undefined &&
      turning.flight !== undefined &&
      turning.flight.from === start / phases.duration &&
      turning.flight.to === contact / phases.duration,
  );
  const landed: IAutoMovieVector3 = projectile(
    entry.root,
    velocity,
    contact - start,
  );
  const landing: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      from: "start",
      to: "contact",
      velocity,
      land: world(landed),
    });
  landing.primitives[0]!.prepare?.(before);
  TestValidator.predicate(
    "a met landing emits land at the arc's end; none without one",
    arc.events.length === 0 &&
      landing.events.length === 1 &&
      landing.events[0]!.name === "land" &&
      landing.events[0]!.share === contact / phases.duration,
  );
  TestValidator.equals(
    "the arc refuses a missed landing, an end before take-off and negative gravity",
    [
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          from: "start",
          to: "contact",
          velocity,
          land: world({ ...landed, y: landed.y + 0.05 }),
        }).primitives[0]!.prepare?.(before),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          from: "contact",
          to: "start",
          velocity,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          from: "start",
          to: "contact",
          velocity,
          gravity: -1,
        }),
      ),
    ],
    [
      ["reach", "land"],
      ["parameter", "to"],
      ["parameter", "gravity"],
    ],
  );

  // 5b: without a velocity, the arc flies from the posture before it at
  // take-off to where that posture holds the root at its end (a hang base's
  // stance on the rim), the projectile through both.
  const caught: IAutoMovieVector3 = AutoMovieEngineVector3.add(entry.root, {
    x: 0.3,
    y: 1.1,
    z: 0.6,
  });
  const based: IAutoMovieMotionHumanPrimitive.Reader = (seconds: number) =>
    seconds >= contact ? { ...entry, root: caught } : entry;
  const meeting: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanFlight.arc(
    context,
    { phases, from: "start", to: "contact" },
  ).primitives[0]!;
  meeting.prepare?.(based);
  const span: number = contact - start;
  const solved: IAutoMovieVector3 = {
    x: (caught.x - entry.root.x) / span,
    y: (caught.y - entry.root.y + (g * span * span) / 2) / span,
    z: (caught.z - entry.root.z) / span,
  };
  TestValidator.predicate(
    "an arc without a velocity meets the posture before it at its end",
    vclose(meeting.write(entry, contact, based).root, caught, 1e-12) &&
      vclose(
        meeting.write(entry, start + span / 3, based).root,
        projectile(entry.root, solved, span / 3),
        1e-12,
      ),
  );

  // 6: determinism in sample order.
  const fresh: (seconds: number) => IAutoMovieVector3 = rooted(
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      from: "start",
      to: "contact",
      velocity,
    }),
  );
  const late: IAutoMovieVector3 = fresh(contact);
  const early: IAutoMovieVector3 = fresh(peak);
  TestValidator.predicate(
    "writes agree exactly whatever the sample order",
    vclose(late, root(contact), 0) && vclose(early, root(peak), 0),
  );
}
