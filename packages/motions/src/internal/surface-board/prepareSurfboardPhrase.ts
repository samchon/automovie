import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieQuaternion,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionEvent,
} from "@automovie/interface";
import { refuseSurfaceBoard } from "./refuseSurfaceBoard";
import type { ISurfaceBoardDeck } from "./ISurfaceBoardDeck";
import { prepareSurfaceBoardDeck } from "./prepareSurfaceBoardDeck";
import { SURFBOARD_PHASES } from "./SURFBOARD_PHASES";
import { readSurfaceBoardLocalPoint } from "./readSurfaceBoardLocalPoint";
import { SURFBOARD_PRONE_ENTRY_PITCH } from "./SURFBOARD_PRONE_ENTRY_PITCH";
import { SURFBOARD_PRONE_ENTRY_DEPTH } from "./SURFBOARD_PRONE_ENTRY_DEPTH";
import { readSurfaceBoardWorldPoint } from "./readSurfaceBoardWorldPoint";
import { SURFACE_BOARD_CONTACT_GAP } from "./SURFACE_BOARD_CONTACT_GAP";
import { SURFBOARD_MOUNT_REACH } from "./SURFBOARD_MOUNT_REACH";
import { SURFBOARD_PRONE_PITCH } from "./SURFBOARD_PRONE_PITCH";
import { plantSurfaceBoardContact } from "./plantSurfaceBoardContact";
import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareSurfboardPosture } from "./prepareSurfboardPosture";

/**
 * Mount a staged surfboard, paddle and transfer from the palms to the feet.
 * Borgonovo-Santos et al. identify overlapping and unsupported hand-to-foot
 * transfers as distinct patterns, and measure push and reaching phases
 * separately. https://pmc.ncbi.nlm.nih.gov/articles/PMC7961430/
 * Parameter context: The floating entry and the animated surfboard.
 * Returns: A carried pose with the selected palm, free and foot phases.
 * For missing board geometry or an inadmissible water
 * entry.
 */
export function prepareSurfboardPhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISurfboardPhraseParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const end: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const lead: AutoMovieHumanSide = params.lead;
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const water: number = params.water ?? 0;
  if (
    (lead !== "left" && lead !== "right") ||
    (params.transfer !== "overlap" && params.transfer !== "flight")
  )
    refuseSurfaceBoard(
      params.on,
      "a water elevation and a valid stance transfer are required",
    );
  const board: ISurfaceBoardDeck = prepareSurfaceBoardDeck(
    context,
    params.on,
  );
  const phases: typeof SURFBOARD_PHASES =
    SURFBOARD_PHASES;
  const at = (ratio: number): IAutoMovieRigidTransform =>
    board.at(ratio * end);
  const prone: IAutoMovieVector3 = board.site("prone", "surface");
  const front: IAutoMovieVector3 = board.site("frontStance", "surface");
  const rear: IAutoMovieVector3 = board.site("rearStance", "surface");
  const leftPalm: IAutoMovieVector3 = board.site("leftPalm", "surface");
  const rightPalm: IAutoMovieVector3 = board.site("rightPalm", "surface");
  board.plant(prone, "prone");
  board.plant(front, "frontStance");
  board.plant(rear, "rearStance");
  board.plant(leftPalm, "leftPalm");
  board.plant(rightPalm, "rightPalm");

  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const leg: number = body.measure.thigh + body.measure.shank;
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  const origin: IAutoMovieRigidTransform = at(0);
  const entryHip: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entry.pose,
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const localHip: IAutoMovieVector3 = readSurfaceBoardLocalPoint(
    origin,
    entryHip,
  );
  if (
    start.pitch < SURFBOARD_PRONE_ENTRY_PITCH ||
    Math.abs(entryHip.y - water) >
      SURFBOARD_PRONE_ENTRY_DEPTH * leg ||
    AutoMovieEngineVector3.distance(localHip, prone) > leg
  )
    refuseSurfaceBoard(
      params.on,
      "start prone in the water within one leg length of the board",
    );
  const deckAtMount: number = readSurfaceBoardWorldPoint(
    at(phases.mount),
    prone,
  ).y;
  if (
    deckAtMount < water - SURFACE_BOARD_CONTACT_GAP ||
    deckAtMount > water + SURFBOARD_MOUNT_REACH * leg
  )
    refuseSurfaceBoard(
      params.on,
      "the deck at mount is outside the water-entry reach",
    );

  const firstFoot: number =
    params.transfer === "overlap" ? phases.overlap : phases.flight;
  const sternum: typeof body.surfaces.regions.sternum =
    body.surfaces.regions.sternum;
  const pronePose: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 180,
    pitch: SURFBOARD_PRONE_PITCH,
    roll: 0,
    joints: LIE_DOWN_POSES.prone.joints,
    limbs: {},
  };
  const proneBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(pronePose).pose,
  );
  const proneTurn: IAutoMovieQuaternion = humanPostureHeading(pronePose);
  const inverseProne: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(proneTurn);
  const proneHeight: number =
    AutoMovieEngineQuaternion.rotateVector(proneTurn, hips).y -
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      sternum,
    )(proneBones[AutoMovieEngineBoneIndex[sternum.bone]]!).point.y;
  const stanceMid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    front,
    rear,
  )(0.5);
  const entryJoints: readonly AutoMovieHumanoidBone[] = Object.keys({
    ...start.joints,
    ...pronePose.joints,
  }) as AutoMovieHumanoidBone[];
  const leadFoot: IAutoMovieMotionHumanContactWindow["part"] =
    lead === "left" ? "leftFoot" : "rightFoot";
  const trailFoot: IAutoMovieMotionHumanContactWindow["part"] =
    trail === "left" ? "leftFoot" : "rightFoot";
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: params.on,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      ...plantSurfaceBoardContact(
        "back",
        phases.mount,
        phases.paddleEnd,
        support,
        "lie",
      ),
      region: "sternum",
    },
    {
      ...plantSurfaceBoardContact(
        "leftHand",
        phases.palms,
        phases.release,
        support,
        "bear",
      ),
      region: "palmLeft",
    },
    {
      ...plantSurfaceBoardContact(
        "rightHand",
        phases.palms,
        phases.release,
        support,
        "bear",
      ),
      region: "palmRight",
    },
    plantSurfaceBoardContact(leadFoot, firstFoot, 1, support),
    plantSurfaceBoardContact(trailFoot, phases.feet, 1, support),
  ];

  const posture: (t: number) => IAutoMovieMotionHumanPosture =
    prepareSurfboardPosture({
      body,
      board,
      end,
      at,
      phases,
      lead,
      firstFoot,
      start,
      pronePose,
      proneBones,
      proneHeight,
      inverseProne,
      entryHip,
      entryJoints,
      hips,
      leg,
      prone,
      front,
      rear,
      stanceMid,
      leftPalm,
      rightPalm,
    });
  return {
    end: end,
    events: [
      { name: "mount", time: phases.mount * end },
      { name: "paddleEnd", time: phases.paddleEnd * end },
      { name: "palms", time: phases.palms * end },
      { name: "release", time: phases.release * end },
      { name: "firstFoot", time: firstFoot * end },
      { name: "feet", time: phases.feet * end },
      { name: "settle", time: phases.settle * end },
    ].sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.time - b.time,
    ),
    contacts,
    physicalWindow: null,
    posture,
  };
}
