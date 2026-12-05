import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAffordance,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanStrike,
  AutoMovieMotionHumanTerrain,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";

import { pour } from "../../../../packages/motions/src/internal/action-preparation/pour";
import { carry } from "../../../../packages/motions/src/internal/carrying/carry";
import { bindPartner } from "../../../../packages/motions/src/internal/apparel/bindPartner";
import { coatPartner } from "../../../../packages/motions/src/internal/apparel/coatPartner";
import { dress } from "../../../../packages/motions/src/internal/apparel/dress";
import { dressPartner } from "../../../../packages/motions/src/internal/apparel/dressPartner";
import { presentHand } from "../../../../packages/motions/src/internal/apparel/presentHand";
import { slipRing } from "../../../../packages/motions/src/internal/apparel/slipRing";
import { tipHat } from "../../../../packages/motions/src/internal/apparel/tipHat";
import { wardrobe } from "../../../../packages/motions/src/internal/wardrobe/wardrobe";
import { rest } from "../../../../packages/motions/src/internal/rest-placement/rest";
import { HUMAN_STANCE_THINKING } from "../../../../packages/motions/src/internal/ground-contact/posture-presets/HUMAN_STANCE_THINKING";
import { checkWatch } from "../../../../packages/motions/src/internal/face-gestures/checkWatch";
import { mimedHandToFacePhone } from "../../../../packages/motions/src/internal/face-gestures/mimedHandToFacePhone";
import { prepareRubEyes } from "../../../../packages/motions/src/internal/face-gestures/prepareRubEyes";
import { prepareSeatedShift } from "../../../../packages/motions/src/internal/seated-transitions/prepareSeatedShift";
import { AutoMovieMotionHumanFloor } from "../../../../packages/motions/src/floor/AutoMovieMotionHumanFloor";
import { getUp } from "../../../../packages/motions/src/internal/floor/getUp";
import { lieDown } from "../../../../packages/motions/src/internal/floor/lieDown";
import { logRoll } from "../../../../packages/motions/src/internal/floor/logRoll";
import { turnOver } from "../../../../packages/motions/src/internal/floor/turnOver";
import { carryHang } from "../../../../packages/motions/src/internal/prop-custody/carryHang";
import { regrasp } from "../../../../packages/motions/src/internal/prop-custody/regrasp";
import { hug } from "../../../../packages/motions/src/internal/coupled-choreography/hug";
import { HumanAidWalk } from "../../../../packages/motions/src/internal/mobility-aids/support-steps/HumanAidWalk";
import { assistedTransferMutual } from "../../../../packages/motions/src/internal/assisted-transitions/assistedTransferMutual";
import { prepareAssistedTransferRole } from "../../../../packages/motions/src/internal/assisted-transitions/prepareAssistedTransferRole";
import { humanCarriedBorne } from "../../../../packages/motions/src/internal/assisted-transitions/humanCarriedBorne";
import { humanCarriedBearing } from "../../../../packages/motions/src/internal/assisted-transitions/humanCarriedBearing";
import { HumanCarrierCustody } from "../../../../packages/motions/src/internal/vehicle-transfers/HumanCarrierCustody";
import { HumanBikeTransfer } from "../../../../packages/motions/src/internal/bicycle-transfers/HumanBikeTransfer";
import { prepareMobilityPlan } from "../../../../packages/motions/src/internal/door-traversal/scene-mobility/prepareMobilityPlan";
import { humanRideRide } from "../../../../packages/motions/src/internal/rider-placement/riding/humanRideRide";
import { humanCoupledGrappling } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledGrappling";
import { humanCoupledCarry } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledCarry";
import { humanCoupledHelpUp } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledHelpUp";
import { humanCoupledSupportWalk } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledSupportWalk";
import { HumanHoldHandles } from "../../../../packages/motions/src/internal/assisted-transitions/HumanHoldHandles";
import { humanSocialWhisper } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialWhisper";
import { humanSocialCheekKiss } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialCheekKiss";
import { humanSocialForeheadKiss } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialForeheadKiss";
import { humanSocialShoulderPat } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialShoulderPat";
import { humanSocialComfort } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialComfort";
import { humanSocialFistBump } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFistBump";
import { humanSocialLowFive } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialLowFive";
import { humanSocialPinkyPromise } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialPinkyPromise";
import { humanSocialFirmPress } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFirmPress";
import { humanSocialFlickOff } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFlickOff";
import { humanSocialBump } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialBump";
import { humanSocialToast } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialToast";
import { humanSocialToastOfFour } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialToastOfFour";
import { humanSocialRockPaperScissors } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialRockPaperScissors";
import { humanSocialArmWrestle } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialArmWrestle";
import { humanSocialThumbWrestle } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialThumbWrestle";
import { HumanStageProp } from "../../../../packages/motions/src/internal/motion-vocabulary/choreography/HumanStageProp";
import { humanTravelLeafOpenDoor } from "../../../../packages/motions/src/internal/door-traversal/humanTravelLeafOpenDoor";
import { humanWeaponFirearmDraw } from "../../../../packages/motions/src/internal/staged-motion/prop-poses/humanWeaponFirearmDraw";
import { humanWeaponFirearmHolster } from "../../../../packages/motions/src/internal/staged-motion/prop-poses/humanWeaponFirearmHolster";
import { shoulderClasp } from "../../../../packages/motions/src/internal/coupled-choreography/shoulderClasp";
import { HUMAN_GESTURE_EMBLEM_AIR_QUOTES } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_AIR_QUOTES";
import { HUMAN_GESTURE_EMBLEM_COME_HERE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COME_HERE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FIVE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_FIVE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FOUR } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_FOUR";
import { HUMAN_GESTURE_EMBLEM_COUNT_ONE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_ONE";
import { HUMAN_GESTURE_EMBLEM_COUNT_THREE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_THREE";
import { HUMAN_GESTURE_EMBLEM_COUNT_TWO } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_TWO";
import { HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS";
import { HUMAN_GESTURE_EMBLEM_DONT_KNOW } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_DONT_KNOW";
import { HUMAN_GESTURE_EMBLEM_FINGER_SNAP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_FINGER_SNAP";
import { HUMAN_GESTURE_EMBLEM_HALT } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_HALT";
import { HUMAN_GESTURE_EMBLEM_HANDS_UP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_HANDS_UP";
import { HUMAN_GESTURE_EMBLEM_OK_SIGN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_OK_SIGN";
import { HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER";
import { HUMAN_GESTURE_EMBLEM_SHAKE_FIST } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_SHAKE_FIST";
import { HUMAN_GESTURE_EMBLEM_THUMBS_DOWN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_THUMBS_DOWN";
import { HUMAN_GESTURE_EMBLEM_THUMBS_UP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_THUMBS_UP";
import { HUMAN_GESTURE_EMBLEM_VICTORY_SIGN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_VICTORY_SIGN";
import { HUMAN_STRIKE_ROUND_KICK } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_ROUND_KICK";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND";
import { HUMAN_TOUCH_EMBLEM_HAND_ON_HEART } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_HAND_ON_HEART";
import { HUMAN_STRIKE_SWITCH_KICK } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_SWITCH_KICK";
import { HUMAN_STRIKE_TEEP } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_TEEP";
import { HUMAN_STRIKE_CROSS } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_CROSS";
import { HUMAN_STRIKE_JAB } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_JAB";
import { HUMAN_STRIKE_LEAD_HOOK } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_LEAD_HOOK";
import { HUMAN_STRIKE_LEAD_UPPERCUT } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_LEAD_UPPERCUT";
import { HUMAN_STRIKE_REAR_HOOK } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_REAR_HOOK";
import { HUMAN_STRIKE_REAR_UPPERCUT } from "../../../../packages/motions/src/internal/staged-motion/footwork/presets/HUMAN_STRIKE_REAR_UPPERCUT";
import { AutoMovieMotionHumanReaction } from "../../../../packages/motions/src/reaction/AutoMovieMotionHumanReaction";
import {
  flinch,
} from "../../../../packages/motions/src/internal/human-reaction/contact-response/flinch";
import {
  give,
} from "../../../../packages/motions/src/internal/human-reaction/contact-response/give";
import {
  preparePerturb,
} from "../../../../packages/motions/src/internal/human-reaction/contact-response/perturb/preparePerturb";
import { prepareSprintStart } from "../../../../packages/motions/src/internal/sprint-start/prepareSprintStart";
import { prepareSurfaceSwim } from "../../../../packages/motions/src/internal/surface-swim/prepareSurfaceSwim";
import { kick } from "../../../../packages/motions/src/internal/striking-actions/kick";
import { useTool } from "../../../../packages/motions/src/internal/tool-use/useTool";
import { wipe } from "../../../../packages/motions/src/internal/tasks/wipe";
import { release } from "../../../../packages/motions/src/internal/throwing/release";
import { template as riseTemplate } from "../../../../packages/motions/src/internal/floor-support/recovery/rise/template";
import { template as climbLadderTemplate } from "../../../../packages/motions/src/internal/action-preparation/climb-ladder/template";
import { template as martialArtTemplate } from "../../../../packages/motions/src/internal/martial-forms/martial-art/template";
import { prepare as crawlPrepare } from "../../../../packages/motions/src/internal/floor-support/crawl/crawl/prepare";

/** Package-defined templates available to the website's serialized action IDs. */
export namespace MotionInventory {
  export interface ISource {
    expression: string;
    public: boolean;
    fixed?: object;
    playing?: string;
  }

  export interface IBinding {
    name: string;
    family: string;
    source: ISource;
    bind(params: object, anchor?: string): IAutoMovieMotionHumanPlaying;
  }

  type RequiredParameter = readonly [
    field: string,
    accepts: (value: unknown) => boolean,
  ];

  const requiredParameters: ReadonlyMap<string, readonly RequiredParameter[]> =
    new Map<string, readonly RequiredParameter[]>([
      [
        "closeStrike",
        [
          ["at", target],
          [
            "technique",
            oneOf<IAutoMovieMotionHumanCloseStrike.Technique>(
              "horizontalElbow",
              "risingElbow",
              "descendingElbow",
              "spinningElbow",
              "spinningBackfist",
              "headbutt",
            ),
          ],
        ],
      ],
      [
        "footStrike",
        [
          ["at", target],
          [
            "technique",
            oneOf<IAutoMovieMotionHumanFootStrike.Technique>(
              "side",
              "back",
              "hook",
              "crescent",
              "axe",
              "stomp",
              "sweep",
            ),
          ],
        ],
      ],
      ["crabWalk", [["to", vector]]],
      ["kiss", [["region", isString], ["partner", isString]]],
      ["pour", [["timing", pourTiming]]],
      [
        "stageProp",
        [
          [
            "beat",
            oneOf<IAutoMovieMotionHumanStageProp["beat"]>(
              "figureEight",
              "overheadCircle",
              "block",
              "yield",
              "boss",
              "rim",
              "offset",
              "linked",
            ),
          ],
          ["prop", isString],
        ],
      ],
      [
        "assistedTransferBody",
        [
          ["from", seat],
          ["to", seat],
          ["clasp", vector],
          ["role", oneOf("helper", "helped")],
          ["partner", isString],
        ],
      ],
    ]);

  function action<P extends object>(
    family: string,
    name: string,
    template: IAutoMovieMotionHumanTemplate<P>,
    expression: string,
    fixed?: Partial<P>,
    playing?: (params: P) => IAutoMovieMotionHumanPlaying<P>,
    playingExpression?: string,
  ): IBinding {
    const required: readonly RequiredParameter[] | undefined =
      requiredParameters.get(name);
    return {
      name,
      family,
      source: {
        expression,
        public: PUBLIC.has(expression.split(".")[0]!),
        ...(fixed === undefined ? {} : { fixed }),
        ...(playingExpression === undefined ? {} : { playing: playingExpression }),
      },
      bind(params: object, anchor?: string): IAutoMovieMotionHumanPlaying {
        const input: Record<string, unknown> = (
          fixed === undefined ? params : { ...params, ...fixed }
        ) as Record<string, unknown>;
        if (required !== undefined)
          for (const [field, accepts] of required)
            if (!accepts(input[field]))
              throw new Error(
                `The ${name} action needs a valid ${field} parameter`,
              );
        const bound: P = input as P;
        return {
          ...(playing === undefined
            ? { template, params: bound }
            : playing(bound)),
          name,
          ...(anchor === undefined ? {} : { anchor }),
        } as unknown as IAutoMovieMotionHumanPlaying;
      },
    };
  }

  function oneOf<T extends string>(...values: T[]): (value: unknown) => boolean {
    const allowed: readonly string[] = values;
    return (value: unknown): boolean =>
      typeof value === "string" && allowed.includes(value);
  }

  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  function isString(value: unknown): boolean {
    return typeof value === "string";
  }

  function vector(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.x === "number" &&
      typeof value.y === "number" &&
      typeof value.z === "number"
    );
  }

  function target(value: unknown): boolean {
    if (!record(value)) return false;
    switch (value.kind) {
      case "person":
        return isString(value.subject) && isString(value.region);
      case "self":
        return isString(value.region);
      case "prop":
        return isString(value.subject) && isString(value.point);
      case "point":
        return (
          vector(value.at) &&
          (value.frame === "world" ||
            value.frame === "performer" ||
            value.frame === "stature")
        );
      case "none":
        return true;
      default:
        return false;
    }
  }

  function seat(value: unknown): boolean {
    return record(value) && isString(value.prop) && isString(value.point);
  }

  function pourTiming(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.approach === "number" &&
      typeof value.tip === "number" &&
      typeof value.flow === "number" &&
      typeof value.right === "number" &&
      typeof value.retreat === "number"
    );
  }

  const PUBLIC: ReadonlySet<string> = new Set([
    "AutoMovieMotionHumanAffordance",
    "AutoMovieMotionHumanEveryday",
    "AutoMovieMotionHumanGait",
    "AutoMovieMotionHumanHandling",
    "AutoMovieMotionHumanStrike",
    "AutoMovieMotionHumanTerrain",
    "AutoMovieMotionHumanTouch",
  ]);

  const actions: IBinding[] = [
    action("actions", "stand", AutoMovieMotionHumanEveryday.stand, "AutoMovieMotionHumanEveryday.stand"),
    action("actions", "walk", AutoMovieMotionHumanGait.walk, "AutoMovieMotionHumanGait.walk"),
    action("actions", "run", AutoMovieMotionHumanGait.run, "AutoMovieMotionHumanGait.run"),
    action("actions", "approach", AutoMovieMotionHumanGait.approach, "AutoMovieMotionHumanGait.approach"),
    action("actions", "look", AutoMovieMotionHumanEveryday.look, "AutoMovieMotionHumanEveryday.look"),
    action("actions", "gesture", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture"),
    action("actions", "kneel", AutoMovieMotionHumanEveryday.kneel, "AutoMovieMotionHumanEveryday.kneel"),
    action("actions", "sit", AutoMovieMotionHumanEveryday.sit, "AutoMovieMotionHumanEveryday.sit"),
    action("actions", "rise", riseTemplate, "rise.template"),
    action("actions", "crouch", AutoMovieMotionHumanEveryday.crouch, "AutoMovieMotionHumanEveryday.crouch"),
    action("actions", "typeText", AutoMovieMotionHumanEveryday.typeText, "AutoMovieMotionHumanEveryday.typeText"),
    action("actions", "rest", rest, "rest"),
    action("stance", "thinking", rest, "rest", HUMAN_STANCE_THINKING),
    action("stance", "shift", prepareSeatedShift, "prepareSeatedShift"),
    action("habit", "rubEyes", prepareRubEyes, "prepareRubEyes"),
    action("habit", "checkWatch", checkWatch, "checkWatch"),
    action("actions", "handToFace", mimedHandToFacePhone, "mimedHandToFacePhone"),
    action("actions", "pickUp", AutoMovieMotionHumanHandling.pickUp, "AutoMovieMotionHumanHandling.pickUp"),
    action("actions", "putDown", AutoMovieMotionHumanHandling.putDown, "AutoMovieMotionHumanHandling.putDown", undefined, AutoMovieMotionHumanHandling.putDownPlaying, "AutoMovieMotionHumanHandling.putDownPlaying"),
    action("actions", "operate", AutoMovieMotionHumanAffordance.operate, "AutoMovieMotionHumanAffordance.operate"),
    action("actions", "touch", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch"),
    action("actions", "kiss", AutoMovieMotionHumanTouch.kiss, "AutoMovieMotionHumanTouch.kiss"),
    action("actions", "highFive", AutoMovieMotionHumanTouch.highFive, "AutoMovieMotionHumanTouch.highFive"),
    action("actions", "punch", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch"),
    action("actions", "guard", AutoMovieMotionHumanStrike.guard, "AutoMovieMotionHumanStrike.guard"),
    action("actions", "knee", AutoMovieMotionHumanStrike.knee, "AutoMovieMotionHumanStrike.knee"),
    action("actions", "footStrike", AutoMovieMotionHumanStrike.footStrike, "AutoMovieMotionHumanStrike.footStrike"),
    action("actions", "closeStrike", AutoMovieMotionHumanStrike.closeStrike, "AutoMovieMotionHumanStrike.closeStrike"),
    action("actions", "climbStairs", AutoMovieMotionHumanTerrain.climbStairs, "AutoMovieMotionHumanTerrain.climbStairs"),
    action("actions", "climbLadder", climbLadderTemplate, "climbLadder.template"),
    action("actions", "athletics", prepareSprintStart, "athletics.template"),
    action("actions", "swim", prepareSurfaceSwim, "prepareSurfaceSwim"),
    action("actions", "martialArt", martialArtTemplate, "martialArt.template"),
    action("actions", "dress", dress, "dress"),
    action("actions", "carry", carry, "carry"),
    action("actions", "kick", kick, "kick"),
    action("actions", "release", release, "release"),
    action("actions", "step", AutoMovieMotionHumanStrike.step, "AutoMovieMotionHumanStrike.step"),
    action("actions", "useTool", useTool, "useTool"),
    action("actions", "wipe", wipe, "wipe"),
    action("actions", "flinch", flinch, "flinch"),
    action("actions", "give", give, "give"),
    action("actions", "perturb", preparePerturb, "preparePerturb"),
    action("actions", "knockdown", AutoMovieMotionHumanReaction.knockdown, "AutoMovieMotionHumanReaction.knockdown"),
    action("actions", "lieDown", lieDown, "lieDown"),
    action("actions", "getUp", getUp, "getUp"),
    action("actions", "crawl", crawlPrepare, "crawl.prepare"),
    action("upperGesture", "headTilt", AutoMovieMotionHumanEveryday.headTilt, "AutoMovieMotionHumanEveryday.headTilt"),
    action("upperGesture", "gestureWave", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "wave" }),
    action("upperGesture", "gestureBeckon", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "beckon" }),
    action("upperGesture", "gestureBow", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "bow" }),
    action("upperGesture", "gestureCheer", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "cheer" }),
    action("upperGesture", "gestureClap", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "clap" }),
    action("upperGesture", "gestureNod", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "nod" }),
    action("upperGesture", "gesturePalmsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "palmsUp" }),
    action("upperGesture", "gestureChinLift", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "chinLift" }),
    action("upperGesture", "gestureRubHands", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "rubHands" }),
    action("upperGesture", "gestureStopPalm", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm" }),
    action("swim", "frontCrawl", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "frontCrawl" }),
    action("swim", "backstroke", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "backstroke" }),
    action("swim", "breaststroke", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "breaststroke" }),
    action("swim", "floating", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "float" }),
    action("swim", "treadWater", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "treadWater" }),
    action("swim", "dogPaddle", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "dogPaddle" }),
    action("swim", "falter", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "falter" }),
    action("athletics", "sprintStart", prepareSprintStart, "athletics.template"),
    action("martialArt", "karatePunches", martialArtTemplate, "martialArt.template", { kind: "chokuZuki" }),
    action("emblem", "airQuotes", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_AIR_QUOTES),
    action("emblem", "comeHere", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COME_HERE),
    action("emblem", "countFive", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_FIVE),
    action("emblem", "countFour", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_FOUR),
    action("emblem", "countOne", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_ONE),
    action("emblem", "countThree", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_THREE),
    action("emblem", "countTwo", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_TWO),
    action("emblem", "crossedFingers", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS),
    action("emblem", "dontKnow", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_DONT_KNOW),
    action("emblem", "fingerSnap", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_FINGER_SNAP),
    action("emblem", "halt", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_HALT),
    action("emblem", "handsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_HANDS_UP),
    action("emblem", "okSign", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_OK_SIGN),
    action("emblem", "palmsTogether", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER),
    action("emblem", "shakeFist", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_SHAKE_FIST),
    action("emblem", "thumbsDown", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_THUMBS_DOWN),
    action("emblem", "thumbsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_THUMBS_UP),
    action("emblem", "victorySign", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_VICTORY_SIGN),
    action("emblem", "handOnHeart", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_HAND_ON_HEART),
    action("emblem", "blownKiss", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_BLOWN_KISS),
    action("emblem", "blownKissSend", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND),
    action("gait", "trudge", AutoMovieMotionHumanGait.trudge, "AutoMovieMotionHumanGait.trudge"),
    action("strike", "roundKick", kick, "kick", HUMAN_STRIKE_ROUND_KICK),
    action("strike", "switchKick", kick, "kick", HUMAN_STRIKE_SWITCH_KICK),
    action("strike", "teep", kick, "kick", HUMAN_STRIKE_TEEP),
    action("stance", "shiftStandingWeight", AutoMovieMotionHumanEveryday.shiftStandingWeight, "AutoMovieMotionHumanEveryday.shiftStandingWeight"),
    action("strike", "jab", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_JAB),
    action("strike", "cross", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_CROSS),
    action("strike", "leadHook", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_LEAD_HOOK),
    action("strike", "rearHook", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_REAR_HOOK),
    action("strike", "leadUppercut", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_LEAD_UPPERCUT),
    action("strike", "rearUppercut", AutoMovieMotionHumanStrike.punch, "AutoMovieMotionHumanStrike.punch", HUMAN_STRIKE_REAR_UPPERCUT),
    action("social", "whisper", humanSocialWhisper, "HumanSocial.whisper"),
    action("social", "cheekKiss", humanSocialCheekKiss, "HumanSocial.cheekKiss"),
    action("social", "foreheadKiss", humanSocialForeheadKiss, "HumanSocial.foreheadKiss"),
    action("social", "shoulderPat", humanSocialShoulderPat, "HumanSocial.shoulderPat"),
    action("social", "comfort", humanSocialComfort, "HumanSocial.comfort"),
    action("social", "fistBump", humanSocialFistBump, "HumanSocial.fistBump"),
    action("social", "lowFive", humanSocialLowFive, "HumanSocial.lowFive"),
    action("social", "pinkyPromise", humanSocialPinkyPromise, "HumanSocial.pinkyPromise"),
    action("social", "firmPress", humanSocialFirmPress, "HumanSocial.firmPress"),
    action("social", "flickOff", humanSocialFlickOff, "HumanSocial.flickOff"),
    action("floor", "roll", AutoMovieMotionHumanFloor.roll, "AutoMovieMotionHumanFloor.roll"),
    action("floor", "crabWalk", AutoMovieMotionHumanFloor.crabWalk, "AutoMovieMotionHumanFloor.crabWalk"),
    action("floor", "lieOnSurface", AutoMovieMotionHumanFloor.lieOnSurface, "AutoMovieMotionHumanFloor.lieOnSurface"),
    action("floor", "turnOver", turnOver, "turnOver"),
    action("floor", "logRoll", logRoll, "logRoll"),
    action("wardrobe", "wardrobe", wardrobe, "wardrobe"),
    action("wardrobe", "dressHat", dress, "dress", { item: "hat" }),
    action("wardrobe", "tipHat", tipHat, "tipHat"),
    action("wardrobe", "slipRing", slipRing, "slipRing"),
    action("wardrobe", "presentHand", presentHand, "presentHand"),
    action("wardrobe", "dressPartner", dressPartner, "dressPartner"),
    action("wardrobe", "coatPartner", coatPartner, "coatPartner"),
    action("wardrobe", "bindPartner", bindPartner, "bindPartner"),
    action("affordance", "openDoor", humanTravelLeafOpenDoor, "HumanTravelLeaf.openDoor"),
    action("affordance", "pour", pour, "pour"),
    action("affordance", "takeFromCarrier", HumanCarrierCustody, "HumanCarrierCustody"),
    action<IAutoMovieMotionHumanBikeTransfer>("ride", "bikeTransfer", (context) => prepareMobilityPlan(context, HumanBikeTransfer), "HumanBikeTransfer"),
    action<IAutoMovieMotionHumanRide.IParams>("ride", "ride", (context) => prepareMobilityPlan(context, humanRideRide), "humanRideRide"),
    action("handling", "putDownAperture", AutoMovieMotionHumanHandling.putDown, "AutoMovieMotionHumanHandling.putDown", undefined, AutoMovieMotionHumanHandling.putDownPlaying, "AutoMovieMotionHumanHandling.putDownPlaying"),
    action("handling", "fasten", AutoMovieMotionHumanHandling.fasten, "AutoMovieMotionHumanHandling.fasten"),
    action("handling", "play", AutoMovieMotionHumanHandling.play, "AutoMovieMotionHumanHandling.play"),
    action("handling", "carryHang", carryHang, "carryHang"),
    action("handling", "regrasp", regrasp, "regrasp"),
    action("weaponFirearm", "drawFirearm", humanWeaponFirearmDraw, "HumanWeaponFirearm.draw"),
    action("weaponFirearm", "holsterFirearm", humanWeaponFirearmHolster, "HumanWeaponFirearm.holster"),
    action("stageFight", "stageProp", HumanStageProp, "HumanStageProp"),
    action("stageFight", "enGarde", AutoMovieMotionHumanStrike.enGarde, "AutoMovieMotionHumanStrike.enGarde"),
    action("stageFight", "parry", AutoMovieMotionHumanStrike.parry, "AutoMovieMotionHumanStrike.parry"),
    action("stageFight", "cut", AutoMovieMotionHumanStrike.cut, "AutoMovieMotionHumanStrike.cut"),
    action("stageFight", "lunge", AutoMovieMotionHumanStrike.lunge, "AutoMovieMotionHumanStrike.lunge"),
    action("stageFight", "bind", AutoMovieMotionHumanStrike.bind, "AutoMovieMotionHumanStrike.bind"),
    action("stageFight", "riposte", AutoMovieMotionHumanStrike.riposte, "AutoMovieMotionHumanStrike.riposte"),
    action("stageFight", "taken", AutoMovieMotionHumanStrike.taken, "AutoMovieMotionHumanStrike.taken"),
    action("support", "borne", humanCarriedBorne, "HumanCarried.borne"),
    action("support", "bearing", humanCarriedBearing, "HumanCarried.bearing"),
    action("support", "assistedTransferBody", prepareAssistedTransferRole, "HumanAssistedTransfer.plan"),
    action("support", "holdHandles", HumanHoldHandles, "HumanHoldHandles"),
  ];
  export const templates: ReadonlyMap<string, IBinding> = new Map(
    actions.map((binding): [string, IBinding] => [binding.name, binding]),
  );

  export const mutuals = {
    hug,
    shoulderClasp,
    fistBump: humanSocialBump,
    toast: humanSocialToast,
    toastOfFour: humanSocialToastOfFour,
    rockPaperScissors: humanSocialRockPaperScissors,
    armWrestle: humanSocialArmWrestle,
    thumbWrestle: humanSocialThumbWrestle,
    grappling: humanCoupledGrappling,
    carry: humanCoupledCarry,
    helpUp: humanCoupledHelpUp,
    supportWalk: humanCoupledSupportWalk,
    assistedTransfer: assistedTransferMutual,
  };

  export interface IMutualBinding {
    record: IAutoMovieMotionHumanMutual;
    actions: readonly string[];
  }

  // The role selectors' action names let scene admission report a missing
  // template without running a selector on unresolved or invalid parameters.
  const mutualActions: { [K in keyof typeof mutuals]: readonly string[] } = {
    hug: ["touch"],
    shoulderClasp: ["touch"],
    fistBump: ["fistBump"],
    toast: ["fistBump"],
    toastOfFour: ["fistBump"],
    rockPaperScissors: ["shakeFist"],
    armWrestle: ["armWrestle"],
    thumbWrestle: ["handshake"],
    grappling: ["grapple"],
    carry: ["bearing", "borne"],
    helpUp: ["support"],
    supportWalk: ["bearing", "borne"],
    assistedTransfer: ["assistedTransferBody"],
  };

  const joined: ReadonlyMap<string, IMutualBinding> = new Map(
    Object.entries(mutuals).map(([name, record]): [string, IMutualBinding] => [
      name,
      {
        record: record as IAutoMovieMotionHumanMutual,
        actions: mutualActions[name as keyof typeof mutuals],
      },
    ]),
  );

  export function mutual(name: string): IMutualBinding | undefined {
    return joined.get(name);
  }

  export function aidTrack(
    placement: IAutoMovieMotionHumanObject.IPlacement,
    params: IAutoMovieMotionHumanAidWalk,
  ): (t: number) => IAutoMovieRigidTransform {
    return HumanAidWalk.track(AutoMovieMotionHumanObject.prepareFrame()(placement), params);
  }

  export function missingAction(name: string): string {
    return name === "aidWalk"
      ? 'a prepared "aidWalk" template in @automovie/motions for a braced aid step and shared aid trajectory and grip'
      : `a prepared template for "${name}" in @automovie/motions`;
  }
}
