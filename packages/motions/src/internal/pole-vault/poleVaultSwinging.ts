import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionPlantedSpring,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { IWalkPoleFrameGoal } from "../locomotion/IWalkPoleFrameGoal";
import type { IWalkPoleFrameHand } from "./IWalkPoleFrameHand";
import { walkPoleFrameWrite } from "./walkPoleFrameWrite";
import { prepareHumanPostureRawTranslated } from "../body-kinematics/prepareHumanPostureRawTranslated";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { poleVaultBend } from "./poleVaultBend";
import type { IPoleVaultBend } from "./IPoleVaultBend";
import { poleVaultSwing } from "./poleVaultSwing";
import { POLE_VAULT_BUCKLING_NEWTONS_PER_KILOGRAM } from "./POLE_VAULT_BUCKLING_NEWTONS_PER_KILOGRAM";
import type { IPoleVaultSwingingProps } from "./IPoleVaultSwingingProps";
import type { IPoleVaultSwinging } from "./IPoleVaultSwinging";
import { preparePoleVaultLinks } from "./preparePoleVaultLinks";
import { prepareTurned as gymnasticsFlightPrepareTurned } from "../airborne-motion/gymnastics-flight/prepareTurned";

/**
 * A vault's swing on its bending pole (`poleVault.plan`).
 *
 *   The swing is Linthorne's flexible pole (`poleVaultSwing`), the vaulter a
 *   point mass at the top hand's grip, swung from the take-off's velocity on
 *   a pole as stiff as its rating, the vaulter's own weight when none is
 *   given (NFHS Rule 7-5-3); the pole's elastica on its hinged chain
 *   (`poleVaultBend`), bowed away from the vaulter; and the body turned with
 *   the chord about the planted tip, its grip on the shown chain's chord, the
 *   hands on the pole where the chain puts the held link.
 *
 * @param prepared The vault's prepared values.
 * @returns The swing, the pole's bend and bow, and the swinging posture.
 */
export function poleVaultSwinging(
  prepared: IPoleVaultSwingingProps,
): IPoleVaultSwinging {
  const {
    body,
    p,
    held,
    pole,
    prop,
    side,
    from,
    tipAt,
    gripAt,
    ahead,
    speed,
    takeoff,
    readGrip,
  }: IPoleVaultSwingingProps = prepared;
  const reach0: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    gripAt,
    tipAt,
  );
  const radius0: AutoMovieEngineMotionPlantedSpring.IPlane = {
    forward: AutoMovieEngineVector3.dot(reach0, ahead),
    up: reach0.y,
  };
  const swing: AutoMovieEngineMotionPlantedSpring.ISwing = poleVaultSwing({
    radius: radius0,
    velocity: {
      forward: AutoMovieEngineVector3.dot(takeoff.velocity, ahead),
      up: takeoff.velocity.y,
    },
    mass: body.profile.mass,
    buckling: (p.rating ?? body.profile.mass) * POLE_VAULT_BUCKLING_NEWTONS_PER_KILOGRAM,
    gravity: AutoMovieEngineGravity.STANDARD,
    upright: 0,
    run: speed,
  });
  const bend: IPoleVaultBend = poleVaultBend(swing, held.affordances);
  const degrees: number = 180 / Math.PI;
  const chord0: number = Math.atan2(radius0.forward, radius0.up);
  // A direction in the vault's plane at an angle from upright toward the run.
  function towards(angle: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(ahead, Math.sin(angle)),
      {
        x: 0,
        y: Math.cos(angle),
        z: 0,
      },
    );
  }
  // The pole bends away from the vaulter, toward the run's side of its
  // chord: its hinges turn the way that bows its `+Z` there, or the other
  // way when the hands hold it turned.
  const plantBones: IAutoMovieResolvedBones = readGrip(
    prepareResolveHumanPosture(body)(from).pose,
  );
  const plantRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.multiply(
      plantBones[
        AutoMovieEngineBoneIndex[side === "left" ? "leftHand" : "rightHand"]
      ]!.worldRotation,
      held.frame.rotation,
    );
  const bow: number =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(plantRotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      towards(chord0 + Math.PI / 2),
    ) >= 0
      ? 1
      : -1;
  const moving: ReturnType<typeof preparePoleVaultLinks> =
    preparePoleVaultLinks(prop, [
      pole.end,
      ...pole.hands.map(
        (hand: IWalkPoleFrameHand): IAutoMovieVector3 => hand.grip,
      ),
    ]);
  function materialAt(t: number): IAutoMovieRigidTransform[] {
    const state: Record<string, number> = {};
    for (let index: number = 0; index < bend.hinges.length; index++)
      state[bend.hinges[index]!] = bow * bend.turn(index, t);
    return moving(state);
  }
  // A hand's offset keeping the wrapped material in it, at a second of the
  // swing.
  function prepareSwingGripOffset(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieRigidTransform {
    const index: number = pole.hands.findIndex(
      (hand: IWalkPoleFrameHand): boolean => hand.side === side,
    );
    const hand: IWalkPoleFrameHand = pole.hands[index]!;
    // The carrier that puts the hand's grip on the material, and the one that
    // puts the held frame where the carried one lands.
    const carry: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
      AutoMovieEngineRigidTransform.prepareParent({
        position: hand.grip,
        rotation: AutoMovieEngineQuaternion.identity(),
      });
    const hold: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
      AutoMovieEngineRigidTransform.prepareParent(hand.held);
    return (t: number): IAutoMovieRigidTransform => {
      const material: IAutoMovieRigidTransform = materialAt(t)[index + 1]!;
      // The moment's carried frame is the child the held frame is placed by.
      const moved: IAutoMovieRigidTransform = carry(material);
      return hold(
        AutoMovieEngineRigidTransform.prepareParent(moved)(hand.held),
      );
    };
  }
  const turnFrom: ReturnType<typeof gymnasticsFlightPrepareTurned> =
    gymnasticsFlightPrepareTurned(from, tipAt);
  // The body turned with the chord about the planted tip, its grip on the
  // shown chain's chord, and the hands on the pole where the chain puts the
  // held link: the arms take that link's turn from the chord.
  const plantHeading: IAutoMovieVector3 = towards(chord0);
  // Each hand's pole-frame inverse, the hold's turn undone from the pole's.
  const heldInverse: readonly IAutoMovieQuaternion[] = pole.hands.map(
    (hand: IWalkPoleFrameHand): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.inverse(hand.held.rotation),
  );
  // Each hand's unloaded bend hint.
  const hung: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareHang>
  > = {
    left: AutoMovieMotionHumanBend.prepareHang(body, "left"),
    right: AutoMovieMotionHumanBend.prepareHang(body, "right"),
  };
  function swinging(t: number): IAutoMovieMotionHumanPosture {
    const sample: AutoMovieEngineMotionPlantedSpring.ISample = swing.at(t);
    const chord: number = Math.atan2(
      sample.position.forward,
      sample.position.up,
    );
    const material: IAutoMovieRigidTransform[] = materialAt(t);
    const tip: IAutoMovieVector3 = material[0]!.position;
    const local: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      material[1]!.position,
      tip,
    );
    const heading: IAutoMovieVector3 = towards(chord);
    const orientation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineMath.rotationBetween(plantHeading, heading),
        plantRotation,
      );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineQuaternion.rotateVector(orientation, local),
        heading,
      ),
      orientation,
    );
    const frame: IAutoMovieRigidTransform = {
      rotation,
      position: AutoMovieEngineVector3.subtract(
        tipAt,
        AutoMovieEngineQuaternion.rotateVector(rotation, tip),
      ),
    };
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      heading,
      AutoMovieEngineVector3.length(local) - swing.length,
    );
    const turned: IAutoMovieMotionHumanPosture = turnFrom(
      0,
      (chord - chord0) * degrees,
    );
    const base: IAutoMovieMotionHumanPosture = prepareHumanPostureRawTranslated(
      turned,
    )(AutoMovieEngineVector3.add(turned.root, shift));
    const place: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
      AutoMovieEngineRigidTransform.prepareCompose(frame);
    return walkPoleFrameWrite(
      base,
      pole.hands.map(
        (hand: IWalkPoleFrameHand, index: number): IWalkPoleFrameGoal => {
          const placed: IAutoMovieRigidTransform = place(material[index + 1]!);
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.multiply(
              placed.rotation,
              heldInverse[index]!,
            );
          return {
            side: hand.side,
            grip: placed.position,
            rotation,
            wrist: AutoMovieEngineVector3.subtract(
              placed.position,
              AutoMovieEngineQuaternion.rotateVector(rotation, hand.socket),
            ),
          };
        },
      ),
      (hand: AutoMovieHumanSide): IAutoMovieVector3 => hung[hand](base),
    );
  }
  return { swing, bend, bow, swinging, prepareSwingGripOffset };
}
