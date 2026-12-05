import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStrikingRollHand } from "../../striking-held/prepareStrikingRollHand";
import { prepareTurnedStrikingBlade } from "../../striking-blade/prepareTurnedStrikingBlade";
import { prepareStrikingSupportPosture } from "../../striking-held/prepareStrikingSupportPosture";
import { readStrikingTargetLine } from "../../striking-target/readStrikingTargetLine";
import { humanFirearmReadyPose } from "./HumanFirearmReady";
import { prepareHumanMountedPresentationTurn } from "../../rider-placement/equestrian/HumanMountedPresentation";
import { prepareHumanWeaponHeldSupported, humanWeaponHeldRise } from "./HumanWeaponHeld";
import { HumanWeaponPoseReach } from "./HumanWeaponPoseReach";
import {
  HUMAN_WEAPON_PRESENT_BLADED,
  HUMAN_WEAPON_PRESENT_CHEEK,
  HUMAN_WEAPON_PRESENT_TURN,
} from "./HumanWeaponPresent";
import type { IHumanWeaponPosePosed } from "./IHumanWeaponPosePosed";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * A presentation's stance and pose with the weapon as a setup holds it.
 * Parameter context: The presentation's parameters, body and aiming.
 * Parameter entry: The posture the presentation begins from.
 * Parameter start: The film second it begins, the instant its target is read at.
 * Parameter s: The setup.
 * Parameter seated: Whether the performer sits a mount, whose trunk then turns
 * toward the target (`HumanMountedPresentation`).
 * Returns: The stance and the pose.
 * On `target` when the target lies more than `TURN`
 * degrees off the heading, or past a seated performer's trunk turn and
 * `TURN`, or an extended arm's line of aim passes beyond its reach.
 */
export function HumanWeaponPose(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IPresent>,
    OfContext
  >,
  entry: IAutoMovieMotionHumanPosture,
  start: number,
  s: IAutoMovieMotionHumanWeaponHeld.ISetup,
  seated: boolean,
): IHumanWeaponPosePosed {
  const p: IAutoMovieMotionHumanWeaponPresent.IPresent = context.params;
  const carriage: IAutoMovieMotionHumanWeaponPresent.Carriage =
    p.carriage ?? "aim";
  // The shoulder pose, its reach check, and the displayed fit must all
  // use the same physical end of the prop as their pivot. The tool's
  // original axis and length describe its tip from the active grip.
  const piece: IAutoMovieVector3 | undefined =
    carriage === "shoulder" && s.butt !== undefined
      ? AutoMovieEngineVector3.subtract(s.tool.tip, s.butt)
      : undefined;
  const shoulderTool: IAutoMovieMotionHumanStrikingHeld.ITool =
    piece === undefined
      ? s.tool
      : {
          ...s.tool,
          axis: AutoMovieEngineVector3.normalize(piece),
          length: AutoMovieEngineVector3.length(piece),
        };
  // A two-hand plan's support offsets use the original tool axes.
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool =
    s.support === null ? shoulderTool : s.tool;
  const back: number = carriage === "aim" ? 0 : tool.length;
  // A long gun is shouldered with the support shoulder forward: the
  // trunk turns toward the firing side, and the eye, the shoulders and
  // the reach are read on the turned trunk. At the recover the body stays
  // "as square to the front as possible". A seated shooter takes no blade:
  // standing, the hips and the feet take it, but the saddle holds the pelvis,
  // so it would all land in the spine; the seated turn toward the target is
  // the trunk's own (`mounted`).
  const turn: number =
    seated || !s.long || carriage === "recover" || carriage === "shoulder"
      ? 0
      : s.tool.side === "right"
        ? -HUMAN_WEAPON_PRESENT_BLADED
        : HUMAN_WEAPON_PRESENT_BLADED;
  function ahead(yaw: number): IAutoMovieVector3 {
    return prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw })({
      x: 0,
      y: 0,
      z: 1,
    });
  }
  const aimed: IAutoMovieVector3 | undefined =
    p.target === undefined
      ? undefined
      : context.prepareAim(p.target)(start).point;
  // In the saddle the pelvis keeps the horse's heading, so the trunk turns
  // toward a target the arms alone cannot present to (HumanMountedPresentation),
  // by the signed bearing read on the same floor line the arms' bound reads.
  const mounted: number = ((): number => {
    if (!seated || aimed === undefined) return 0;
    const floor: IAutoMovieVector3 = readStrikingTargetLine(
      entry.root,
      aimed,
      entry.yaw,
    );
    const left: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.yaw,
    })({ x: 1, y: 0, z: 0 });
    const bearing: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(floor, left),
        AutoMovieEngineVector3.dot(floor, ahead(entry.yaw)),
      ) *
        180) /
      Math.PI;
    return prepareHumanMountedPresentationTurn(s.tool.side, "target")(
      bearing,
      turn,
    );
  })();
  const bladed: IAutoMovieMotionHumanPosture = prepareTurnedStrikingBlade(
    turn + mounted,
  )(entry);

  // Both arms are judged where the presentation will put them. Leaving
  // the previous support goal here makes that old hand an obstacle to a
  // feasible two-handed presentation.
  const holding = prepareHumanWeaponHeldSupported(context, s);
  const supportAt: ReturnType<typeof prepareStrikingSupportPosture> =
    prepareStrikingSupportPosture(context.body, s.tool);
  const supported = (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  ): IAutoMovieMotionHumanPosture =>
    supportAt(
      bladed,
      frame,
      carriage === "recover" && s.lock !== undefined
        ? s.lock
        : holding(frame, bladed),
    );
  const bones: IAutoMovieResolvedBones = prepareResolveHumanTrunk(
    context.body,
  )(bladed);
  const placeGrip: ReturnType<typeof humanHandPreparePlace> =
    humanHandPreparePlace(context.body, s.tool.side, "grip", "relaxed");
  const upper: number =
    s.tool.side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;

  // The eye's place on the sight line. Over a long gun the head comes
  // down to the stock, so the line lies `CHEEK` of the way from the
  // head's joint down to the firing shoulder's height.
  const head: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.head]!.worldPosition;
  const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;
  const anchor: IAutoMovieMotionHumanWeaponPresent.Anchor =
    p.anchor ?? (s.long ? "cheek" : "eye");
  const eye: IAutoMovieVector3 =
    anchor === "eye"
      ? head
      : anchor === "cheek"
        ? {
            ...head,
            y: head.y - HUMAN_WEAPON_PRESENT_CHEEK * (head.y - shoulder.y),
          }
        : anchor === "arm"
          ? shoulder
          : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
              context.body.surfaces.regions.mouth,
            )(
              bones[
                AutoMovieEngineBoneIndex[
                  context.body.surfaces.regions.mouth.bone
                ]
              ]!,
            ).point;
  const chest: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.chest]!.worldPosition;
  const target: IAutoMovieVector3 =
    aimed ??
    AutoMovieEngineVector3.add(
      eye,
      AutoMovieEngineVector3.scale(ahead(entry.yaw), 10),
    );
  const line: IAutoMovieVector3 = readStrikingTargetLine(
    entry.root,
    target,
    entry.yaw + mounted,
  );
  const off: number =
    (Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(line, ahead(entry.yaw + mounted)),
        ),
      ),
    ) *
      180) /
    Math.PI;
  // A seated turn has already refused a target past the trunk's reach and
  // brought the target to the arms' bound, so only an unturned
  // presentation is judged against it here.
  if (mounted === 0 && off > HUMAN_WEAPON_PRESENT_TURN)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: off,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_WEAPON_PRESENT_TURN,
        unit: "deg",
      },
      reason: `the target lies ${off.toFixed(0)} degrees off the heading, beyond the ${HUMAN_WEAPON_PRESENT_TURN} degrees the arms present to`,
      fix: "turn to face the target first",
    });
  const pose: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
    ((): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
      if (carriage === "aim") {
        // The bore on the line from the eye to the target, the arms out
        // (a handgun) or the butt drawn in to the shoulder (a long gun);
        // the pose is chosen and judged by both ends of the bore.
        const sight: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(target, eye),
        );
        const holdAim: ReturnType<typeof prepareStrikingRollHand> = prepareStrikingRollHand(
          context,
          s.tool,
          s.tool.length,
          sight,
          0,
        );
        function held(
          out: number,
        ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
          return holdAim(
            AutoMovieEngineVector3.add(
              eye,
              AutoMovieEngineVector3.scale(sight, out),
            ),
            supported,
          );
        }
        // The arm's length short of straight by only the solver's angular
        // resolution: the law of cosines at AutoMovieEngineRomTolerance.
        const upper: number = context.body.measure.upperArm;
        const lower: number = context.body.measure.forearm;
        const goal: number = Math.sqrt(
          upper * upper +
            lower * lower +
            2 *
              upper *
              lower *
              Math.cos((AutoMovieEngineRomTolerance * Math.PI) / 180),
        );
        if (!p.extended) {
          // Held a share of the arm out along the line, or nearer where the
          // arm's length ends first: the wrist rides the rigid frame along
          // the line, so the step back that brings it to the length is the
          // root of `|w + k u - c|^2 = r^2` nearest none.
          // Laying the frame again re-chooses its roll about the line, which
          // moves the wrist a little, so the step is taken again until the
          // wrist is within the length (a few passes at most).
          let out: number = (s.long ? 0.3 : 0.7) * s.arm;
          let laid: IAutoMovieMotionHumanStrikingHeld.IHandFrame = held(out);
          for (let pass: number = 0; pass < PASSES; ++pass) {
            const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              placeGrip(laid.point, laid.rotation).point,
              shoulder,
            );
            const excess: number =
              AutoMovieEngineVector3.dot(v, v) - goal * goal;
            if (excess <= 0) return laid;
            const along: number = AutoMovieEngineVector3.dot(v, sight);
            const room: number = along * along - excess;
            if (room < 0) return laid;
            out += Math.sqrt(room) - along;
            laid = held(out);
          }
          return laid;
        }

        // An extended arm (a bow's) keeps only that resolution short of
        // straight. A skin-sized setback bends a bow arm visibly.
        // The hand frame is
        // chosen once, where the line meets that length with the grip's
        // distance beyond the wrist; the tool is rigid in the hand, so sliding
        // that frame along the line moves its wrist by the same step, and the
        // step that brings the wrist to the length is the larger root of
        // `|w + s u - c|^2 = r^2` (the wrist `w`, the line `u`, the shoulder
        // `c`, the length `r`). A line the length never meets is refused.
        function outward(from: IAutoMovieVector3, r: number): number {
          const step: number | undefined = HumanWeaponPoseReach(
            AutoMovieEngineVector3.subtract(from, shoulder),
            sight,
            r,
          );
          if (step === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "reach",
              axis: "target",
              value: AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.subtract(from, shoulder),
              ),
              feasible: { kind: "range", minimum: 0, maximum: r, unit: "m" },
              reason: `the line of aim passes beyond the ${s.tool.side} arm's ${r.toFixed(3)} m reach from its shoulder`,
              fix: "face the target, or present without extending the arm",
            });
          return step;
        }
        const chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame = held(
          outward(
            eye,
            s.arm +
              AutoMovieEngineVector3.length(
                humanHandPrepareOffset(context.body, s.tool.side, "grip")()
                  .point,
              ),
          ),
        );
        const wrist: IAutoMovieVector3 = placeGrip(
          chosen.point,
          chosen.rotation,
        ).point;
        return {
          point: AutoMovieEngineVector3.add(
            chosen.point,
            AutoMovieEngineVector3.scale(sight, outward(wrist, goal)),
          ),
          rotation: chosen.rotation,
        };
      }
      if (carriage === "shoulder") {
        // The 1764 Manual Exercise's Position of a Soldier under Arms: "the
        // firelock to be carried on the left Shoulder", "the Flat of the
        // Butt, to be supported against the hip-bone ... that it may stand
        // before the Hollow of the Shoulder, not leaning towards the head nor
        // from it; the barrel almost perpendicular". The piece's butt-to-
        // muzzle line runs from the holding side's hip to before its
        // shoulder, the butt on the hip.
        const left: boolean = s.tool.side === "left";
        const hipName: AutoMovieHumanoidRegion = left ? "hipLeft" : "hipRight";
        const shoulderName: AutoMovieHumanoidRegion = left
          ? "shoulderLeft"
          : "shoulderRight";
        // The upper leg carries the hip skin landmark. Read its actual
        // planted fit instead of the authored angles used for trunk FK.
        const names: readonly AutoMovieHumanoidBone[] = [
          context.body.surfaces.regions[hipName].bone,
          context.body.surfaces.regions[shoulderName].bone,
        ];
        const shown: IAutoMovieResolvedBones = preparePoseBones(
          context.body,
          names,
        )(prepareResolveHumanPosture(context.body, names)(bladed).pose);
        function surface(id: AutoMovieHumanoidRegion): IAutoMovieVector3 {
          const region: typeof context.body.surfaces.regions.mouth =
            context.body.surfaces.regions[id];
          return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            region,
          )(shown[AutoMovieEngineBoneIndex[region.bone]]!).point;
        }
        const hip: IAutoMovieVector3 = surface(hipName);
        const before: IAutoMovieVector3 = surface(shoulderName);
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(before, hip),
        );
        const held: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          prepareStrikingRollHand(
            context,
            shoulderTool,
            shoulderTool.length,
            along,
            0,
          )(hip, supported);
        // "As low down as can be admitted without constraint": the lowest
        // place along the body's side, from the hip toward the shoulder,
        // where the holding hand's wrist lies within the arm's length less
        // the audit's skin, the frame slid up the line by the smaller root
        // of `|w + s u - c|^2 = r^2`.
        const wrist: IAutoMovieVector3 = placeGrip(
          held.point,
          held.rotation,
        ).point;
        const lift: number | undefined = humanWeaponHeldRise(
          AutoMovieEngineVector3.subtract(wrist, shoulder),
          along,
          s.arm - AutoMovieEngineFilmTolerance.SELF,
        );
        if (lift === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "gun",
            value: AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(wrist, shoulder),
            ),
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: s.arm - AutoMovieEngineFilmTolerance.SELF,
              unit: "m",
            },
            reason: `the ${s.tool.side} hand cannot hold the shouldered piece's butt anywhere along the body's side`,
            fix: "shoulder a shorter piece",
          });
        return {
          point: AutoMovieEngineVector3.add(
            held.point,
            AutoMovieEngineVector3.scale(along, lift),
          ),
          rotation: held.rotation,
        };
      }
      if (carriage === "recover") {
        // The 1764 Manual Exercise's recover: "the Butt close to the left
        // breast, but not pressed, the Firelock perpendicular, opposite the
        // left Side of the Face" (for a right-handed firer). The butt on the
        // support side's breast, the bore upright above it.
        const region: typeof context.body.surfaces.regions.mouth =
          context.body.surfaces.regions[
            s.tool.side === "right" ? "chestLeft" : "chestRight"
          ];
        const breast: IAutoMovieVector3 =
          AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            region,
          )(bones[AutoMovieEngineBoneIndex[region.bone]]!).point;
        // "The Firelock perpendicular" is read as the whole piece upright,
        // the line from its butt to its muzzle: the manual places the piece
        // by its butt ("close to the left breast") and the face, names no
        // barrel there, and the period abstract of the recover springs "the
        // firelock straight up" (Encyclopaedia Britannica, 2nd ed., 1778,
        // after the 1764 Manual Exercise). That line stands upright with the
        // butt, its length behind the muzzle, on the breast.
        const piece: IAutoMovieVector3 | undefined =
          s.butt === undefined
            ? undefined
            : AutoMovieEngineVector3.subtract(s.tool.tip, s.butt);
        return prepareStrikingRollHand(
          context,
          piece === undefined
            ? s.tool
            : { ...s.tool, axis: AutoMovieEngineVector3.normalize(piece) },
          piece === undefined
            ? s.tool.length
            : AutoMovieEngineVector3.length(piece),
          { x: 0, y: 1, z: 0 },
          0,
        )(breast, supported);
      }
      // A ready position is a region the doctrine describes, and the arm
      // holds the weapon where in it it can.
      return humanFirearmReadyPose(context, {
        tool: s.tool,
        arm: s.arm,
        chest,
        shoulder: bones[upper]!.worldPosition,
        line,
        low: carriage === "lowReady",
        posture: supported,
      });
    })();
  // The stroke twists the trunk by the whole turn the pose was laid on.
  return {
    turn: turn + mounted,
    bladed: supported(pose),
    eye,
    target,
    line,
    carriage,
    pose,
    tool,
    back,
  };
}
/*
 * The pose a presentation strokes to (`HumanWeaponPresent.present`) and the
 * posture it is judged on: the stance no grip changes (the entry, a long gun's
 * bladed trunk, the eye on the sight line, the target and its line) and the
 * hand frame the carriage asks of the weapon as a setup holds it. The plan
 * strokes to it, and a grip a pick up weighs for the presentation
 * (`present.demands`) is judged at it, so the grip chosen is the one the plan
 * holds.
 */


/**
 * The most passes a held frame is stepped back along the line to bring the
 * wrist within the arm's length; each re-chooses the frame's roll
 * (provisional).
 */
const PASSES: number = 3;

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "params" | "body" | "prepareAim";
