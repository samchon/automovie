import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPoleVault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { walkPoleFrame } from "../../compose/locomotion/walkPoleFrame";
import { walkPoleFramePlant } from "../../compose/locomotion/walkPoleFramePlant";
import { walkPoleFrameNeutral } from "../../compose/locomotion/walkPoleFrameNeutral";
import {
  preparePlaceWalkPoleFrame,
} from "../../compose/locomotion/preparePlaceWalkPoleFrame";
import { walkPoleFrameWrite } from "../../compose/locomotion/walkPoleFrameWrite";
import type { IWalkPoleFramePole } from "../../compose/locomotion/IWalkPoleFramePole";
import type { IWalkPoleFramePlant } from "../../compose/locomotion/IWalkPoleFramePlant";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { GymnasticsFlight } from "../internal/GymnasticsFlight";
import { planTakeoff } from "../internal/planTakeoff";
import { poleVaultFinish } from "./poleVaultFinish";
import { poleVaultGrip } from "./poleVaultGrip";
import { poleVaultLean } from "./poleVaultLean";
import { preparePoleVaultOnLine } from "./preparePoleVaultOnLine";
import { poleVaultSwinging } from "./poleVaultSwinging";
import { poleVaultTakeoffAngle } from "./poleVaultTakeoffAngle";
import { poleVaultTakeoffFrame } from "./poleVaultTakeoffFrame";
import { preparePoleVaultPlant } from "./preparePoleVaultPlant";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";

/*
 * A pole vault: out of a run, the hand that holds the pole plants its end on
 * the floor ahead at the take-off, the body swings over the planted end with
 * the pole, lets go as the pole stands upright, and flies on to come down lying
 * on the landing surface.
 *
 * The pole is a held prop (`motionHumanHeld`): taken up before, in one
 * hand or two (a vaulter's top hand and lower hand), and rigid in them. Its
 * planted end is the prop's `tip` affordance, or the one named.
 *
 * 1. Take-off: the jump's push-off (`GymnasticsTakeoff`) at the run's speed, kept,
 *    rising at the angle Linthorne and Weetman 2012 read from the run's speed
 *    (`poleVaultTakeoffAngle`). Over it the hands carry the pole on from the
 *    run's drop (`plants`, `walkPoleCarriage`) to the plant: the top arm
 *    straight, raised until its forearm meets the pole at the grip's own
 *    neutral angle (`walkPoleFrame.plant`), no higher than lets the pole lean
 *    `LEAN` from upright, and the pole's end slides along the planting line,
 *    from where the run left it to the planted point on the floor ahead along
 *    the run, at the pole's length from that grip, each hand placed by its hold
 *    (`walkPoleFrame`): the end comes down onto the plant from above and never
 *    passes through the floor, as a vaulter's tip falls onto the box as the top
 *    hand rises overhead (Coaches Insider, "Pole carry and drop").
 * 2. Swing, in the vault's plane, on a bending pole: Linthorne's flexible-pole
 *    model (`poleVaultSwing`; Linthorne 2000), the vaulter a point mass at the
 *    top hand's grip on a massless pole planted at its tip, integrated once at
 *    the paper's 0.01 s from the take-off's velocity, the plant's loss taken
 *    and the pole pushing along its chord until it recoils to its length, where
 *    the hand lets go. The pole's stiffness is its rating (`IParams.rating`),
 *    the vaulter's own weight when not given, the least a vaulter may use (NFHS
 *    Track and Field Rule 7-5-3: the vaulter's weight at or below the pole's
 *    rating). The pole shows the elastica of the swing's chord on its hinged
 *    chain (`poleVaultBend`, driven per hinge), so its tip stays planted; the
 *    body turns with the chord about the planted tip, as the point mass's pole
 *    does, its grip on the chain's own chord, and the hands hold the pole where
 *    the chain puts the held link, the arms taking its turn from the chord: the
 *    vaulter's arms are deflected backward relative to the shoulders as the
 *    pole bends (Linthorne 2000, "Take-off and pole plant phases"), as the
 *    multi-segment vaulters of Hubbard 1980 and Ekevad and Lundberg 1997 hang
 *    from the pole by the hands. A run too slow to swing the pole upright is
 *    refused.
 * 3. Flight: the centre on the parabola of its velocity at the release, the grip's
 *    velocity and the chord's turn, the body keeping the chord's rate, until
 *    its lowest shape meets the landing surface; then it lies there
 *    (`GymnasticsMat`), on its back or its front as its turn brought it.
 *
 * First pass: the vaulter is passive on the pole, as Linthorne's is, so there
 * is no inversion, no pull and turn and no push off the pole (a multi-axis
 * flight is not planned); the pole's own mass is left out; a hand that does not
 * hold the pole keeps the jump's arm swing; the released pole flies from the
 * velocity of its origin in the swing (`launches`) rather than pivoting on in
 * the box.
 *
 * Events: `takeoff` (the plant), `release`, `touchdown`, `settled`, `relax`.
 */
export namespace AutoMovieMotionHumanPoleVault {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "poleVault";

  /*
   * Cancel table: once lying, into rising.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [{ target: "rise", window: "fromRelax", blend: "smooth" }],
    });

  /*
   * What may be cut into a vault: a run, at any instant.
   */
  export const accepts: IAutoMovieMotionHumanActionLaw["accepts"] = {
    run: [
      {
        window: { start: 0, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.15,
      },
    ],
  };

  /*
   * The least lean of the pole from upright at the plant, degrees
   * (provisional).
   */
  export const LEAN: number = poleVaultLean;

  /*
   * The least run-up speed a vault is planned from, m/s (provisional).
   */
  export const RUN: number = 1;

  /*
   * Plan a pole vault.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When no hand holds the pole, the run is slower than
   * `RUN`, the pole cannot reach the floor, the run cannot bring the pole
   * upright, or the body is not above the landing surface at the release.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPoleVault.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const p: IAutoMovieMotionHumanPoleVault.IParams = context.params;
    const model: IAutoMovieResolveCenterOfMass.IModel =
      GymnasticsFlight.model(body);

    // The pole in the hands that hold it, the top hand (the farther from
    // the planted end) carrying it.
    const found: IWalkPoleFramePole | undefined = walkPoleFrame(
      context,
      p.pole,
      p.end ?? "tip",
    );
    const side: AutoMovieHumanSide =
      found === undefined
        ? context.entry.holds.right === p.pole
          ? "right"
          : "left"
        : found.hands[0]!.side;
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      p.pole,
    );
    const end: IAutoMovieVector3 = prepareHumanHeldPoint(held)(
      p.end ?? "tip",
    ).point;
    // Held, with its end: the reads above refuse otherwise.
    const pole: IWalkPoleFramePole = found!;
    const length: number = AutoMovieEngineVector3.length(end);
    if (
      !held.affordances.some(
        (a: IAutoMovieAffordance): boolean => a.kind === "hinge",
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "pole",
        value: p.pole,
        reason:
          "a vaulting pole bends on its hinges as the vaulter swings on it, and this pole has none",
        fix: "vault with a pole that bends, such as createVaultingPole's",
      });
    const readGrip: IHumanPoseBones = preparePoseBones(
      body,
      HumanHand.frameBones(body, side, "grip"),
    );
    const entered: IAutoMovieResolvedBones = readGrip(context.entry.pose);
    const hand0: IAutoMovieResolvedBone =
      entered[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!;

    // The run: its speed kept, rising at its take-off angle.
    const run: IAutoMovieVector3 = {
      x: context.entry.velocity.linear.x,
      y: 0,
      z: context.entry.velocity.linear.z,
    };
    const speed: number = AutoMovieEngineVector3.length(run);
    if (speed < RUN)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "run",
        value: speed,
        feasible: { kind: "range", minimum: RUN, maximum: null, unit: "m/s" },
        reason: `a pole vault is entered at a run, and the body moves at ${speed.toFixed(2)} m/s`,
        fix: "run into the vault",
      });
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      run,
      1 / speed,
    );
    const rise: number = (poleVaultTakeoffAngle(speed) * Math.PI) / 180;
    const climbCosine: number = Math.cos(rise);
    const takeoffVelocity: IAutoMovieVector3 = {
      x: ahead.x * speed * climbCosine,
      y: speed * Math.sin(rise),
      z: ahead.z * speed * climbCosine,
    };
    const takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff =
      planTakeoff(context, (): IAutoMovieVector3 => ({ ...takeoffVelocity }));
    const off: number = takeoff.end;

    // The plant's shoulders, on the take-off's trunk (`poleVaultTakeoffFrame`).
    const { shoulders, root: rootT }: poleVaultTakeoffFrame.IFrame =
      poleVaultTakeoffFrame(body, takeoff, pole);
    const shoulder: IAutoMovieVector3 = shoulders[side]!;
    const reach: number = body.measure.upperArm + body.measure.forearm;
    // The top arm straight at the plant, raised so its forearm meets the
    // pole at the grip's own neutral angle: a power grip holds the pole
    // across the palm at that angle with the wrist and the forearm twist
    // neutral, where an arm straight overhead asked the wrist past its
    // range (`walkPoleFrame.plant`).
    const stance: IWalkPoleFramePlant | undefined = walkPoleFramePlant(
      shoulder.y,
      reach,
      length,
      walkPoleFrameNeutral(pole),
      LEAN,
    );
    if (stance === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "pole",
        value: length,
        reason: `the pole reaches ${length.toFixed(2)} m from the hand, too short to stand on the floor from a hand the arm can hold`,
        fix: "vault with a longer pole",
      });
    const high: number = stance.high;
    // The top hand's grip at the plant, along the straight arm ahead, and
    // the end on the floor ahead of it along the run.
    const raised: number = (stance.arm * Math.PI) / 180;
    const plantGrip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(ahead, reach * Math.cos(raised)),
        {
          x: 0,
          y: reach * Math.sin(raised),
          z: 0,
        },
      ),
    );
    const planted: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { ...plantGrip, y: 0 },
      AutoMovieEngineVector3.scale(
        ahead,
        Math.sqrt(Math.max(0, length * length - high * high)),
      ),
    );

    // The push-off, both hands carrying the pole on from the run's drop to
    // the plant: the top hand's grip from the entry's to the plant's, laid
    // on the root, which runs on under it; the end sliding along the
    // planting line, from where the entry holds it to the planted point, at
    // the pole's length from that grip; each hand placed by its hold on the
    // pole's line (`walkPoleFrame`).
    const root0: IAutoMovieVector3 = context.entry.posture.root;
    const gripFrom: IAutoMovieVector3 = HumanHand.prepareFrame(
      body,
      side,
      "grip",
    )(entered).point;
    const tipFrom: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      gripFrom,
      AutoMovieEngineQuaternion.rotateVector(hand0.worldRotation, end),
    );
    const slide: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      planted,
      tipFrom,
    );
    const pathFrom: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      gripFrom,
      root0,
    );
    const pathTo: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      plantGrip,
      rootT,
    );
    // The plant's correction of the top wrist's height
    // (`preparePoleVaultPlant`), from the wrist the plant's line places.
    const place: ReturnType<typeof preparePlaceWalkPoleFrame> =
      preparePlaceWalkPoleFrame(pole);
    const wristPlant: IAutoMovieVector3 = place(
      plantGrip,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(planted, plantGrip),
      ),
      (hand: AutoMovieHumanSide): IAutoMovieVector3 => shoulders[hand]!,
    )[0]!.wrist;
    const {
      share,
    }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // Each hand's unloaded bend hint.
    const hung: Record<
      AutoMovieHumanSide,
      ReturnType<typeof AutoMovieMotionHumanBend.prepareHang>
    > = {
      left: AutoMovieMotionHumanBend.prepareHang(body, "left"),
      right: AutoMovieMotionHumanBend.prepareHang(body, "right"),
    };
    const onLine: ReturnType<typeof preparePoleVaultOnLine> =
      preparePoleVaultOnLine(tipFrom, slide, length);
    const gripPath: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(pathFrom, pathTo);
    // The push-off posture at a second, the top wrist raised by `raise` over
    // the plant's line.
    function preparePushing(
      raise: number,
    ): (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ) => IAutoMovieMotionHumanPosture {
      return (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const base: IAutoMovieMotionHumanPosture = takeoff.plan.posture(
          t,
          projection,
        );
        const u: number = share(t / off);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          base.root,
          rootT,
        );
        const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(base.root, gripPath(u)),
          { x: 0, y: raise * u, z: 0 },
        );
        const tip: IAutoMovieVector3 = onLine(grip) ?? planted;
        return walkPoleFrameWrite(
          base,
          place(
            grip,
            AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(tip, grip),
            ),
            (hand: AutoMovieHumanSide): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(shoulders[hand]!, shift),
          ),
          (hand: AutoMovieHumanSide): IAutoMovieVector3 => hung[hand](base),
        );
      };
    }

    // The plant as solved: the arm may not turn the hand quite as asked, so
    // the pole's end lands where the solved hand puts it. The wrist goal is
    // raised or lowered by that end's height and solved again until the end
    // is on the floor, the hand's turn being nearly the same a few
    // centimetres away.
    const plantFit: ReturnType<typeof preparePoleVaultPlant> =
      preparePoleVaultPlant({
        body,
        model,
        side,
        end,
        height: wristPlant.y,
        passes: PLANT,
        posture: (
          height: number,
          projection: IAutoMovieMotionHumanPosture.Projection | undefined,
        ): IAutoMovieMotionHumanPosture =>
          preparePushing(height - wristPlant.y)(off, projection),
      });
    // The push-off as the last trial of the fit leaves it.
    const pushing: ReturnType<typeof preparePushing> = preparePushing(
      plantFit.height - wristPlant.y,
    );
    const from: IAutoMovieMotionHumanPosture = plantFit.posture;
    const tipAt: IAutoMovieVector3 = plantFit.tip;
    const gripAt: IAutoMovieVector3 = plantFit.grip;

    // Linthorne's flexible pole (`poleVaultSwinging`), then the release, the
    // flight and the landing (`poleVaultFinish`).
    const {
      swing,
      bend,
      bow,
      swinging,
      prepareSwingGripOffset,
    }: poleVaultSwinging.ISwinging = poleVaultSwinging({
      body,
      p,
      held,
      pole,
      prop: context.prop(p.pole).prop,
      side,
      from,
      tipAt,
      gripAt,
      ahead,
      speed,
      takeoff,
      readGrip,
    });
    return poleVaultFinish({
      context,
      body,
      p,
      model,
      held,
      pole,
      side,
      tipAt,
      ahead,
      off,
      takeoff,
      readGrip,
      swing,
      bend,
      bow,
      swinging,
      prepareSwingGripOffset,
      pushing,
    });
  }

  /*
   * What a vault plants as it is entered: the pole, by its planted end, at no
   * less than `LEAN` from upright, so the run cut into the vault lowers it over
   * its last strides (`walkPoleCarriage`).
   * Parameter params: The vault's parameters.
   * Returns: The plant.
   */
  export function plants(
    params: IAutoMovieMotionHumanPoleVault.IParams,
  ): IAutoMovieMotionHumanActionLaw.IPlant {
    return { prop: params.pole, end: params.end ?? "tip", lean: LEAN };
  }

  /*
   * The farthest from the planted end the top hand can grip the pole and still
   * swing it upright from a run (`poleVaultGrip`).
   */
  export const grip: typeof poleVaultGrip = poleVaultGrip;

  /*
   * The most times the plant's wrist goal is corrected by the solved end's
   * height.
   */
  const PLANT: number = 4;
}
