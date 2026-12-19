import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCourt } from "./AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanThrowing } from "./AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL } from "../../../executable/cases/THROW_CASE_BALL";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

const POSTURE = { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} };

/** A held dribble bounces the ball under the dominant hand for the authored count. */
test("court dribble prepares the authored bounces with a held ball", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const context = fixture.context(
    { ball: "ball", count: 2, period: 0.8, contact: 0.3, palm: { x: -0.25, y: 0.1, z: 0.25 }, stroke: 0.2 } as never,
    { props: [THROW_CASE_BALL], holds: { right: "ball" } } as never,
  );
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanCourt.dribble(context));
  assert.ok(motion.end > 0);
});

/** The high-hand contest raises both palms from a crouch and holds them high. */
test("court highHandContest prepares the laid contest over the authored point", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCourt.highHandContest(
      fixture.context({ at: { x: 0, y: 2.6, z: 0.6 } }),
    ),
  );
  assert.ok(motion.end > 0);
});

/** holdsBall reports whether the performer enters holding the named ball. */
test("court holdsBall reads the entered holding hand for the named ball", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const holding = fixture.context({}, { holds: { right: "ball" } });
  const free = fixture.context({});
  assert.equal(AutoMovieMotionHumanCourt.holdsBall(holding, "ball"), true);
  assert.equal(AutoMovieMotionHumanCourt.holdsBall(free, "ball"), false);
  assert.equal(AutoMovieMotionHumanCourt.holdsBall(holding, "other"), false);
});

/** A rebound jumps off both feet toward the rim and reaches both palms. */
test("court rebound prepares the jump toward the authored rebound point", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCourt.rebound(fixture.context({ at: { x: 0, y: 2.7, z: 0.8 } })),
  );
  assert.ok(motion.end > 0);
});

/** rimHand targets the front rim arc with one or two palms around the hoop. */
test("court rimHand builds a ring goal on the hoop rim opening", (): void => {
  const single = AutoMovieMotionHumanCourt.rimHand("hoop", 0.23, "right", 1);
  assert.equal(single.target.type, "ring");
  if (single.target.type === "ring") {
    assert.equal(single.target.of.type, "site");
    assert.equal(single.target.radius, 0.23);
    assert.equal(single.target.share, 0.25);
  }
  const paired = AutoMovieMotionHumanCourt.rimHand("hoop", 0.23, "left", 2);
  if (paired.target.type === "ring") assert.equal(paired.target.share, 0.375);
});

/** The hammer turn rehearses its whole turns on the authored heel, ball and plant marks. */
test("sport hammerTurn prepares the authored turns and recovery", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const point = (x: number, z: number) => ({
    type: "world" as const,
    transform: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const beat = { seconds: 0.4, posture: POSTURE };
  const motion = requireMotionValue(
    AutoMovieMotionHumanSport.hammerTurn(
      fixture.context({
        pivot: "left",
        windup: beat,
        turns: [{
          heel: { ...beat, target: point(-0.1, 0) },
          ball: { ...beat, target: point(0.15, 0) },
          plant: { ...beat, target: point(0, 0.2) },
        }],
        recovery: beat,
      } as never),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A chest trap yields the sternum to the incoming ball and takes its speed away. */
test("sport chestTrap prepares the sternum trap at the authored point", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const ball = { ...THROW_CASE_BALL, subject: "ball", held: undefined };
  const motion = requireMotionValue(
    AutoMovieMotionHumanSport.chestTrap(
      fixture.context(
        { ball: "ball", point: { x: 0, y: 1.25, z: 0.35 }, impact: 0.4, recovery: 0.4 } as never,
        { props: [ball] },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A thigh trap receives the descending ball on the raised thigh and settles. */
test("sport thighTrap prepares the raised thigh reception and settle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const ball = { ...THROW_CASE_BALL, subject: "ball", held: undefined };
  const beat = { seconds: 0.2, posture: POSTURE };
  const motion = requireMotionValue(
    AutoMovieMotionHumanSport.thighTrap(
      fixture.context(
        {
          ball: "ball",
          side: "right",
          share: 0.6,
          gather: beat,
          lift: beat,
          receive: beat,
          lower: beat,
          settle: beat,
        } as never,
        { props: [ball] },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A staged pass swings the free palm through the authored release frame. */
test("throwing pass prepares an implied palm pass at its release frame", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const release = {
    position: { x: -0.2, y: 1.2, z: 0.35 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const motion = requireMotionValue(
    AutoMovieMotionHumanThrowing.pass(
      fixture.context(
        {
          side: "right",
          ball: "ball",
          release,
          velocity: { x: 0, y: 1, z: 5 },
          deliver: 0.3,
          recover: 0.3,
          follow: 0.2,
        } as never,
        { props: [THROW_CASE_BALL], holds: { right: "ball" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** Throwing at a mark follows the style's release angle and duration. */
test("throwing throwObject prepares the authored style's aimed release", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const target: IAutoMovieMotionTargetPoint = {
    kind: "point",
    at: { x: 0, y: 1.3, z: 4 },
    frame: "world",
  };
  const motion = requireMotionValue(
    AutoMovieMotionHumanThrowing.throwObject(
      fixture.context(
        { target, style: "overarm", prop: "ball" },
        { props: [THROW_CASE_BALL], holds: { right: "ball" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A stride throw steps the opposite foot forward while delivering the held ball. */
test("throwing strideThrow prepares the overarm delivery with its stride", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const context = fixture.context(
    { side: "right", ball: "ball", stride: 0.5, target: { x: 0, y: 1.3, z: 4 }, speed: 8 } as never,
    { props: [THROW_CASE_BALL], holds: { right: "ball" } } as never,
  );
  const motion = requireMotionValue(AutoMovieMotionHumanThrowing.strideThrow(context));
  assert.ok(motion.end > 0);
});

/** A court box-out seals low for the authored hold and relaxes to upright. */
test("court boxOut prepares the low seal and upright recovery", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCourt.boxOut(fixture.context({ hold: 0.5, relax: 0.3 })),
  );
  assert.ok(motion.end > 0);
  assert.deepEqual(
    motion.events.map(({ name }) => name),
    ["ready", "relax"],
  );
});

/** A court ready stance settles into the crouched athletic guard and holds. */
test("court ready prepares the crouched athletic ready stance", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCourt.ready(fixture.context({ hold: 0.6, set: 0.25 })),
  );
  assert.ok(motion.end > 0);
  assert.deepEqual(
    motion.events.map(({ name }) => name),
    ["ready", "relax"],
  );
});

/** A court guard keeps the requested gap toward the protected point. */
test("court guard prepares the guarded separation from the attacker", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCourt.guard(
      fixture.context({
        opponent: "b",
        protect: { x: 0, y: 1, z: 0.52 },
        gap: 0.5,
        seconds: 3,
      }),
    ),
  );
  assert.ok(motion.end > 0);
});

/** catchObject refuses a reception whose launch anchor cannot be read. */
test("throwing catchObject refuses an unresolvable launch anchor", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const finding = readMotionFinding(
    AutoMovieMotionHumanThrowing.catchObject(
      fixture.context({ partner: "delivery", ball: "ball", intercept: 1 } as never),
    ),
  );
  assert.equal(finding.kind, "parameter");
});
