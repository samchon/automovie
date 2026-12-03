import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanEvaluator, AutoMovieMotionHumanPhases } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../../../../packages/motions/src/posture/internal/humanPostureHeading";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { prepareStandPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * `AutoMovieMotionHumanBase.ride` carries the entry posture on a moving site
 * and leans it against the site's horizontal acceleration.
 *
 * Scenarios:
 *
 * 1. A deck gliding at constant 2 m/s along +X carries the root with it: at 1.5 s
 *    it has moved 3 m, the heading unchanged, and no lean.
 * 2. A deck braking at 4.9 m/s² along -X (x = 2t - 2.45t²) leans the body forward
 *    toward -X by half of atan(4.9 / g) with share 0.5: the root turns about
 *    the deck's point, so its height drops by the pivot arm's 1 - cos of the
 *    lean, and the pitch-roll heading reports the lean.
 * 3. The plan records both feet planted on the deck's site for `stand`, and the
 *    seat for `seat`, over the whole act.
 */
export async function test_motions_authoring_base_ride(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(motionActionContext(body, {}), {
    phases: [{ name: "ride", length: 2, fixed: true }],
  });
  function ride(context: IAutoMovieMotionHumanActionContext, props: IAutoMovieMotionHumanBase.IRide<string>) {
    const base = AutoMovieMotionHumanBase.ride(context, props);
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return {
      contacts: motion.contacts, defaults: motion.defaults,
      posture: (time: number) => read(time, [], undefined, rest),
    };
  }
  const g: number = 9.80665;

  // 1. Gliding.
  const glide = ride(
    deck(body, rest, (t: number): number => 2 * t),
    {
      phases,
      site: { type: "site", entity: "deck", site: "tread" },
      posture: "stand",
      share: 1,
    },
  );
  const moved: IAutoMovieMotionHumanPosture = glide.posture(1.5);
  TestValidator.predicate(
    "glide carries the root without lean",
    vclose(
      moved.root,
      { x: rest.root.x + 3, y: rest.root.y, z: rest.root.z },
      1e-6,
    ) &&
      nclose(moved.pitch, rest.pitch, 1e-6) &&
      nclose(moved.roll, rest.roll, 1e-6),
  );

  // 2. Braking.
  const brake = ride(
    deck(body, rest, (t: number): number => 2 * t - 2.45 * t * t),
    {
      phases,
      site: { type: "site", entity: "deck", site: "tread" },
      posture: "seat",
      share: 0.5,
    },
  );
  const leaned: IAutoMovieMotionHumanPosture = brake.posture(0.2);
  const lean: number = 0.5 * Math.atan(4.9 / g);
  const pivot: IAutoMovieVector3 = { x: 2 * 0.2 - 2.45 * 0.04, y: 0, z: 0 };
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(leaned),
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "braking leans forward about the deck's point",
    nclose(
      Math.hypot(leaned.root.x - pivot.x, leaned.root.y, leaned.root.z),
      Math.hypot(rest.root.x, rest.root.y, rest.root.z),
      1e-9,
    ) &&
      nclose(Math.acos(up.y), lean, 1e-6) &&
      up.x < 0,
  );
  // 4. Seat response: a deck pitching about its point, fully counter-leaned,
  // leaves the body upright.
  const pitch = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const pitching = ride(
      moving(
        body,
        rest,
        (t: number): IAutoMovieRigidTransform => ({
          position: { x: 0, y: 0, z: 0 },
          rotation: pitch(20 * t),
        }),
      ),
      { phases, site: TREAD, posture: "astride", share: 0, attitude: 1 },
    );
  const upright: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(pitching.posture(1)),
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "full seat response keeps the body upright on a pitching deck",
    vclose(upright, { x: 0, y: 1, z: 0 }, 1e-9) &&
      pitching.contacts
        .map((c: IAutoMovieMotionHumanContactWindow): string => c.part)
        .join() === "seat,leftUpperLeg,rightUpperLeg",
  );

  // 5. Averaged over the stride: a deck bobbing 0.1 sin(2πt/0.5) with a 0.5 s
  // stride carries the root level.
  const bobbing: IAutoMovieMotionHumanActionContext<object> = withCycle(
    moving(
      body,
      rest,
      (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0.1 * Math.sin((2 * Math.PI * t) / 0.5), z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
    ),
    0.5,
  );
  const level = ride(
    bobbing,
    {
      phases,
      site: TREAD,
      posture: "seat",
      share: 0,
      average: true,
    },
  );
  TestValidator.predicate(
    "the averaged site rides level over the stride",
    [0.1, 0.37, 0.9].every((s: number): boolean =>
      nclose(level.posture(s).root.y, rest.root.y, 1e-12),
    ),
  );

  // 6. Two foot sites: the root rides their midpoint.
  const apart: IAutoMovieMotionHumanActionContext<object> = moving(
    body,
    rest,
    (t: number, site: string): IAutoMovieRigidTransform => ({
      position: { x: site === "left" ? 2 * t : 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }),
  );
  const roman = ride(
    apart,
    {
      phases,
      site: TREAD,
      posture: "stand",
      share: 0,
      feet: {
        left: { type: "site", entity: "deck", site: "left" },
        right: { type: "site", entity: "deck", site: "right" },
      },
    },
  );
  const leftSupport: IAutoMovieMotionHumanContactWindow.ISupport =
    roman.contacts[0]!.support;
  TestValidator.predicate(
    "two moving foot sites carry the root at their midpoint",
    nclose(roman.posture(1).root.x, rest.root.x + 1, 1e-9) &&
      leftSupport.kind === "prop" &&
      leftSupport.point === "left",
  );
  // 7. Foot sites need a standing body.
  const refusedFeet: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanBase.ride(apart, {
        phases,
        site: TREAD,
        posture: "seat",
        share: 0,
        feet: {
          left: { type: "site", entity: "deck", site: "left" },
          right: { type: "site", entity: "deck", site: "right" },
        },
      }),
  );
  TestValidator.equals(
    "foot sites under a seat are refused",
    [refusedFeet?.kind, refusedFeet?.axis],
    ["parameter", "feet"],
  );
  // 8. No share stated: the ride.leanShare default, its use reported.
  const defaultedContext: IAutoMovieMotionHumanActionContext<object> = deck(
    body,
    rest,
    (t: number): number => 2 * t - 2.45 * t * t,
  );
  const defaulted = ride(defaultedContext, {
      phases,
      site: TREAD,
      posture: "seat",
    });
  const defaultedUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(defaulted.posture(0.2)),
    { x: 0, y: 1, z: 0 },
  );
  const leanShare: number = AutoMovieMotionHumanDefaults.number(defaultedContext, {
    key: "ride.leanShare",
  }).value;
  TestValidator.predicate(
    "an absent share reads ride.leanShare and reports it",
    defaulted.defaults?.length === 1 &&
      defaulted.defaults[0]!.key === "ride.leanShare" &&
      defaulted.defaults[0]!.value === leanShare &&
      nclose(Math.acos(defaultedUp.y), leanShare * Math.atan(4.9 / g), 1e-6),
  );
  // 3. Contacts.
  TestValidator.predicate(
    "contact windows on the deck",
    glide.contacts.length === 2 &&
      glide.contacts.every(
        (c: IAutoMovieMotionHumanContactWindow): boolean =>
          c.kind === "plant" && c.start === 0 && c.end === 1,
      ) &&
      brake.contacts.length === 1 &&
      brake.contacts[0]!.part === "seat" &&
      brake.contacts[0]!.support.kind === "prop",
  );
}

/*
 * A context whose prop `deck` moves along +X by `x(t)`, its tread at its
 * origin on the floor, read in film seconds from the action's start 0.
 */
function deck(
  body: IAutoMovieMotionHumanBody,
  rest: IAutoMovieMotionHumanPosture,
  x: (t: number) => number,
): IAutoMovieMotionHumanActionContext<object> {
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );
  function frame(t: number): IAutoMovieRigidTransform {
    return {
      position: { x: x(t), y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "deck", frame: frame(0), points: {} },
    frame,
    prepareSite: () => frame,
  };
  return {
    ...base,
    offset: 0,
    performer: (): never => {
      throw new Error("no performer");
    },
    prop: (): IAutoMovieMotionHumanPropReader => reader,
  };
}

const TREAD: IAutoMovieMotionFrameTargetSite = {
  type: "site",
  entity: "deck",
  site: "tread",
};

/*
 * A context whose prop `deck` has its sites where `frame` puts them at film
 * seconds from the action's start 0.
 */
function moving(
  body: IAutoMovieMotionHumanBody,
  rest: IAutoMovieMotionHumanPosture,
  frame: (t: number, site: string) => IAutoMovieRigidTransform,
): IAutoMovieMotionHumanActionContext<object> {
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "deck", frame: frame(0, "tread"), points: {} },
    frame: (t: number): IAutoMovieRigidTransform => frame(t, "tread"),
    prepareSite: (site: string) => (t: number) => frame(t, site),
  };
  return {
    ...motionActionContext(body, {}, { subject: "a", posture: rest }),
    offset: 0,
    performer: (): never => {
      throw new Error("no performer");
    },
    prop: (): IAutoMovieMotionHumanPropReader => reader,
  };
}

/*
 * The context with an entity reader publishing a constant-period `stride`;
 * only `cycle` is read by the averaged base.
 */
function withCycle(
  context: IAutoMovieMotionHumanActionContext<object>,
  period: number,
): IAutoMovieMotionHumanActionContext<object> {
  const cycle: IAutoMovieMotionCycle = {
    name: "stride",
    phase: (s: number): number => (s / period) % 1,
    count: (s: number): number => Math.floor(s / period),
    period: (): number => period,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => [],
  };
  return {
    ...context,
    entity: (): IAutoMovieMotionEntityReader =>
      ({
        cycle: (): IAutoMovieMotionCycle => cycle,
      }) as unknown as IAutoMovieMotionEntityReader,
  };
}
