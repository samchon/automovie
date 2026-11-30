import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionSlot,
} from "@automovie/interface";
import {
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
 * Scenarios, on an m-average performer before a carton with side handles, over
 * the phases approach 0.6 s, hold 0.5 s, release 0.4 s:
 *
 * 1. A grip of the carton's right handle at `contact`, released at `release`,
 *    gives the right arm's and the right hand's primitives, the preshape
 *    modifier on the right hand over the approach, the `grip` and `release`
 *    events at their instants' shares, a `grip` claim of the handle from
 *    `contact` to `release` held by the right hand, a grip contact window on
 *    the carton over the same shares that does not carry it (`carries: false`,
 *    nothing attaches it to the hand), no hold, and the defaults
 *    `grip.preshapePeak`, `grip.closure` and `grip.open`, and the one skill
 *    reading `grip.aperture`, the preshape's margin within the elite's 25 mm
 *    and the novice's 35 mm widened by their scatter. Composed through
 *    `AutoMovieMotionHumanAuthoring.act` with either hand on its own handle and
 *    sampled at `contact`, the arm's planner admits the grasp the grip chose,
 *    raising no refusal.
 * 2. The same grip with no release takes the carton: one hold of the carton from
 *    the `contact` share, the claim carrying the carton (`custody: "entity"`)
 *    past the action, the window to the action's end carrying it.
 * 3. With the left hand already holding the carton, the right hand's grip supports
 *    it without carrying it: no hold and a window with `carries: false`, until
 *    `take: true` asks for the pass, whose window carries it.
 * 4. A grip of the performer's own left forearm takes nothing, reads no aperture
 *    margin, and its window bears on the performer's own region.
 * 5. Gripped and set down in one act: a placement worn on the head gives the wear
 *    record from the `release` share, a window that carries the carton to the
 *    release, and reports `place.setback`. Gripped, lifted 5 cm by a stage
 *    whose effector is the carton and let go, the window carries it too.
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
 * @evidence contracts/development/testing.md#independent-expectations Event shares and claim windows are the phases' instants over the duration, copied exactly by the owner, so they compare with ===; the preshape peaks at the `grip.preshapePeak` default's share of the approach.
 */
export async function test_motions_authoring_grip_on(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton] },
  );
  const phases: IAutoMovieMotionHumanPhases = phasesOf(context);
  const duration: number = phases.duration;
  const contact: number = phases.at("contact");
  const release: number = phases.at("release");
  const handle = { type: "site", entity: "carton", site: "right" } as const;

  // 1. A grip released within the action.
  const released: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      at: "contact",
      release: "release",
    });
  const channels: string[] = released.primitives.flatMap(
    (p): readonly string[] => p.channels,
  );
  TestValidator.predicate(
    "the arm and the hand are written",
    channels.includes("rightArm") && channels.includes("rightHand"),
  );
  const peak: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "grip.preshapePeak",
  }).value;
  const preshape = released.modifiers.find(
    (m) => m.name === "grip.preshape.right",
  );
  TestValidator.predicate(
    "the preshape opens the right hand over the approach, peaking at its default share",
    preshape !== undefined &&
      JSON.stringify(preshape.channels) === JSON.stringify(["rightHand"]) &&
      preshape.influence.from === 0 &&
      preshape.influence.to === contact &&
      preshape.influence.rise === peak * contact &&
      preshape.influence.peak === 1,
  );
  TestValidator.equals(
    "grip and release events at their instants' shares",
    released.events
      .filter(
        (e: IAutoMovieMotionEvent): boolean =>
          e.name === "grip" || e.name === "release",
      )
      .map((e: IAutoMovieMotionEvent): [string, number] => [e.name, e.share]),
    [
      ["grip", contact / duration],
      ["release", release / duration],
    ],
  );
  TestValidator.equals(
    "the handle is claimed by the right hand from contact to release",
    released.claims.map((c: IAutoMovieMotionSlot.IClaim) => [
      c.entity,
      c.site,
      c.role,
      c.holder.effector,
      c.from,
      c.to,
      c.custody ?? "holder",
    ]),
    [["carton", "right", "grip", "rightHand", contact, release, "holder"]],
  );
  TestValidator.equals(
    "a grip window on the carton over the same shares",
    (released.contacts ?? []).map((w) => [
      w.part,
      w.kind,
      w.from,
      w.to,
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
  TestValidator.equals(
    "a released grip holds nothing",
    released.attachments,
    [],
  );
  TestValidator.predicate(
    "the preshape and closure defaults are reported",
    ["grip.preshapePeak", "grip.closure", "grip.open"].every(
      (key: string): boolean =>
        released.defaults.some(
          (use: IAutoMovieMotionHumanDefault.IUse): boolean => use.key === key,
        ),
    ),
  );
  const margins = (part: IAutoMovieMotionHumanAuthoring.IPart) =>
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
      refusal(() =>
        AutoMovieMotionHumanAuthoring.act(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [
            AutoMovieMotionHumanGrip.on(context, {
              phases,
              target: { type: "site", entity: "carton", site: side },
              side,
              at: "contact",
              release: "release",
            }),
          ],
        }).posture(contact),
      ),
      null,
    );

  // 2. A take.
  const taken: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      at: "contact",
    });
  TestValidator.equals(
    "a take holds the carton from the contact share",
    taken.attachments.map((a) =>
      a.type === "hold" ? [a.type, a.side, a.prop, a.from] : [a.type],
    ),
    [["hold", "right", "carton", contact / duration]],
  );
  TestValidator.equals(
    "a take's claim carries the carton past the action",
    taken.claims.map((c: IAutoMovieMotionSlot.IClaim) => [
      c.from,
      c.to,
      c.custody,
    ]),
    [[contact, Infinity, "entity"]],
  );
  TestValidator.equals(
    "a take's window runs to the action's end and carries the carton",
    (taken.contacts ?? []).map((w) => [w.from, w.to, w.support]),
    [[contact / duration, 1, { kind: "prop", subject: "carton" }]],
  );

  // 3. A supporting second hand, and a pass.
  const holding: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton], holds: { left: "carton" } },
  );
  const support: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(holding, {
      phases: phasesOf(holding),
      target: handle,
      side: "right",
      at: "contact",
    });
  const pass: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(holding, {
      phases: phasesOf(holding),
      target: handle,
      side: "right",
      at: "contact",
      take: true,
    });
  TestValidator.predicate(
    "a second hand supports without carrying unless it takes the prop",
    support.attachments.length === 0 &&
      pass.attachments.length === 1 &&
      (support.contacts ?? []).every(
        (w) => w.support.kind === "prop" && w.support.carries === false,
      ) &&
      (pass.contacts ?? []).every(
        (w) => w.support.kind === "prop" && w.support.carries === undefined,
      ),
  );

  // 4. One's own forearm.
  const own: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      phases,
      target: { type: "site", site: "forearmLeft" },
      side: "right",
      at: "contact",
      release: "release",
    },
  );
  TestValidator.equals(
    "a grip of one's own forearm bears on the performer's own region, takes nothing and reads no aperture margin",
    [own.attachments, margins(own), (own.contacts ?? []).map((w) => w.support)],
    [
      [],
      [],
      [
        {
          kind: "person",
          subject: context.subject,
          type: "region",
          region: "forearmLeft",
        },
      ],
    ],
  );

  // 4b. Gripped and set down in one act.
  const worn: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      at: "contact",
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
    worn.attachments.map((a) =>
      a.type === "wear" ? [a.type, a.prop, a.bone, a.from] : [a.type],
    ),
    [["wear", "carton", "head", release / duration]],
  );
  TestValidator.equals(
    "a placement's window carries the carton to the release",
    (worn.contacts ?? []).map((w) => w.support),
    [{ kind: "prop", subject: "carton" }],
  );
  // 4c. Gripped, lifted and let go in one act.
  const lifted: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanGrip.on(context, {
      phases,
      target: handle,
      side: "right",
      at: "contact",
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: "carton", site: "right" },
            target: {
              type: "offset",
              of: handle,
              transform: {
                position: { x: 0, y: 0.05, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            track: "frozen",
          },
          at: "release",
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
        at: "contact",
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
        at: "contact",
        release: "release",
        take: true,
      }),
    ),
    ["parameter", "take"],
  );
  TestValidator.equals(
    "a take of a body site refuses on take",
    refusal(() =>
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: { type: "site", site: "forearmLeft" },
        side: "right",
        at: "contact",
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
        at: "contact",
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
        at: "contact",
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
        at: "contact",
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
function data(part: IAutoMovieMotionHumanAuthoring.IPart): string {
  return JSON.stringify([
    part.events,
    part.claims,
    part.contacts,
    part.attachments,
    part.defaults,
    part.primitives.map((p) => [p.channels, p.from, p.to]),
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
