import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../features/internal/captureRefusal";
import { humanFixtureBody } from "../features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../features/internal/motionActionContext";
import { motionHumanBody } from "../features/internal/motionHumanBody";
import { nclose } from "../features/internal/nclose";
import { pickUpBottle } from "../features/internal/pickUpBottle";
import { qclose } from "../features/internal/qclose";
import { vclose } from "../features/internal/vclose";

const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
const SUBJECT = "a";
const RADIUS = 0.035;
const LIFT = 0.1;
const SWEEP = 480;
const ERROR = 0.001;
const CONTACT = 0.002;
const SEAM_STEP = 0.00001;
const CLOCK_ERROR = 1e-9;
const LOAD_SECONDS = 0.15;
// McIntosh et al. (2018), Table 1, at its shortest measured amplitude.
const LIFT_SECONDS = -0.30607 + 0.29727 * Math.log10(170);
const CASES = [
  { population: "f-small", seeds: ["grasp-qa-a"] },
  { population: "m-average", seeds: ["grasp-qa-a", "grasp-qa-b"] },
  { population: "m-tall", seeds: ["grasp-qa-b"] },
] as const;
const PARAMS = {
  prop: "bottle",
  handle: "handle",
  hand: "right",
  lift: LIFT,
} satisfies IAutoMovieMotionHumanPickUp.IParams;
const ABANDON = {
  window: { start: 0, end: "gripClosed" },
  kind: "inertialize",
  entry: 0,
  blend: 0.3,
} as const;
const RETAIN = {
  window: { start: "lifted", end: 1 },
  kind: "inertialize",
  entry: 0,
  blend: 0.3,
  keep: ["grip"],
} as const;
const CUTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: [ABANDON, RETAIN],
  walk: [RETAIN],
};

/**
 * Observe displayed grip and custody on placed pick-ups outside unit discovery.
 *
 * Scenarios:
 *
 * 1. Three body sizes open over a 70 mm bottle, clear its capsule through
 *    approach, and close with all five digits in contact. Two seeds shift
 *    the average body's reach timing.
 * 2. The plan holds from its decisive closure, loads for 150 ms, and
 *    declares exactly when stand and walk inherit its grip.
 * 3. The bottle rises vertically by 100 mm, carries inward without a wrist
 *    jump at `lifted`, and keeps its frame in the hand. Shuffled reads of
 *    the prepared action replay the posed bones.
 * 4. A negative lift refuses on the public pickup command's lift parameter.
 */
export async function observePickUpGrip(): Promise<void> {
  const digitBones: readonly (readonly AutoMovieHumanoidBone[])[] = DIGITS.map(
    (digit) => AutoMovieEngineKinematics.humanoidDigitBones(`right${digit}`),
  );
  const handBones: readonly AutoMovieHumanoidBone[] = [
    "rightHand",
    ...digitBones.flat(),
  ];
  for (const { population, seeds } of CASES) {
    const body: IAutoMovieMotionHumanBody =
      population === "m-tall"
        ? motionHumanBody(population)
        : await humanFixtureBody(population);
    const actor: AutoMovieMotionHumanChain =
      AutoMovieMotionHumanChain.subject(SUBJECT);
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: SUBJECT,
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
    const rehearsal: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "qa-static-body",
        performers: [performer],
        composition: actor.play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.4 },
        }).node,
      });
    const shoulder: IAutoMovieVector3 = rehearsal.bones(SUBJECT)(0)[
      AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
    const { bottle, collider } = pickUpBottle(
      body,
      shoulder,
      RADIUS,
      PARAMS.prop,
      PARAMS.handle,
    );
    const readBottleAxis: ReturnType<typeof prepareCapsuleAxis> =
      prepareCapsuleAxis(collider);
    const readDigits: ReturnType<typeof prepareDigits> = prepareDigits(
      body,
      digitBones,
    );
    const pickup = actor.play({
      name: "pickUp",
      anchor: "take",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: PARAMS,
    }).node;
    if (population === "m-average") {
      const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanHandling.pickUp(
            motionActionContext(
              body,
              { ...PARAMS, lift: -LIFT },
              {
                posture: rehearsal.posture(SUBJECT)(0),
                pose: rehearsal.pose(SUBJECT)(0),
                props: [bottle],
              },
            ),
          ),
      );
      TestValidator.equals(
        "negative lift refuses on the lift parameter",
        [refused?.kind, refused?.axis],
        ["parameter", "lift"],
      );
    }

    const closures: number[] = [];
    for (const seed of seeds) {
      const input = {
        seed,
        performers: [performer],
        props: [bottle],
        composition: pickup,
      };
      const take: AutoMovieMotionHumanPerformance =
        new AutoMovieMotionHumanPerformance(input);
      const name: string = `${population} ${seed}`;
      const performerRead: ReturnType<typeof take.preparePerformer> =
        take.preparePerformer(SUBJECT);
      const bones: (t: number) => IAutoMovieResolvedBones =
        performerRead.prepareBones(handBones);
      const prop: ReturnType<typeof take.prop> = take.prop(PARAMS.prop);
      const handle: ReturnType<typeof take.site> = take.site(
        PARAMS.prop,
        PARAMS.handle,
      );
      const start: number = take.time({ of: "take", event: "start" });
      const close: number = take.time({ of: "take", event: "gripClosed" });
      const lift: number = take.time({ of: "take", event: "liftOff" });
      const raised: number = take.time({ of: "take", event: "lifted" });
      const upright: number = take.time({ of: "take", event: "upright" });
      closures.push(close);
      TestValidator.predicate(
        `${name} reach, load, lift and carry occur in order`,
        start < close && close < lift && lift < raised && raised < upright,
      );
      TestValidator.predicate(
        `${name} grip names the closure`,
        nclose(take.time({ of: "take", event: "grip" }), close, CLOCK_ERROR),
      );
      TestValidator.predicate(
        `${name} the load and lift take their planned times`,
        nclose(lift - close, LOAD_SECONDS, CLOCK_ERROR) &&
          nclose(raised - lift, LIFT_SECONDS, CLOCK_ERROR),
      );
      const { motion, offset: planStart }: IAutoMovieMotionHumanSegment =
        take.segments(SUBJECT)[0]!;
      TestValidator.equals(
        `${name} the pickup's decisive event and named instants`,
        [motion.decisive, ...motion.events.map((event) => event.name)],
        ["gripClosed", "gripClosed", "grip", "liftOff", "lifted", "upright"],
      );
      TestValidator.predicate(
        `${name} the hold and grip contact begin at decisive closure`,
        motion.holds.length === 1 &&
          motion.holds.every(
            (hold) =>
              hold.side === PARAMS.hand &&
              hold.prop === PARAMS.prop &&
              nclose(planStart + hold.start * motion.end, close, CLOCK_ERROR),
          ) &&
          motion.contacts.some(
            (contact) =>
              contact.part === "rightHand" &&
              contact.kind === "grip" &&
              contact.support.kind === "prop" &&
              contact.support.subject === PARAMS.prop &&
              nclose(
                planStart + contact.start * motion.end,
                close,
                CLOCK_ERROR,
              ) &&
              nclose(planStart + contact.end * motion.end, upright, CLOCK_ERROR),
          ),
      );
      TestValidator.equals(
        `${name} the declared cut rows`,
        motion.interrupts,
        CUTS,
      );

      const samples: IApproachSample[] = Array.from(
        { length: SWEEP + 1 },
        (_, i: number): IApproachSample => {
          const share: number = i / SWEEP;
          const t: number = start + share * (close - start);
          const axis: ICapsuleAxis = readBottleAxis(prop(t));
          const digits: ICapsuleAxis[][] = readDigits(bones(t));
          return {
            share,
            width: AutoMovieEngineVector3.distance(
              digits[0]!.at(-1)!.far,
              digits[1]!.at(-1)!.far,
            ),
            gaps: digits.map((digit: readonly ICapsuleAxis[]): number =>
              Math.min(
                ...digit.map(
                  (part: ICapsuleAxis): number =>
                    AutoMovieEngineMath.segmentSegmentDistance(
                      part.near,
                      part.far,
                      axis.near,
                      axis.far,
                    ) - axis.radius - part.radius,
                ),
              ),
            ),
          };
        },
      );
      const peak: IApproachSample = samples.reduce(
        (a, b) => (a.width >= b.width ? a : b),
      );
      TestValidator.predicate(
        `${name} aperture peaks at 60 to 70 percent of the reach`,
        peak.share >= 0.6 && peak.share <= 0.7,
      );
      TestValidator.predicate(
        `${name} peak aperture is 81 mm`,
        nclose(peak.width, 0.025 + 0.8 * (2 * RADIUS), ERROR),
      );
      let narrowest: number = peak.width;
      for (const sample of samples.slice(samples.indexOf(peak))) {
        TestValidator.predicate(
          `${name} closes without reopening`,
          sample.width <= narrowest + 0.00005,
        );
        narrowest = Math.min(narrowest, sample.width);
      }
      TestValidator.predicate(
        `${name} all digits clear the bottle throughout approach`,
        samples.every((sample) => sample.gaps.every((gap) => gap >= -ERROR)),
      );
      TestValidator.predicate(
        `${name} all five digits contact at closure`,
        samples.at(-1)!.gaps.every((gap) => gap >= -ERROR && gap <= CONTACT),
      );

      const resting: IAutoMovieRigidTransform = prop(start);
      const lifted: IAutoMovieVector3 = handle(raised).position;
      const carried: IAutoMovieVector3 = handle(upright).position;
      const place: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
        motionActionContext(body, {}, {
          posture: take.posture(SUBJECT)(upright),
          pose: take.pose(SUBJECT)(upright),
        }),
        { target: { type: "place", name: "carry", side: "right" } },
      )(0).position;
      for (const t of [close, (close + lift) / 2, lift])
        TestValidator.predicate(
          `${name} the bottle stays at rest through loading at ${t} s`,
          vclose(prop(t).position, resting.position, ERROR),
        );
      for (const u of [0.25, 0.5, 0.75, 1]) {
        const raisedProp: IAutoMovieRigidTransform =
          prop(lift + u * (raised - lift));
        const height: number = LIFT * u ** 3 * (10 - 15 * u + 6 * u * u);
        TestValidator.predicate(
          `${name} bottle lifts straight up by the requested height at share ${u}`,
          vclose(
            raisedProp.position,
            { ...resting.position, y: resting.position.y + height },
            AutoMovieEngineFilmTolerance.SITE,
          ),
        );
        TestValidator.predicate(
          `${name} bottle keeps its starting attitude at lift share ${u}`,
          qclose(
            raisedProp.rotation,
            resting.rotation,
            1 -
              Math.cos(
                (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 360,
              ),
          ),
        );
      }
      const seam: IAutoMovieResolvedBone =
        bones(raised)[AutoMovieEngineBoneIndex.rightHand]!;
      for (const t of [raised - SEAM_STEP, raised + SEAM_STEP]) {
        const hand: IAutoMovieResolvedBone =
          bones(t)[AutoMovieEngineBoneIndex.rightHand]!;
        TestValidator.predicate(
          `${name} wrist continues through the lift endpoint at ${t} s`,
          vclose(hand.worldPosition, seam.worldPosition, ERROR) &&
            qclose(hand.worldRotation, seam.worldRotation),
        );
      }
      TestValidator.predicate(
        `${name} carry brings the lifted handle in to the carry place`,
        Math.hypot(place.x, place.z) < Math.hypot(lifted.x, lifted.z) &&
          Math.hypot(carried.x, carried.z) <=
            Math.hypot(place.x, place.z) + AutoMovieEngineFilmTolerance.SELF,
      );
      const held: IAutoMovieRigidTransform = offset(close);
      for (let k: number = 0; k <= 24; ++k) {
        const t: number = lift + ((upright - lift) * k) / 24;
        const frame: IAutoMovieRigidTransform = offset(t);
        TestValidator.predicate(
          `${name} bottle stays fixed in the carrying hand`,
          AutoMovieEngineVector3.distance(held.position, frame.position) <= ERROR &&
            qclose(held.rotation, frame.rotation),
        );
      }

      const replay: (t: number) => IAutoMovieResolvedBones =
        performerRead.prepareBones(handBones);
      const fromStart: readonly number[] = [
        start,
        start + 0.64 * (close - start),
        start + 0.86 * (close - start),
        start + 0.94 * (close - start),
        lift,
        raised,
        upright,
      ];
      const ordered: readonly IAutoMovieResolvedBones[] = fromStart.map(bones);
      for (const i of [6, 5, 3, 4, 1, 2, 0, 5]) {
        const t: number = fromStart[i]!;
        const first: IAutoMovieResolvedBones = ordered[i]!;
        const second: IAutoMovieResolvedBones = replay(t);
        TestValidator.predicate(
          `${name} repeats the posed bones at ${t} s`,
          first.length === second.length &&
            first.every((a, slot: number): boolean => {
              const b = second[slot];
              return a === undefined
                ? b === undefined
                : b !== undefined &&
                    vclose(a.worldPosition, b.worldPosition, 1e-9) &&
                    qclose(a.worldRotation, b.worldRotation, 1e-9);
            }),
        );
      }

      /** Express the bottle's live frame in the displayed hand frame. */
      function offset(t: number): IAutoMovieRigidTransform {
        const hand = bones(t)[AutoMovieEngineBoneIndex.rightHand]!;
        return AutoMovieEngineRigidTransform.prepareRelative({
          position: hand.worldPosition,
          rotation: hand.worldRotation,
        })(prop(t));
      }
    }
    if (closures.length === 2)
      TestValidator.predicate(
        `${population} the two seeds vary reach timing`,
        !nclose(closures[0]!, closures[1]!, CLOCK_ERROR),
      );
  }
}

interface IApproachSample {
  share: number;
  width: number;
  gaps: number[];
}

interface ICapsuleAxis {
  near: IAutoMovieVector3;
  far: IAutoMovieVector3;
  radius: number;
}

/** Bind the capsule's two core endpoints in its parent frame. */
function prepareCapsuleAxis(
  capsule: IAutoMoviePhysicalShapeCapsule,
): (parent: IAutoMovieRigidTransform) => ICapsuleAxis {
  const point = AutoMovieEngineRigidTransform.preparePoint(capsule.transform);
  const near: IAutoMovieVector3 = point({ x: 0, y: -capsule.halfLength, z: 0 });
  const far: IAutoMovieVector3 = point({ x: 0, y: capsule.halfLength, z: 0 });
  const radius: number = capsule.radius;
  return (parent: IAutoMovieRigidTransform): ICapsuleAxis => {
    const place = AutoMovieEngineRigidTransform.preparePoint(parent);
    return { near: place(near), far: place(far), radius };
  };
}

/** Bind the phalanx capsules on the body, then read them from posed bones. */
function prepareDigits(
  body: IAutoMovieMotionHumanBody,
  digitBones: readonly (readonly AutoMovieHumanoidBone[])[],
): (bones: IAutoMovieResolvedBones) => ICapsuleAxis[][] {
  const digits = digitBones.map((digit) =>
    digit.map(
      (name: AutoMovieHumanoidBone) => {
        const capsule = body.profile.segments
          .find((segment) => segment.bone === name)
          ?.shapes.find((shape) => shape.kind === "capsule");
        if (capsule === undefined)
          throw new Error(`The pickup fixture has no capsule on ${name}`);
        const slot: number = AutoMovieEngineBoneIndex[name];
        const axis = prepareCapsuleAxis(capsule);
        return (bones: IAutoMovieResolvedBones): ICapsuleAxis => {
          const bone = bones[slot]!;
          return axis({
            position: bone.worldPosition,
            rotation: bone.worldRotation,
          });
        };
      },
    ),
  );
  return (bones: IAutoMovieResolvedBones): ICapsuleAxis[][] =>
    digits.map((digit) => digit.map((read) => read(bones)));
}

if (require.main === module)
  void observePickUpGrip().catch((error: unknown): void => {
    console.error(error);
    process.exitCode = 1;
  });
