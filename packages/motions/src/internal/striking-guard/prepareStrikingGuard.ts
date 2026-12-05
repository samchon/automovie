import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingStance,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";
import { readStrikingRegionFrame } from "../striking-body/readStrikingRegionFrame";
import { prepareStrikingGloveGoal } from "./prepareStrikingGloveGoal";
import { readStrikingGuardFist } from "./readStrikingGuardFist";

/** Prepare both staged glove goals from the posed face, shoulders and stance. */
export function prepareStrikingGuard(
  body: IAutoMovieMotionHumanBody,
  stance: Pick<IAutoMovieMotionHumanStrikingStance.IStance, "lead">,
  drop: Partial<Record<AutoMovieHumanSide, number>>,
  style?: IAutoMovieMotionHumanGuard.Style,
): (
  bones: IAutoMovieResolvedBones,
  leadBlend?: number,
) => Pick<IAutoMovieMotionHumanPosture["limbs"], StrikingGuardResult> {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const faceFrame: IAutoMovieHumanoidSurfaces.IFrame = readStrikingRegionFrame(
    body,
    "face",
  );
  const faceBone: number = AutoMovieEngineBoneIndex[faceFrame.bone];
  const facing: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(
      faceFrame,
    );
  const boxing: boolean = style === "boxing";
  // The elbow's hint hangs this far below the shoulder.
  const hung: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    { x: 0, y: 1, z: 0 },
    -0.8 * m.upperArm,
  );
  const sides: IGuardSide[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IGuardSide => ({
      lead: side === stance.lead,
      jaw: prepareStrikingRegion(
        body,
        side === "left" ? "jawLeft" : "jawRight",
      ),
      ear: prepareStrikingRegion(
        body,
        side === "left" ? "earLeft" : "earRight",
      ),
      upperArm:
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm,
      drop: drop[side] ?? 0,
      glove: prepareStrikingGloveGoal(body, side),
    }),
  );
  return (
    bones: IAutoMovieResolvedBones,
    leadBlend: number = 0,
  ): Pick<IAutoMovieMotionHumanPosture["limbs"], StrikingGuardResult> => {
    const forward: IAutoMovieVector3 = horizontal(facing(bones[faceBone]!));
    const arms: IAutoMovieHumanLimbGoal[] = sides.map(
      (one: IGuardSide): IAutoMovieHumanLimbGoal => {
    const jaw: ReturnType<typeof one.jaw> = one.jaw(bones);
    const outward: IAutoMovieVector3 = horizontal(jaw.normal);
    const shoulder: IAutoMovieVector3 = bones[one.upperArm]!.worldPosition;

    // The guard of a striker who faces kicks as well as punches: the rear
    // hand "as if holding a phone to your ear and then pushed forward just in
    // front of your face", the front hand "at the same height" before its
    // own shoulder (the boxing and MMA guard; the Muay Thai guard's arms
    // "projected out further" with "nearly vertical forearms"). Both fists
    // stand at their ear's height, the same short distance ahead of their
    // jaw: the rear one a fist's half width outside its ear, the lead one
    // before its own shoulder joint. The resting arms do not close the ribs:
    // a body kick is answered by dropping the elbow to the raised knee, an
    // action (`defend`), not a posture.
    //
    // Each place answers a measured line of the staged scenes on the average
    // man (two equal guards, 0.99 m apart for a punch, 0.83 m for a kick):
    // - a jab runs down the line at the face's height, so each glove stands
    //   0.06 m or more beside it (0.12 m here);
    // - a rear straight runs from the rear glove to the face and passes the
    //   other's lead glove where the line is 0.11 m from the head's centre
    //   line: a lead glove a fist's half width outside its ear stood 0.029 m
    //   from that line and stopped the fist; before its shoulder it stands
    //   0.06 m outside it;
    // - a round kick's shin arrives at the flank between 1.09 and 1.25 m, so
    //   the elbows hang above it only under ear-high fists: under chin-high
    //   ones they stood at 1.14 to 1.17 m and stopped every staged kick;
    // - neither glove is carried beyond `near`, or the two guards stand
    //   inside each other at the kick's range.
    const ear: IAutoMovieVector3 = one.ear(bones).point;
    const sag: IAutoMovieVector3 = readStrikingGuardFist({
      jaw: jaw.point,
      outward,
      ear,
      shoulder,
      forward,
      forearmRadius: m.forearmRadius,
      forearm: m.forearm,
      leading: one.lead ? 1 - leadBlend : leadBlend,
      boxing,
      drop: one.drop,
    });
    const bend: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.add(
        hung,
        AutoMovieEngineVector3.scale(forward, 0.5 * m.upperArm),
      ),
    );
    return one.glove(sag, bend);
      },
    );
    return { leftArm: arms[0]!, rightArm: arms[1]! };
  };
}

function horizontal(v: IAutoMovieVector3): IAutoMovieVector3 {
  const h: IAutoMovieVector3 = { x: v.x, y: 0, z: v.z };
  return AutoMovieEngineVector3.length(h) > 1e-9
    ? AutoMovieEngineVector3.normalize(h)
    : { x: 0, y: 0, z: 1 };
}

interface IGuardSide {
  /**
   * Whether this side is the named lead.
   */
  lead: boolean;

  /**
   * The jaw's region on this side.
   */
  jaw: ReturnType<typeof prepareStrikingRegion>;

  /**
   * The ear's region on this side.
   */
  ear: ReturnType<typeof prepareStrikingRegion>;

  /**
   * The shoulder's bone index.
   */
  upperArm: number;

  /**
   * How far this fist drops, metres.
   */
  drop: number;

  /**
   * This side's glove goal at a fist and an elbow hint.
   */
  glove: ReturnType<typeof prepareStrikingGloveGoal>;
}

type StrikingGuardResult = "leftArm" | "rightArm";
