import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPartEnteredStanding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanBase as Base,
  AutoMovieMotionHumanEntry as Entry,
} from "../../../../index";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts",
  line: 18,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(position: IAutoMovieVector3) {
  return { type: "world" as const, transform: { position, rotation: IDENTITY } };
}

function admit<P extends string>(
  operation:
    | IAutoMovieMotionHumanOperand<P | "start" | "end">
    | IAutoMovieMotionHumanPartEntered
    | IAutoMovieMotionHumanPartEnteredStanding,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): IAutoMovieMotionPerformance {
  const direct = operation.type === "entered" || operation.type === "enteredStanding";
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `base-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: direct ? operation : { type: "input", operation: operation.type, name: "base" },
          parts: [],
          policy: {},
        },
        binding: direct ? { timing: { phases } } : { timing: { phases }, operands: { base: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanBase", () => {
  test("entered, enteredStanding and stand hold the standing root and enforce entry base requirements", () => {
    const hold = [{ name: "hold", length: 0.5, fixed: true }] as const;
    for (const op of [
      Base.entered(),
      Base.entered({ require: Entry.base(["standing"]) }),
      Base.enteredStanding(),
      Base.stand(),
    ]) {
      const prepared = motionSession().motion.author.prepare(admit(op, hold));
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const start = readPerformance(prepared.value, 0).performers[0]!.root.position;
      const end = readPerformance(prepared.value, 0.5).performers[0]!.root.position;
      assert.ok(
        AutoMovieGeometryVector3.distance(start, end) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      );
    }

    const refused = motionSession().motion.author.prepare(
      admit(Base.entered({ require: Entry.base(["seated"]) }), hold),
    );
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.kind, "parameter");
  });

  test("dip lowers the hips over planted feet and returns deterministically", () => {
    const phases = [
      { name: "down", length: 0.4, fixed: true, event: false },
      { name: "deepest", length: 0.4, fixed: true },
    ] as const;
    const op = Base.dip<"down" | "deepest" | "start" | "end">({
      times: { start: "start", deepest: "deepest", end: "end" },
      depth: 0.12,
    });
    const performance = admit(op, phases);
    const first = motionSession().motion.author.prepare(performance);
    const second = motionSession().motion.author.prepare(performance);
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));
    const startY = readPerformance(first.value, 0).performers[0]!.root.position.y;
    const midY = readPerformance(first.value, 0.4).performers[0]!.root.position.y;
    const endY = readPerformance(first.value, 0.8).performers[0]!.root.position.y;
    assert.ok(midY < startY - 0.08, `midY ${midY} vs startY ${startY}`);
    assert.ok(Math.abs(endY - startY) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert.deepEqual(
      readPerformance(first.value, 0.4).performers[0]!.root,
      readPerformance(second.value, 0.4).performers[0]!.root,
    );
  });

  test("travel and route walk straight to the destination with explicit step parameters", () => {
    const target = world({ x: 0, y: 0, z: 1.2 });
    const travel = Base.travel<"walk" | "start" | "end">({
      target,
      steps: { lead: "right", length: 0.6, period: 0.6, swing: 0.4, lift: 0.05 },
      start: "start",
      end: "end",
    });
    const performance = admit(travel, [
      { name: "walk", length: Base.route(travel), fixed: true, event: false },
    ]);
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    const end = readPerformance(prepared.value, prepared.value.interval.end).performers[0]!.root.position;
    assert.ok(AutoMovieGeometryVector3.horizontalDistance(end, target.transform.position) <= 0.05);
  });

  test("seating, kneeling, rising, support and floor-transition builders declare valid operations", () => {
    assert.deepEqual(Base.requireStationarySeatAndFeet(), {
      type: "entered",
      props: { require: { base: "seated", stationary: true } },
    });
    assert.deepEqual(Base.seat(), { type: "entered", props: { require: { base: "seated" } } });
    assert.deepEqual(Base.kneel(), { type: "entered", props: { require: { base: "kneeling" } } });
    assert.deepEqual(Base.lie(), { type: "entered", props: { require: { base: "lying" } } });

    const seat = { at: { x: 0, y: 0.45, z: -0.1 }, yaw: 0, depth: 0.45 };
    const seating = Base.prepareSeating({ seat, descent: 0.5, forward: 0.4, settle: 0.3, hold: 0.5 });
    assert.equal(seating.operation.type, "support");
    assert.equal(seating.operation.props.ends, "seated");
    admit(seating.operation, seating.clock.phases);

    const lap = Base.lap<"contact" | "seated">({ partner: "b", times: { contact: "contact", seated: "seated" } });
    assert.equal(lap.type, "support");
    admit(lap, [{ name: "contact", length: 0.5, fixed: true }, { name: "seated", length: 0.5, fixed: true }]);

    const car = Base.carEntry({
      seat,
      approach: world({ x: 0.6, y: 0, z: 0 }),
      settling: 0.3,
      transfer: 0.4,
      swing: 0.4,
      hold: 0.5,
    });
    assert.equal(car.operation.type, "sided");
    admit(car.operation, car.clock.phases);

    const rise = Base.standUp<"seatOff" | "standing">({ times: { seatOff: "seatOff", standing: "standing" } });
    assert.equal(Base.measureRise(rise, { end: "seatOff" }).type, "operation");
    admit(rise, [{ name: "seatOff", length: 0.5, fixed: true }, { name: "standing", length: 0.5, fixed: true }]);

    const kneel = Base.prepareKneelTransition({
      kind: "both",
      knee: "left",
      hold: 0.5,
      rise: true,
      step: 0.3,
      lower: 0.4,
      settle: 0.2,
      posture: { trunk: { pitch: 5 } },
    });
    assert.equal(kneel.operation.type, "support");
    assert.equal(kneel.operation.props.ends, "standing");
    admit(kneel.operation, kneel.clock.phases);
    const kneeling = { kind: "one", knee: "left", hold: 0.5, rise: false, step: 0.3, lower: 0.4, settle: 0.2, posture: {} } as const;
    assert.deepEqual(Base.prepareKneelTransition({ ...kneeling, hands: 0.8 }).operation.props.selfContacts!
      .map(({ on }) => "inset" in on ? on.inset : undefined), [0.8]);
    assert.deepEqual(Base.prepareKneelTransition({ ...kneeling, hands: "free" }).operation.props.selfContacts, []);
    const stool = { type: "site", entity: "stool", site: "top" } as const;
    const crossed = Base.prepareSeating({ seat, descent: 0.5, forward: 0.4, settle: 0.3, hold: 0.5,
      cross: { side: "right", duration: 0.6, target: stool } });
    assert.deepEqual(crossed.operation.props.contacts!.filter(({ effector }) => effector.type === "foot"), [
      { effector: { type: "foot", side: "right" }, end: "seated" }, { effector: { type: "foot", side: "left" } },
      { effector: { type: "foot", side: "right" }, target: stool, start: "crossed" },
    ]);

    const getUp = Base.getUp<"start" | "kneel" | "stood">({
      lead: "left",
      start: "start",
      route: [
        { stage: "halfKneel", time: "kneel", posture: { trunk: { pitch: 10 } } },
        { stage: "stood", time: "stood", posture: { joints: {} } },
      ],
    });
    assert.equal(getUp.type, "support");
    assert.equal(getUp.props.ends, "standing");
    admit(getUp, [{ name: "kneel", length: 0.5, fixed: true }, { name: "stood", length: 0.5, fixed: true }]);

    const stanceSupport = Base.support({
      stances: [
        {
          contacts: [
            { part: "leftFoot", kind: "bear", target: { kind: "point", at: { x: 0.1, y: 0, z: 0 }, frame: "world" } },
            { part: "rightFoot", kind: "bear", target: { kind: "point", at: { x: -0.1, y: 0, z: 0 }, frame: "world" } },
          ],
          duration: 0.5,
        },
      ],
      ends: { kind: "standing" },
    });
    assert.equal(stanceSupport.type, "stanceSupport");
    admit(stanceSupport, [{ name: "hold", length: 0.5, fixed: true }]);

    const feet = [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }] as const;
    const hop = Base.supportOnClock<"up" | "down" | "start" | "end">({
      stances: [{ time: "start", contacts: feet }, { time: "up", contacts: [] }, { time: "down", contacts: feet }],
      flights: [{ start: "up", end: "down" }],
      keys: [{ time: "up", posture: "entered", stop: false }, { time: "down", posture: "entered", stop: false }],
      balance: "free",
      ends: "standing",
    });
    assert.equal(hop.type, "support");
    assert.deepEqual(hop.props.stances!.map(({ time }) => time), ["start", "up", "down"]);
    admit(hop, [{ name: "up", length: 0.3, fixed: true }, { name: "down", length: 0.3, fixed: true }]);
  });

  test("movement, apparatus, climbing, rolling and swimming base builders declare valid operations", () => {
    const hold = [{ name: "hold", length: 1, fixed: true }] as const;
    const scoot = Base.scoot<"hold" | "start" | "end">({
      side: "left",
      by: 0.2,
      times: { seatOff: "start", seatContact: "end" },
    });
    assert.equal(Base.measureScoot(scoot).type, "operation");
    admit(scoot, hold);

    admit(Base.brace<"hold">({ time: "hold", kind: "push" }), hold);
    admit(Base.lower<"hold" | "start" | "end">({
      hand: "right",
      goal: world({ x: 0, y: 0.4, z: 0.3 }),
      strategy: "squat",
      times: { start: "start", deepest: "hold", end: "end" },
    }), hold);
    admit(Base.fly<"hold" | "start" | "end">({
      route: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 2 }],
      start: "start",
      end: "end",
    }), hold);
    admit(Base.nestle<"hold" | "start" | "end">({
      partner: "b",
      region: "sternum",
      partnerRegion: "sternum",
      start: "start",
      end: "end",
    }), hold);
    admit(Base.settle<"hold" | "start" | "end">({
      frame: world({ x: 0, y: 0, z: 0 }),
      posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
      start: "start",
      end: "end",
    }), hold);
    admit(Base.ride<"hold" | "start" | "end">({
      site: { type: "site", entity: "deck", site: "stand" },
      posture: "stand",
    }), hold);
    admit(Base.hang<"hold" | "start" | "end">({
      stances: [{
        time: "hold",
        holds: [
          { effector: { type: "hand", side: "left" }, kind: "grip", target: { type: "site", entity: "bar", site: "left" } },
          { effector: { type: "hand", side: "right" }, kind: "grip", target: { type: "site", entity: "bar", site: "right" } },
        ],
      }],
    }), hold);

    const rope = Base.prepareRopeTraverse({ kind: "traverse", rope: "rope", line: "line", along: 1, style: "monkey" });
    assert.equal(rope.operation.type, "climb");
    assert.equal(Base.measureClimb(rope.operation).type, "operation");
    admit(rope.operation, rope.clock.phases);

    const translation = Base.ropeTranslation({
      frame: { position: { x: 0, y: 3, z: 0 }, rotation: IDENTITY },
      velocity: { x: 1, y: 0, z: 0 },
    });
    assert.equal(translation.type, "entity");

    admit(Base.lieDown<"hold" | "start">({ start: "start", route: [{ posture: "supine", time: "hold" }] }), hold);
    admit(Base.lieOn<"hold" | "start" | "end">({
      prop: "bed",
      surface: "mattress",
      edge: "edge",
      position: "supine",
      start: "start",
      times: ["hold"],
    }), hold);
    admit(Base.roll<"tucked" | "rolled" | "risen" | "start">({
      direction: "forward",
      start: "start",
      tucked: "tucked",
      rolled: "rolled",
      risen: "risen",
      tuck: { both: { hip: 120, knee: 120 } },
    }), [
      { name: "tucked", length: 0.3, fixed: true },
      { name: "rolled", length: 0.4, fixed: true },
      { name: "risen", length: 0.3, fixed: true },
    ]);

    const logRoll = Base.prepareLogRoll({ type: "halfTurns", toward: "left", halfTurns: 2, seconds: 2 });
    assert.equal(logRoll.operation.type, "tumble");
    admit(logRoll.operation, logRoll.clock.phases);

    const crab = Base.prepareCrabWalk({ to: { x: 0, y: 0, z: 1 }, lead: "feet", backbend: false,
      height: 0.22, count: 3, lift: 0.04, lower: 1, cycle: 1.2 });
    assert.equal(crab.operation.type, "crawl");
    admit(crab.operation, crab.clock.phases);

    admit(Base.crawlDown<"hold" | "start" | "end">({
      start: "start",
      palms: "hold",
      end: "end",
      posture: "quadruped",
    }), hold);
    admit(Base.slide<"hold" | "start" | "end">({
      part: "soles",
      plane: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      friction: 0.2,
      start: "start",
      end: "end",
    }), hold);
    admit(Base.coast<"hold" | "start" | "end">({}), hold);

    const swing = Base.prepareSwing({
      holds: [
        { effector: { type: "hand", side: "left" }, kind: "grip", target: { type: "site", entity: "bar", site: "left" } },
        { effector: { type: "hand", side: "right" }, kind: "grip", target: { type: "site", entity: "bar", site: "right" } },
      ],
      amplitude: 30,
    });
    assert.equal(swing.operation.type, "swing");
    assert.deepEqual(Base.measureSwing(swing.operation), {
      type: "operation",
      operation: swing.operation,
      start: "bottom1",
      end: "bottom2",
    });
    admit(swing.operation, swing.clock.phases);

    const swim = Base.swim<"hold" | "start" | "end">({
      stroke: "frontCrawl",
      cycles: 2,
      water: 1.2,
      start: "start",
      end: "end",
    });
    assert.equal(Base.measureSwim(swim).type, "operation");
    admit(swim, hold);
  });
});
