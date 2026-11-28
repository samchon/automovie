import * as motions from "@automovie/motions";

import { jump } from "../../../../packages/motions/src/actions/internal/jump";
import { stand } from "../../../../packages/motions/src/actions/internal/stand";
import { kickBall } from "../../../../packages/motions/src/ballStrike/internal/kickBall";
import { HumanIceGlide } from "../../../../packages/motions/src/carrier/internal/HumanIceGlide";
import { HumanSupportAim } from "../../../../packages/motions/src/carrier/internal/HumanSupportAim";
import { HumanSupportStepPlants } from "../../../../packages/motions/src/carrier/internal/HumanSupportStepPlants";
import { HumanSurfaceGlide } from "../../../../packages/motions/src/carrier/internal/HumanSurfaceGlide";
import { carry } from "../../../../packages/motions/src/carrying/internal/carry";
import { coverFace } from "../../../../packages/motions/src/daily/internal/coverFace";
import { playWindInstrument } from "../../../../packages/motions/src/daily/internal/playWindInstrument";
import { wipeTears } from "../../../../packages/motions/src/daily/internal/wipeTears";
import { HumanWorn } from "../../../../packages/motions/src/dressing/internal/HumanWorn";
import { HumanWornItem } from "../../../../packages/motions/src/dressing/internal/HumanWornItem";
import { bindPartner } from "../../../../packages/motions/src/dressing/internal/bindPartner";
import { coatPartner } from "../../../../packages/motions/src/dressing/internal/coatPartner";
import { dress } from "../../../../packages/motions/src/dressing/internal/dress";
import { dressPartner } from "../../../../packages/motions/src/dressing/internal/dressPartner";
import { placeOverHead } from "../../../../packages/motions/src/dressing/internal/placeOverHead";
import { presentHand } from "../../../../packages/motions/src/dressing/internal/presentHand";
import { slipRing } from "../../../../packages/motions/src/dressing/internal/slipRing";
import { tipHat } from "../../../../packages/motions/src/dressing/internal/tipHat";
import { wardrobe } from "../../../../packages/motions/src/dressing/internal/wardrobe";
import { HumanAttribute } from "../../../../packages/motions/src/ensemble/internal/HumanAttribute";
import { HumanCrowd } from "../../../../packages/motions/src/ensemble/internal/HumanCrowd";
import { HumanFormationPath } from "../../../../packages/motions/src/ensemble/internal/HumanFormationPath";
import { instance } from "../../../../packages/motions/src/ensemble/internal/instance";
import { HUMAN_EVERYDAY_LAWS } from "../../../../packages/motions/src/everyday/internal/HUMAN_EVERYDAY_LAWS";
import { HumanBalance } from "../../../../packages/motions/src/everyday/internal/HumanBalance";
import { HumanEffort } from "../../../../packages/motions/src/everyday/internal/HumanEffort";
import { HumanGaze } from "../../../../packages/motions/src/everyday/internal/HumanGaze";
import { HumanProxemics } from "../../../../packages/motions/src/everyday/internal/HumanProxemics";
import { HumanTrunk } from "../../../../packages/motions/src/everyday/internal/HumanTrunk";
import { armPhrase } from "../../../../packages/motions/src/everyday/internal/armPhrase";
import { bend } from "../../../../packages/motions/src/everyday/internal/bend";
import { crossAnkleOverKnee } from "../../../../packages/motions/src/everyday/internal/crossAnkleOverKnee";
import { crouch } from "../../../../packages/motions/src/everyday/internal/crouch";
import { curtsy } from "../../../../packages/motions/src/everyday/internal/curtsy";
import { gesture } from "../../../../packages/motions/src/everyday/internal/gesture";
import { look } from "../../../../packages/motions/src/everyday/internal/look";
import { rest } from "../../../../packages/motions/src/everyday/internal/rest";
import { rise } from "../../../../packages/motions/src/everyday/internal/rise";
import { seatedHeelBounce } from "../../../../packages/motions/src/everyday/internal/seatedHeelBounce";
import { shift } from "../../../../packages/motions/src/everyday/internal/shift";
import { shiftStandingWeight } from "../../../../packages/motions/src/everyday/internal/shiftStandingWeight";
import { sit } from "../../../../packages/motions/src/everyday/internal/sit";
import { stepOver } from "../../../../packages/motions/src/everyday/internal/stepOver";
import { typeText } from "../../../../packages/motions/src/everyday/internal/typeText";
import { balletStep } from "../../../../packages/motions/src/exercise/internal/balletStep";
import { dance } from "../../../../packages/motions/src/exercise/internal/dance";
import { groupDance } from "../../../../packages/motions/src/exercise/internal/groupDance";
import { lineWalk } from "../../../../packages/motions/src/exercise/internal/lineWalk";
import { stiltWalk } from "../../../../packages/motions/src/exercise/internal/stiltWalk";
import { streetDance } from "../../../../packages/motions/src/exercise/internal/streetDance";
import { stretch } from "../../../../packages/motions/src/exercise/internal/stretch";
import { tapDance } from "../../../../packages/motions/src/exercise/internal/tapDance";
import { trampolineBounce } from "../../../../packages/motions/src/exercise/internal/trampolineBounce";
import { workout } from "../../../../packages/motions/src/exercise/internal/workout";
import { crabWalk } from "../../../../packages/motions/src/floor/internal/crabWalk";
import { crawl } from "../../../../packages/motions/src/floor/internal/crawl";
import { dive } from "../../../../packages/motions/src/floor/internal/dive";
import { getUp } from "../../../../packages/motions/src/floor/internal/getUp";
import { lieDown } from "../../../../packages/motions/src/floor/internal/lieDown";
import { lieOnSurface } from "../../../../packages/motions/src/floor/internal/lieOnSurface";
import { lieTogether } from "../../../../packages/motions/src/floor/internal/lieTogether";
import { logRoll } from "../../../../packages/motions/src/floor/internal/logRoll";
import { pullCover } from "../../../../packages/motions/src/floor/internal/pullCover";
import { roll } from "../../../../packages/motions/src/floor/internal/roll";
import { turnOver } from "../../../../packages/motions/src/floor/internal/turnOver";
import { run } from "../../../../packages/motions/src/gait/internal/run";
import { walk } from "../../../../packages/motions/src/gait/internal/walk";
import { HumanForceDrawn } from "../../../../packages/motions/src/grappling/internal/HumanForceDrawn";
import { HumanForceExchange } from "../../../../packages/motions/src/grappling/internal/HumanForceExchange";
import { HumanForceThrow } from "../../../../packages/motions/src/grappling/internal/HumanForceThrow";
import { HumanForceTrunk } from "../../../../packages/motions/src/grappling/internal/HumanForceTrunk";
import { clinch } from "../../../../packages/motions/src/grappling/internal/clinch";
import { disarm } from "../../../../packages/motions/src/grappling/internal/disarm";
import { disarmed } from "../../../../packages/motions/src/grappling/internal/disarmed";
import { grapple } from "../../../../packages/motions/src/grappling/internal/grapple";
import { kuzushi } from "../../../../packages/motions/src/grappling/internal/kuzushi";
import { HumanClasp } from "../../../../packages/motions/src/handling/internal/HumanClasp";
import { HumanClaspClearance } from "../../../../packages/motions/src/handling/internal/HumanClaspClearance";
import { HumanGrip } from "../../../../packages/motions/src/handling/internal/HumanGrip";
import { HumanHandoverUpright } from "../../../../packages/motions/src/handling/internal/HumanHandoverUpright";
import { HumanPocket } from "../../../../packages/motions/src/handling/internal/HumanPocket";
import { HumanPrehension } from "../../../../packages/motions/src/handling/internal/HumanPrehension";
import { button } from "../../../../packages/motions/src/handling/internal/button";
import { guitarNote } from "../../../../packages/motions/src/handling/internal/guitarNote";
import { handOver } from "../../../../packages/motions/src/handling/internal/handOver";
import { pianoScore } from "../../../../packages/motions/src/handling/internal/pianoScore";
import { pickUp } from "../../../../packages/motions/src/handling/internal/pickUp";
import { pushPull } from "../../../../packages/motions/src/handling/internal/pushPull";
import { putDown } from "../../../../packages/motions/src/handling/internal/putDown";
import { receive } from "../../../../packages/motions/src/handling/internal/receive";
import { write } from "../../../../packages/motions/src/handling/internal/write";
import { zip } from "../../../../packages/motions/src/handling/internal/zip";
import { HumanBase } from "../../../../packages/motions/src/law/internal/HumanBase";
import { HumanBound } from "../../../../packages/motions/src/law/internal/HumanBound";
import { HumanContactWindow } from "../../../../packages/motions/src/law/internal/HumanContactWindow";
import { HumanPerception } from "../../../../packages/motions/src/law/internal/HumanPerception";
import { HumanPhysics } from "../../../../packages/motions/src/law/internal/HumanPhysics";
import { HUMAN_LEXICON } from "../../../../packages/motions/src/lexicon/internal/HUMAN_LEXICON";
import { HumanBikeGuidePath } from "../../../../packages/motions/src/lexicon/internal/HumanBikeGuidePath";
import { HumanCrutchSit } from "../../../../packages/motions/src/lexicon/internal/HumanCrutchSit";
import { HumanCrutchWalk } from "../../../../packages/motions/src/lexicon/internal/HumanCrutchWalk";
import { HumanFloorRoll } from "../../../../packages/motions/src/lexicon/internal/HumanFloorRoll";
import { HumanGait } from "../../../../packages/motions/src/lexicon/internal/HumanGait";
import { HumanHabit } from "../../../../packages/motions/src/lexicon/internal/HumanHabit";
import { HumanLungePivot } from "../../../../packages/motions/src/lexicon/internal/HumanLungePivot";
import { HumanMountOffSupports } from "../../../../packages/motions/src/lexicon/internal/HumanMountOffSupports";
import { HumanMountedStirrups } from "../../../../packages/motions/src/lexicon/internal/HumanMountedStirrups";
import { HumanMountedWhip } from "../../../../packages/motions/src/lexicon/internal/HumanMountedWhip";
import { HumanPartner } from "../../../../packages/motions/src/lexicon/internal/HumanPartner";
import { HumanPose } from "../../../../packages/motions/src/lexicon/internal/HumanPose";
import { HumanPursuit } from "../../../../packages/motions/src/lexicon/internal/HumanPursuit";
import { HumanRestRows } from "../../../../packages/motions/src/lexicon/internal/HumanRestRows";
import { HumanRide } from "../../../../packages/motions/src/lexicon/internal/HumanRide";
import { HumanSabreForm } from "../../../../packages/motions/src/lexicon/internal/HumanSabreForm";
import { HumanSocial } from "../../../../packages/motions/src/lexicon/internal/HumanSocial";
import { HumanSport } from "../../../../packages/motions/src/lexicon/internal/HumanSport";
import { HumanSportCarry } from "../../../../packages/motions/src/lexicon/internal/HumanSportCarry";
import { HumanSportThrow } from "../../../../packages/motions/src/lexicon/internal/HumanSportThrow";
import { HumanStance } from "../../../../packages/motions/src/lexicon/internal/HumanStance";
import { HumanSwordTiming } from "../../../../packages/motions/src/lexicon/internal/HumanSwordTiming";
import { HumanTabletop } from "../../../../packages/motions/src/lexicon/internal/HumanTabletop";
import { HumanTouchRows } from "../../../../packages/motions/src/lexicon/internal/HumanTouchRows";
import { hug } from "../../../../packages/motions/src/lexicon/internal/hug";
import { shoulderClasp } from "../../../../packages/motions/src/lexicon/internal/shoulderClasp";
import { bowViolin } from "../../../../packages/motions/src/music/internal/bowViolin";
import { conduct } from "../../../../packages/motions/src/music/internal/conduct";
import { HumanAffect } from "../../../../packages/motions/src/perform/expression/HumanAffect";
import { HumanBreath } from "../../../../packages/motions/src/perform/expression/HumanBreath";
import { HumanBlast } from "../../../../packages/motions/src/perform/internal/HumanBlast";
import { HumanForce } from "../../../../packages/motions/src/perform/internal/HumanForce";
import { HumanHitTrack } from "../../../../packages/motions/src/perform/internal/HumanHitTrack";
import { HumanLoad } from "../../../../packages/motions/src/perform/internal/HumanLoad";
import { HumanObstacle } from "../../../../packages/motions/src/perform/internal/HumanObstacle";
import { HumanPerformanceAhead } from "../../../../packages/motions/src/perform/internal/HumanPerformanceAhead";
import { HumanPerformanceAim } from "../../../../packages/motions/src/perform/internal/HumanPerformanceAim";
import { HumanPerformanceContactSpeed } from "../../../../packages/motions/src/perform/internal/HumanPerformanceContactSpeed";
import { HumanPerformanceContacts } from "../../../../packages/motions/src/perform/internal/HumanPerformanceContacts";
import { HumanPerformanceHold } from "../../../../packages/motions/src/perform/internal/HumanPerformanceHold";
import { HumanPerformanceLayers } from "../../../../packages/motions/src/perform/internal/HumanPerformanceLayers";
import { HumanPerformanceMeeting } from "../../../../packages/motions/src/perform/internal/HumanPerformanceMeeting";
import { HumanPerformanceObject } from "../../../../packages/motions/src/perform/internal/HumanPerformanceObject";
import { HumanPerformanceRead } from "../../../../packages/motions/src/perform/internal/HumanPerformanceRead";
import { HumanPerformanceTempo } from "../../../../packages/motions/src/perform/internal/HumanPerformanceTempo";
import { HumanPerformanceTether } from "../../../../packages/motions/src/perform/internal/HumanPerformanceTether";
import { HumanPreparedPlayback } from "../../../../packages/motions/src/perform/internal/HumanPreparedPlayback";
import { HumanPropCatchHands } from "../../../../packages/motions/src/perform/internal/HumanPropCatchHands";
import { HumanPropDynamics } from "../../../../packages/motions/src/perform/internal/HumanPropDynamics";
import { HumanPropFlight } from "../../../../packages/motions/src/perform/internal/HumanPropFlight";
import { HumanPropFrame } from "../../../../packages/motions/src/perform/internal/HumanPropFrame";
import { HumanPropHold } from "../../../../packages/motions/src/perform/internal/HumanPropHold";
import { HumanPropOutcome } from "../../../../packages/motions/src/perform/internal/HumanPropOutcome";
import { HumanPropSweepColliders } from "../../../../packages/motions/src/perform/internal/HumanPropSweepColliders";
import { HumanPropSweepHands } from "../../../../packages/motions/src/perform/internal/HumanPropSweepHands";
import { HumanSegment } from "../../../../packages/motions/src/perform/internal/HumanSegment";
import { HumanSegmentCut } from "../../../../packages/motions/src/perform/internal/HumanSegmentCut";
import { HumanSegmentEntry } from "../../../../packages/motions/src/perform/internal/HumanSegmentEntry";
import { HumanSegmentLegs } from "../../../../packages/motions/src/perform/internal/HumanSegmentLegs";
import { HumanSegmentSelection } from "../../../../packages/motions/src/perform/internal/HumanSegmentSelection";
import { HumanSegmentStill } from "../../../../packages/motions/src/perform/internal/HumanSegmentStill";
import { HumanSegmentStop } from "../../../../packages/motions/src/perform/internal/HumanSegmentStop";
import { HumanWater } from "../../../../packages/motions/src/perform/internal/HumanWater";
import { HumanArmClearance } from "../../../../packages/motions/src/posture/internal/HumanArmClearance";
import { HumanArmConnect } from "../../../../packages/motions/src/posture/internal/HumanArmConnect";
import { HumanArmGeometry } from "../../../../packages/motions/src/posture/internal/HumanArmGeometry";
import { HumanArmSeed } from "../../../../packages/motions/src/posture/internal/HumanArmSeed";
import { HumanArmTrajectory } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryKnots } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectoryModel";
import { HumanArmTrajectoryPace } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectoryPace";
import { HumanArmTrajectoryPairs } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectoryPairs";
import { HumanArmTrajectorySiteError } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectorySiteError";
import { HumanArmTrajectorySweepBound } from "../../../../packages/motions/src/posture/internal/HumanArmTrajectorySweepBound";
import { HumanAuditModel } from "../../../../packages/motions/src/posture/internal/HumanAuditModel";
import { HumanBodyFit } from "../../../../packages/motions/src/posture/internal/HumanBodyFit";
import { HumanColliders } from "../../../../packages/motions/src/posture/internal/HumanColliders";
import { HumanFitExterior } from "../../../../packages/motions/src/posture/internal/HumanFitExterior";
import { HumanFitTargetSlopes } from "../../../../packages/motions/src/posture/internal/HumanFitTargetSlopes";
import { HumanFitTargets } from "../../../../packages/motions/src/posture/internal/HumanFitTargets";
import { HumanFoot } from "../../../../packages/motions/src/posture/internal/HumanFoot";
import { HumanFrame } from "../../../../packages/motions/src/posture/internal/HumanFrame";
import { HumanFreedomChoice } from "../../../../packages/motions/src/posture/internal/HumanFreedomChoice";
import { HumanHand } from "../../../../packages/motions/src/posture/internal/HumanHand";
import { HumanInteractionMeshLaplacian } from "../../../../packages/motions/src/posture/internal/HumanInteractionMeshLaplacian";
import { HumanKnot } from "../../../../packages/motions/src/posture/internal/HumanKnot";
import { HumanKnotTiming } from "../../../../packages/motions/src/posture/internal/HumanKnotTiming";
import { HumanLimbFit } from "../../../../packages/motions/src/posture/internal/HumanLimbFit";
import { HumanLimbMirror } from "../../../../packages/motions/src/posture/internal/HumanLimbMirror";
import { HumanLinkCertificate } from "../../../../packages/motions/src/posture/internal/HumanLinkCertificate";
import { HumanMaterialContact } from "../../../../packages/motions/src/posture/internal/HumanMaterialContact";
import { HumanMersenneTwister } from "../../../../packages/motions/src/posture/internal/HumanMersenneTwister";
import { HumanMinimumJerkSpline } from "../../../../packages/motions/src/posture/internal/HumanMinimumJerkSpline";
import { HumanPathParameterization } from "../../../../packages/motions/src/posture/internal/HumanPathParameterization";
import { HumanPosturePreparation } from "../../../../packages/motions/src/posture/internal/HumanPosturePreparation";
import { HumanPostureRaw } from "../../../../packages/motions/src/posture/internal/HumanPostureRaw";
import { HumanQuadraticProgram } from "../../../../packages/motions/src/posture/internal/HumanQuadraticProgram";
import { HumanQuinticSegment } from "../../../../packages/motions/src/posture/internal/HumanQuinticSegment";
import { HumanRandomSeeds } from "../../../../packages/motions/src/posture/internal/HumanRandomSeeds";
import { HumanSeidelProgram } from "../../../../packages/motions/src/posture/internal/HumanSeidelProgram";
import { HumanSequentialConvex } from "../../../../packages/motions/src/posture/internal/HumanSequentialConvex";
import { HumanSequentialConvexFunctions } from "../../../../packages/motions/src/posture/internal/HumanSequentialConvexFunctions";
import { HumanTrunkTurn } from "../../../../packages/motions/src/posture/internal/HumanTrunkTurn";
import { flinch } from "../../../../packages/motions/src/reaction/internal/flinch";
import { give } from "../../../../packages/motions/src/reaction/internal/give";
import { knockdown } from "../../../../packages/motions/src/reaction/internal/knockdown";
import { perturb } from "../../../../packages/motions/src/reaction/internal/perturb";
import { thrown } from "../../../../packages/motions/src/reaction/internal/thrown";
import { wireArrest } from "../../../../packages/motions/src/reaction/internal/wireArrest";
import { wireFlight } from "../../../../packages/motions/src/reaction/internal/wireFlight";
import { HumanResponse } from "../../../../packages/motions/src/skill/internal/HumanResponse";
import { HumanSkill } from "../../../../packages/motions/src/skill/internal/HumanSkill";
import { AutoMovieMotionHumanBaseball } from "../../../../packages/motions/src/sport/internal/AutoMovieMotionHumanBaseball";
import { HumanBallPlay } from "../../../../packages/motions/src/sport/internal/HumanBallPlay";
import { aquatic } from "../../../../packages/motions/src/sport/internal/aquatic";
import { athletics } from "../../../../packages/motions/src/sport/internal/athletics";
import { cartwheel } from "../../../../packages/motions/src/sport/internal/cartwheel";
import { chiSau } from "../../../../packages/motions/src/sport/internal/chiSau";
import { gymnastics } from "../../../../packages/motions/src/sport/internal/gymnastics";
import { handspring } from "../../../../packages/motions/src/sport/internal/handspring";
import { martialArt } from "../../../../packages/motions/src/sport/internal/martialArt";
import { roundOff } from "../../../../packages/motions/src/sport/internal/roundOff";
import { salto } from "../../../../packages/motions/src/sport/internal/salto";
import { squatVault } from "../../../../packages/motions/src/sport/internal/squatVault";
import { swim } from "../../../../packages/motions/src/sport/internal/swim";
import { closeStrike } from "../../../../packages/motions/src/striking/internal/closeStrike";
import { defend } from "../../../../packages/motions/src/striking/internal/defend";
import { step } from "../../../../packages/motions/src/striking/internal/step";
import { wipe } from "../../../../packages/motions/src/tasks/internal/wipe";
import { climbStairs } from "../../../../packages/motions/src/terrain/internal/climbStairs";
import { release } from "../../../../packages/motions/src/throwing/internal/release";
import { HumanSeatedReach } from "../../../../packages/motions/src/touch/internal/HumanSeatedReach";
import { armWrestle } from "../../../../packages/motions/src/touch/internal/armWrestle";
import { backToBack } from "../../../../packages/motions/src/touch/internal/backToBack";
import { embraceFromBehind } from "../../../../packages/motions/src/touch/internal/embraceFromBehind";
import { headRest } from "../../../../packages/motions/src/touch/internal/headRest";
import { highFive } from "../../../../packages/motions/src/touch/internal/highFive";
import { kiss } from "../../../../packages/motions/src/touch/internal/kiss";
import { legTouch } from "../../../../packages/motions/src/touch/internal/legTouch";
import { lungeGrab } from "../../../../packages/motions/src/touch/internal/lungeGrab";
import { selfAction } from "../../../../packages/motions/src/touch/internal/selfAction";
import { sitOnLap } from "../../../../packages/motions/src/touch/internal/sitOnLap";
import { touch } from "../../../../packages/motions/src/touch/internal/touch";

interface ILaw {
  name: string;
  plan?: unknown;
}
interface IMutual {
  name: string;
  roles: readonly string[];
  act(
    role: string,
    params: object,
    cast: Readonly<Record<string, string>>,
  ): { name: string };
}
interface IMutualExport {
  record: IMutual;
  expression: string;
}

const PRIVATE: Readonly<Record<string, unknown>> = {
  HumanArmClearance,
  HumanBodyFit,
  HumanFrame,
  HumanFreedomChoice,
  HumanQuadraticProgram,
  HumanFitTargets,
  HumanFitExterior,
  HumanSequentialConvex,
  HumanSequentialConvexFunctions,
  HumanPathParameterization,
  HumanSeidelProgram,
  HumanQuinticSegment,
  HumanKnot,
  HumanKnotTiming,
  HumanTrunkTurn,
  HumanLimbFit,
  HumanPosturePreparation,
  HumanAuditModel,
  HumanColliders,
  HumanFoot,
  HumanHand,
  HumanMinimumJerkSpline,
  HumanMersenneTwister,
  HumanArmTrajectoryKnots,
  HumanArmTrajectory,
  HumanArmSeed,
  HumanArmGeometry,
  HumanArmTrajectoryModel,
  HumanArmTrajectoryPairs,
  HumanLimbMirror,
  HumanRandomSeeds,
  HumanPostureRaw,
  HumanMaterialContact,
  HumanInteractionMeshLaplacian,
  HumanFitTargetSlopes,
  HumanLinkCertificate,
  HumanArmConnect,
  HumanArmTrajectorySiteError,
  HumanArmTrajectoryPace,
  HumanArmTrajectorySweepBound,
  HumanBalance,
  typeText,
  HumanTrunk,
  HumanEffort,
  HUMAN_EVERYDAY_LAWS,
  curtsy,
  shiftStandingWeight,
  bend,
  rest,
  crouch,
  sit,
  rise,
  HumanGaze,
  HumanProxemics,
  gesture,
  stepOver,
  armPhrase,
  crossAnkleOverKnee,
  look,
  seatedHeelBounce,
  shift,
  HumanResponse,
  HumanSkill,
  walk,
  stand,
  jump,
  run,
  lieOnSurface,
  turnOver,
  logRoll,
  lieDown,
  getUp,
  crawl,
  lieTogether,
  pullCover,
  crabWalk,
  dive,
  roll,
  HumanBase,
  HumanBound,
  HumanPhysics,
  HumanContactWindow,
  HumanPerception,
  HumanBlast,
  HumanPerformanceTempo,
  HumanHitTrack,
  HumanPropFlight,
  HumanPropFrame,
  HumanObstacle,
  HumanPerformanceLayers,
  HumanPerformanceTether,
  HumanSegment,
  HumanPerformanceHold,
  HumanForce,
  HumanLoad,
  HumanPropDynamics,
  HumanPropOutcome,
  HumanWater,
  HumanSegmentSelection,
  HumanSegmentStill,
  HumanPreparedPlayback,
  HumanPerformanceObject,
  HumanSegmentLegs,
  HumanSegmentStop,
  HumanSegmentEntry,
  HumanSegmentCut,
  HumanPerformanceContactSpeed,
  HumanPropHold,
  HumanPropSweepColliders,
  HumanPerformanceRead,
  HumanPropSweepHands,
  HumanPropCatchHands,
  HumanPerformanceAim,
  HumanPerformanceMeeting,
  HumanPerformanceAhead,
  HumanPerformanceContacts,
  HumanAffect,
  HumanBreath,
  HumanSeatedReach,
  headRest,
  embraceFromBehind,
  backToBack,
  sitOnLap,
  touch,
  selfAction,
  kiss,
  highFive,
  lungeGrab,
  legTouch,
  armWrestle,
  HumanHabit,
  HumanSocial,
  HumanPartner,
  hug,
  shoulderClasp,
  HumanSportCarry,
  HumanSportThrow,
  HumanFloorRoll,
  HumanStance,
  HumanPose,
  HUMAN_LEXICON,
  HumanSport,
  HumanRestRows,
  HumanTouchRows,
  HumanTabletop,
  HumanMountOffSupports,
  HumanPursuit,
  HumanMountedWhip,
  HumanMountedStirrups,
  HumanBikeGuidePath,
  HumanGait,
  HumanCrutchWalk,
  HumanCrutchSit,
  HumanSwordTiming,
  HumanLungePivot,
  HumanSabreForm,
  HumanRide,
  chiSau,
  aquatic,
  athletics,
  cartwheel,
  gymnastics,
  handspring,
  HumanBallPlay,
  martialArt,
  roundOff,
  salto,
  swim,
  squatVault,
  AutoMovieMotionHumanBaseball,
  stretch,
  dance,
  tapDance,
  streetDance,
  balletStep,
  workout,
  lineWalk,
  groupDance,
  stiltWalk,
  trampolineBounce,
  carry,
  coverFace,
  wipeTears,
  playWindInstrument,
  climbStairs,
  HumanAttribute,
  HumanCrowd,
  HumanFormationPath,
  instance,
  HumanSupportAim,
  HumanSupportStepPlants,
  HumanSurfaceGlide,
  HumanIceGlide,
  HumanForceDrawn,
  clinch,
  grapple,
  HumanForceExchange,
  HumanForceThrow,
  HumanForceTrunk,
  kuzushi,
  disarm,
  disarmed,
  step,
  closeStrike,
  defend,
  knockdown,
  flinch,
  give,
  thrown,
  perturb,
  wireArrest,
  wireFlight,
  wipe,
  release,
  pickUp,
  HumanPrehension,
  HumanGrip,
  HumanClaspClearance,
  HumanHandoverUpright,
  HumanPocket,
  putDown,
  pianoScore,
  guitarNote,
  pushPull,
  button,
  zip,
  write,
  handOver,
  receive,
  HumanClasp,
  HumanWorn,
  presentHand,
  HumanWornItem,
  wardrobe,
  tipHat,
  slipRing,
  placeOverHead,
  coatPartner,
  dressPartner,
  bindPartner,
  dress,
  kickBall,
  conduct,
  bowViolin,
};
const EXPORTS: Readonly<Record<string, unknown>> = {
  ...(motions as Readonly<Record<string, unknown>>),
  ...PRIVATE,
};
const lexiconValue: unknown = EXPORTS["HUMAN_LEXICON"];
// A law's reference owner is the public `AutoMovieMotionHuman*` namespace that
// exports it, such as `AutoMovieMotionHumanInstrument.bowViolin`. A legacy or
// private `Human*` namespace names only a law no public owner exports.
const namespaceByLaw: Map<unknown, string> = new Map();
const owners: [string, unknown][] = Object.entries(EXPORTS)
  .filter(([key]: [string, unknown]): boolean =>
    /^(AutoMovieMotion)?Human[A-Z]/.test(key),
  )
  .sort(
    ([a]: [string, unknown], [b]: [string, unknown]): number =>
      Number(!a.startsWith("AutoMovieMotion")) -
      Number(!b.startsWith("AutoMovieMotion")),
  );
for (const [key, value] of owners) {
  if (typeof value !== "object" || value === null) continue;
  for (const law of Object.values(value)) {
    if (!namespaceByLaw.has(law)) namespaceByLaw.set(law, key);
  }
}

export namespace MotionInventory {
  export function lexicon(): Record<string, ILaw[]> {
    return typeof lexiconValue === "object" && lexiconValue !== null
      ? (lexiconValue as Record<string, ILaw[]>)
      : {};
  }

  export function namespace(law: unknown): string | null {
    return namespaceByLaw.get(law) ?? null;
  }

  export function exported(): Map<string, ILaw> {
    const found = new Map<string, ILaw>();
    for (const value of Object.values(EXPORTS)) {
      if (typeof value !== "object" || value === null) continue;
      const law = value as ILaw;
      if (typeof law.name === "string" && typeof law.plan === "function")
        found.set(law.name, law);
    }
    return found;
  }

  export function mutualExports(): Record<string, IMutualExport> {
    const chain = motions.AutoMovieMotionHumanChain as unknown as Record<
      string,
      unknown
    >;
    const join: unknown = chain["mutual"];
    if (typeof join !== "function") return {};

    const found: Record<string, IMutualExport> = {};
    function register(value: unknown, expression: string): void {
      if (typeof value !== "object" || value === null) return;
      const record = value as IMutual;
      if (
        typeof record.name !== "string" ||
        !Array.isArray(record.roles) ||
        typeof record.act !== "function"
      )
        return;
      found[record.name] = { record, expression };
    }

    for (const [key, space] of Object.entries(EXPORTS)) {
      if (typeof space !== "object" || space === null) continue;
      register(space, key);
      for (const [member, value] of Object.entries(space)) {
        register(value, key + "." + member);
        if (typeof value !== "object" || value === null) continue;
        for (const [inner, nested] of Object.entries(value))
          register(nested, key + "." + member + "." + inner);
      }
    }
    return found;
  }

  export function rows(): Record<string, string> {
    const found: Record<string, string> = {};
    for (const [key, value] of Object.entries(EXPORTS)) {
      if (typeof value !== "object" || value === null) continue;
      const direct = value as ILaw;
      if (
        typeof direct.name === "string" &&
        typeof direct.plan === "function"
      ) {
        found[direct.name] ??= key;
        continue;
      }
      for (const [member, inner] of Object.entries(value)) {
        if (typeof inner !== "object" || inner === null) continue;
        const law = inner as ILaw;
        if (typeof law.name === "string" && typeof law.plan === "function")
          found[law.name] ??= key + "." + member;
      }
    }
    return found;
  }
}
