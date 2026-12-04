import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionSlot,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanGrip } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * `AutoMovieMotionHumanGrip.on` grips a site: it reaches it, closes the digits
 * on it, claims it, and either takes the prop into custody or lets it go.
 *
 * An m-average performer stands before a carton with side handles. The phases
 * are approach (0.6 s), hold (0.5 s) and release (0.4 s).
 *
 * Scenarios:
 *
 * 1. A grip of the carton's right handle at `contact`, released at `release`,
 *    gives the right arm and hand tracks, including a right-hand preshape
 *    over the approach, and the `grip` and `release`
 *    events at their local seconds, a `grip` claim of the handle from
 *    `contact` to `release` held by the right hand, a grip contact window on
 *    the carton over the same shares that does not carry it (`carries: false`,
 *    nothing attaches it to the hand), no hold, and the defaults
 *    `grip.preshapePeak`, `grip.closure` and `grip.open`, and the one skill
 *    reading `grip.aperture`, the preshape's margin within the elite's 25 mm
 *    and the novice's 35 mm widened by their scatter. The prepared act
 *    admits either hand's grasp of its own handle at `contact`.
 * 2. The same grip with no release takes the carton: one hold of the carton from
 *    the `contact` share at the named handle, the claim carrying the carton (`custody: "entity"`)
 *    past the action, the window to the action's end carrying it.
 * 3. With the left hand already holding the carton, the right hand's grip supports
 *    it without carrying it: no hold and a window with `carries: false`, until
 *    `take: true` asks for the pass, whose window carries it.
 * 4. The performer bends the left elbow to 90 degrees so the right hand can
 *    reach the left forearm. The grip takes nothing, reads no aperture margin,
 *    and records contact with that body region.
 * 5. Gripped and set down in one act: a placement worn on the head gives the wear
 *    record from the `release` share, a window that carries the carton to the
 *    release, and reports `place.setback`. A held-carton stage that raises the
 *    right handle 5 cm in world Y also makes the grip window carry the carton.
 * 6. Refusals by kind and axis: a placement with no release (`parameter`,
 *    `place`), a take with a release (`parameter`, `take`), a take of a body
 *    site (`parameter`, `take`) and a return with no release (`parameter`,
 *    `back`); a hand entering with another prop is not refused, since the act
 *    may let that prop go before the closure.
 * 7. Building the same grip twice gives identical parts' data, so the grip depends
 *    on nothing but its inputs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names every field of the part the grip states, the take rule and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the parts through the public owner on a stored body and a stock carton.
 * @evidence contracts/development/testing.md#independent-expectations Event and claim times use the phases' seconds. Contact windows divide those seconds by the duration. The preshape peaks at the `grip.preshapePeak` default's share of the approach.
 */
export async function test_motions_authoring_grip_on(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const height = 0.33;
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height,
      depth: 0.36,
      sideHandles: true,
    }),
    // Both side handles are at half height. Keep them just below the
    // shoulders and in front of the torso, with room for the 5 cm lift.
    { at: { x: 0, y: body.measure.shoulderHeight - 0.15 - height / 2, z: 0.34 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton] },
  );
  const phases: IAutoMovieMotionHumanPhases = phasesOf(context);
  const duration: number = phases.end;
  const contact: number = phases.time("contact");
  const release: number = phases.time("release");
  const handle = { type: "site", entity: "carton", site: "right" } as const;

  // 1. A grip released within the action.
  const released: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      time: "contact",
      release: "release",
    });
  TestValidator.predicate(
    "the prepared grip reaches with its right arm and closes the right fingers",
    released.tracks.some((track) => track.type === "limb" && track.limb === "rightArm") &&
      released.tracks.some((track) => track.type === "joint" && track.bone.startsWith("rightIndex")),
  );
  const peak: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "grip.preshapePeak",
  }).value;
  TestValidator.predicate(
    "the right fingers open over the approach and reach their aperture at the preshape peak",
    released.tracks.some((track) =>
      track.type === "joint" && track.bone.startsWith("rightIndex") &&
      track.start === 0 && track.end === contact &&
      track.weight?.times.some((time) => Math.abs(time - peak * contact) < 1e-9)),
  );
  TestValidator.equals(
    "grip and release events at their local seconds",
    released.events
      .filter(
        (e: IAutoMovieMotionEvent): boolean =>
          e.name === "grip" || e.name === "release",
      )
      .map((e: IAutoMovieMotionEvent): [string, number] => [e.name, e.time]),
    [
      ["grip", contact],
      ["release", release],
    ],
  );
  TestValidator.equals(
    "the handle is claimed by the right hand from contact to release",
    released.claims.map((c: IAutoMovieMotionSlot.IClaim) => [
      c.entity,
      c.site,
      c.role,
      c.holder.effector,
      c.start,
      c.end,
      c.custody ?? "holder",
    ]),
    [["carton", "right", "grip", "rightHand", contact, release, "holder"]],
  );
  TestValidator.equals(
    "a grip window on the carton over the same shares",
    (released.contacts ?? []).map((w) => [
      w.part,
      w.kind,
      w.start,
      w.end,
      w.support,
    ]),
    [
      [
        "rightHand",
        "grip",
        contact / duration,
        release / duration,
        { kind: "prop", subject: "carton", carries: false },
      ],
    ],
  );
  TestValidator.equals("a released grip holds nothing", released.holds, []);
  TestValidator.predicate(
    "the preshape and closure defaults are reported",
    ["grip.preshapePeak", "grip.closure", "grip.open"].every(
      (key: string): boolean =>
        released.defaults.some(
          (use: IAutoMovieMotionHumanDefault.IUse): boolean => use.key === key,
        ),
    ),
  );
  const margins = (part: IAutoMovieMotionHumanPreparedPart) =>
    (part.variations ?? []).filter((use) => use.key === "grip.aperture");
  TestValidator.predicate(
    "a prop grip reports its preshape's aperture margin, between the elite's 25 mm and the novice's 35 mm widened by their scatter",
    margins(released).length === 1 &&
      margins(released)[0]!.value > 0.025 * (1 - 2 * Math.SQRT2 * 0.1) &&
      margins(released)[0]!.value < 0.035 * (1 + 2 * Math.SQRT2 * 0.1),
  );

  // 1b. Composed through the act and sampled at the closure: the arm's
  // planner admits the grasp the grip chose.
  for (const side of ["left", "right"] as const)
    TestValidator.equals(
      `the ${side} hand's grip of its handle composes and plans through the closure`,
      refusal(() => {
        const grip = AutoMovieMotionHumanGrip.on(context, {
          phases, target: { type: "site", entity: "carton", site: side },
          side, time: "contact", release: "release",
        });
        const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [grip],
        });
        const frames = motion.inputs.map(({ target, delay }) =>
          AutoMovieMotionHumanFrame.prepareSample(context, { target, ...(delay === undefined ? {} : { delay }) })(contact));
        AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(contact, frames, undefined, context.entry.posture);
      }),
      null,
    );

  // 2. A take.
  const taken: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      time: "contact",
    });
  TestValidator.equals(
    "a take holds the named handle of the carton from the contact share",
    taken.holds.map((hold) => [hold.side, hold.prop, hold.site, hold.grip, hold.start]),
    [["right", "carton", "right", "power", contact / duration]],
  );
  TestValidator.equals(
    "a take's claim carries the carton past the action",
    taken.claims.map((c: IAutoMovieMotionSlot.IClaim) => [
      c.start,
      c.end,
      c.custody,
    ]),
    [[contact, Infinity, "entity"]],
  );
  TestValidator.equals(
    "a take's window runs to the action's end and carries the carton",
    (taken.contacts ?? []).map((w) => [w.start, w.end, w.support]),
    [[contact / duration, 1, { kind: "prop", subject: "carton" }]],
  );

  // 3. A supporting second hand, and a pass.
  const holding: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton], holds: { left: "carton" } },
  );
  const support: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(holding, {
      phases: phasesOf(holding),
      target: handle,
      side: "right",
      time: "contact",
    });
  const pass: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(holding, {
      phases: phasesOf(holding),
      target: handle,
      side: "right",
      time: "contact",
      take: true,
    });
  TestValidator.predicate(
    "a second hand supports without carrying unless it takes the prop",
    support.holds.length === 0 &&
      pass.holds.length === 1 &&
      (support.contacts ?? []).every(
        (w) => w.support.kind === "prop" && w.support.carries === false,
      ) &&
      (pass.contacts ?? []).every(
        (w) => w.support.kind === "prop" && w.support.carries === undefined,
      ),
  );

  // 4. One's own forearm.
  const entry = context.entry.posture;
  const self: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        ...entry,
        joints: { ...entry.joints, leftLowerArm: [90, 0, 0] },
      },
    },
  );
  const selfPhases: IAutoMovieMotionHumanPhases = phasesOf(self);
  const forearm = { type: "site", site: "forearmLeft" } as const;
  const own: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    self,
    {
      phases: selfPhases,
      target: forearm,
      side: "right",
      time: "contact",
      release: "release",
    },
  );
  TestValidator.equals(
    "a grip of one's own forearm bears on the performer's own region, takes nothing and reads no aperture margin",
    [own.holds, margins(own), (own.contacts ?? []).map((w) => w.support)],
    [
      [],
      [],
      [
        {
          kind: "person",
          subject: self.subject,
          type: "region",
          region: "forearmLeft",
        },
      ],
    ],
  );

  // 4b. Gripped and set down in one act.
  const worn: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      time: "contact",
      release: "release",
      place: {
        target: {
          type: "wear",
          on: { type: "link", link: "head" },
          offset: {
            position: { x: 0, y: 0.1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
    });
  TestValidator.equals(
    "a placement wears the carton on the head from the release",
    worn.wears.map((wear) => [wear.prop, wear.bone, wear.start]),
    [["carton", "head", release / duration]],
  );
  TestValidator.equals(
    "a placement's window carries the carton to the release",
    (worn.contacts ?? []).map((w) => w.support),
    [{ kind: "prop", subject: "carton" }],
  );
  // 4c. Gripped, lifted and let go in one act.
  const lifted: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      time: "contact",
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: "carton", site: "right" },
            target: {
              type: "offset",
              of: handle,
              axes: "world",
              transform: {
                position: { x: 0, y: 0.05, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            track: "frozen",
          },
          start: "release",
        },
      ],
      release: "release",
    });
  TestValidator.equals(
    "a stage that moves the gripped carton makes its window carry it",
    (lifted.contacts ?? []).map((w) => w.support),
    [{ kind: "prop", subject: "carton" }],
  );
  TestValidator.equals(
    "a placement reports the set-down's setback",
    worn.defaults.some(
      (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
        use.key === "place.setback",
    ),
    true,
  );

  // 5. Refusals.
  TestValidator.equals(
    "a placement with no release refuses on place",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: handle,
        side: "right",
        time: "contact",
        place: {
          target: {
            type: "rest",
            on: {
              type: "world",
              transform: {
                position: { x: 0, y: 0.8, z: 0.6 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        },
      }),
    ),
    ["parameter", "place"],
  );
  TestValidator.equals(
    "a take with a release refuses on take",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: handle,
        side: "right",
        time: "contact",
        release: "release",
        take: true,
      }),
    ),
    ["parameter", "take"],
  );
  TestValidator.equals(
    "a take of a body site refuses on take",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(self, {
        phases: selfPhases,
        target: forearm,
        side: "right",
        time: "contact",
        take: true,
      }),
    ),
    ["parameter", "take"],
  );
  TestValidator.equals(
    "a return with no release refuses on back",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: handle,
        side: "right",
        time: "contact",
        back: "release",
      }),
    ),
    ["parameter", "back"],
  );
  const busy: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton], holds: { right: "cup" } },
  );
  TestValidator.equals(
    "a hand entering with another prop may grip once the act lets it go",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(busy, {
        phases: phasesOf(busy),
        target: handle,
        side: "right",
        time: "contact",
        release: "release",
      }),
    ),
    null,
  );

  // 6. Determinism.
  TestValidator.equals(
    "the same grip twice gives the same data",
    data(
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: handle,
        side: "right",
        time: "contact",
      }),
    ),
    data(taken),
  );
}

/* The reach's phases on a context. */
function phasesOf(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases {
  return AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  });
}

/* A part's plain data: its events, claims, windows, attachments and defaults. */
function data(part: IAutoMovieMotionHumanPreparedPart): string {
  return JSON.stringify([
    part.events,
    part.claims,
    part.contacts,
    part.holds,
    part.wears,
    part.mounts,
    part.defaults,
    part.tracks,
  ]);
}

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}
