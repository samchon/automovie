import type {
  IAutoMovieMotionHumanLexiconRow,
  IAutoMovieMotionHumanRegistration,
} from "@automovie/interface";

import { HUMAN_ACROBATICS_ROUND_OFF_LEFT } from "./presets/HUMAN_ACROBATICS_ROUND_OFF_LEFT";
import { HUMAN_ACROBATICS_ROUND_OFF_RIGHT } from "./presets/HUMAN_ACROBATICS_ROUND_OFF_RIGHT";
import { HUMAN_ARCHERY_PRESENT_BOW } from "./presets/HUMAN_ARCHERY_PRESENT_BOW";
import { HUMAN_ARCHERY_THROW_JAVELIN } from "./presets/HUMAN_ARCHERY_THROW_JAVELIN";
import { HUMAN_ARCHERY_THROW_KNIFE } from "./presets/HUMAN_ARCHERY_THROW_KNIFE";
import { HUMAN_BLADE_ADVANCE } from "./presets/HUMAN_BLADE_ADVANCE";
import { HUMAN_BLADE_BEAT } from "./presets/HUMAN_BLADE_BEAT";
import { HUMAN_BLADE_BIND } from "./presets/HUMAN_BLADE_BIND";
import { HUMAN_BLADE_CLUB_STRIKE } from "./presets/HUMAN_BLADE_CLUB_STRIKE";
import { HUMAN_BLADE_CLUB_SWING } from "./presets/HUMAN_BLADE_CLUB_SWING";
import { HUMAN_BLADE_FEINT } from "./presets/HUMAN_BLADE_FEINT";
import { HUMAN_BLADE_RELOAD } from "./presets/HUMAN_BLADE_RELOAD";
import { HUMAN_BLADE_RETREAT } from "./presets/HUMAN_BLADE_RETREAT";
import { HUMAN_BLADE_TRAVERSE } from "./presets/HUMAN_BLADE_TRAVERSE";
import { HUMAN_BLADE_VOID_STEP } from "./presets/HUMAN_BLADE_VOID_STEP";
import { HUMAN_BOWLING_DELIVERY } from "./presets/HUMAN_BOWLING_DELIVERY";
import { HUMAN_DEFENCE_CHECK_KICK } from "./presets/HUMAN_DEFENCE_CHECK_KICK";
import { HUMAN_DEFENCE_COVER } from "./presets/HUMAN_DEFENCE_COVER";
import { HUMAN_DEFENCE_ELBOW_BLOCK } from "./presets/HUMAN_DEFENCE_ELBOW_BLOCK";
import { HUMAN_DEFENCE_HAND_PARRY } from "./presets/HUMAN_DEFENCE_HAND_PARRY";
import { HUMAN_DEFENCE_HIGH_BLOCK } from "./presets/HUMAN_DEFENCE_HIGH_BLOCK";
import { HUMAN_DEFENCE_ROLL_UNDER } from "./presets/HUMAN_DEFENCE_ROLL_UNDER";
import { HUMAN_DEFENCE_SLIP } from "./presets/HUMAN_DEFENCE_SLIP";
import { HUMAN_DEFENCE_SWAY_BACK } from "./presets/HUMAN_DEFENCE_SWAY_BACK";
import { HUMAN_FALL_GOALKEEPER_DIVE_LEFT } from "./presets/HUMAN_FALL_GOALKEEPER_DIVE_LEFT";
import { HUMAN_FALL_GOALKEEPER_DIVE_RIGHT } from "./presets/HUMAN_FALL_GOALKEEPER_DIVE_RIGHT";
import { HUMAN_FIREARM_DRAW } from "./presets/HUMAN_FIREARM_DRAW";
import { HUMAN_FIREARM_REACH_HOLSTER } from "./presets/HUMAN_FIREARM_REACH_HOLSTER";
import { HUMAN_FIREARM_SURRENDER } from "./presets/HUMAN_FIREARM_SURRENDER";
import { HUMAN_FLOOR_LIE_STILL } from "./presets/HUMAN_FLOOR_LIE_STILL";
import { HUMAN_FLOOR_SIT_CROSS_LEGGED } from "./presets/HUMAN_FLOOR_SIT_CROSS_LEGGED";
import { HUMAN_FLOOR_SIT_ON_FLOOR } from "./presets/HUMAN_FLOOR_SIT_ON_FLOOR";
import { HUMAN_FLOOR_SIT_SIDEWAYS } from "./presets/HUMAN_FLOOR_SIT_SIDEWAYS";
import { HUMAN_GAIT_CONFRONT } from "../../compose/locomotion/HUMAN_GAIT_CONFRONT";
import { HUMAN_GAIT_ESCORT } from "../../compose/locomotion/HUMAN_GAIT_ESCORT";
import { HUMAN_GAIT_FOLLOW } from "../../compose/locomotion/HUMAN_GAIT_FOLLOW";
import { HUMAN_GAIT_HURRY } from "../../compose/locomotion/HUMAN_GAIT_HURRY";
import { HUMAN_GAIT_STROLL } from "../../compose/locomotion/HUMAN_GAIT_STROLL";
import { HUMAN_GAIT_SWAGGER } from "../../compose/locomotion/HUMAN_GAIT_SWAGGER";
import { HUMAN_GAIT_TRUDGE } from "../../compose/locomotion/HUMAN_GAIT_TRUDGE";
import { HUMAN_GESTURE_BECKON } from "./presets/HUMAN_GESTURE_BECKON";
import { HUMAN_GESTURE_BOW } from "./presets/HUMAN_GESTURE_BOW";
import { HUMAN_GESTURE_CHEER } from "./presets/HUMAN_GESTURE_CHEER";
import { HUMAN_GESTURE_CHIN_LIFT } from "./presets/HUMAN_GESTURE_CHIN_LIFT";
import { HUMAN_GESTURE_CLAP } from "./presets/HUMAN_GESTURE_CLAP";
import { HUMAN_GESTURE_EMBLEM_AIR_QUOTES } from "./presets/HUMAN_GESTURE_EMBLEM_AIR_QUOTES";
import { HUMAN_GESTURE_EMBLEM_COME_HERE } from "./presets/HUMAN_GESTURE_EMBLEM_COME_HERE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FIVE } from "./presets/HUMAN_GESTURE_EMBLEM_COUNT_FIVE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FOUR } from "./presets/HUMAN_GESTURE_EMBLEM_COUNT_FOUR";
import { HUMAN_GESTURE_EMBLEM_COUNT_ONE } from "./presets/HUMAN_GESTURE_EMBLEM_COUNT_ONE";
import { HUMAN_GESTURE_EMBLEM_COUNT_THREE } from "./presets/HUMAN_GESTURE_EMBLEM_COUNT_THREE";
import { HUMAN_GESTURE_EMBLEM_COUNT_TWO } from "./presets/HUMAN_GESTURE_EMBLEM_COUNT_TWO";
import { HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS } from "./presets/HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS";
import { HUMAN_GESTURE_EMBLEM_DONT_KNOW } from "./presets/HUMAN_GESTURE_EMBLEM_DONT_KNOW";
import { HUMAN_GESTURE_EMBLEM_FINGER_SNAP } from "./presets/HUMAN_GESTURE_EMBLEM_FINGER_SNAP";
import { HUMAN_GESTURE_EMBLEM_HALT } from "./presets/HUMAN_GESTURE_EMBLEM_HALT";
import { HUMAN_GESTURE_EMBLEM_HANDS_UP } from "./presets/HUMAN_GESTURE_EMBLEM_HANDS_UP";
import { HUMAN_GESTURE_EMBLEM_OK_SIGN } from "./presets/HUMAN_GESTURE_EMBLEM_OK_SIGN";
import { HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER } from "./presets/HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER";
import { HUMAN_GESTURE_EMBLEM_SHAKE_FIST } from "./presets/HUMAN_GESTURE_EMBLEM_SHAKE_FIST";
import { HUMAN_GESTURE_EMBLEM_THUMBS_DOWN } from "./presets/HUMAN_GESTURE_EMBLEM_THUMBS_DOWN";
import { HUMAN_GESTURE_EMBLEM_THUMBS_UP } from "./presets/HUMAN_GESTURE_EMBLEM_THUMBS_UP";
import { HUMAN_GESTURE_EMBLEM_VICTORY_SIGN } from "./presets/HUMAN_GESTURE_EMBLEM_VICTORY_SIGN";
import { HUMAN_GESTURE_NOD } from "./presets/HUMAN_GESTURE_NOD";
import { HUMAN_GESTURE_PALMS_TOGETHER } from "./presets/HUMAN_GESTURE_PALMS_TOGETHER";
import { HUMAN_GESTURE_PALMS_UP } from "./presets/HUMAN_GESTURE_PALMS_UP";
import { HUMAN_GESTURE_PHRASE_ARM_AT_SIDE } from "./presets/HUMAN_GESTURE_PHRASE_ARM_AT_SIDE";
import { HUMAN_GESTURE_PHRASE_BECKON_HAND } from "./presets/HUMAN_GESTURE_PHRASE_BECKON_HAND";
import { HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND } from "./presets/HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND";
import { HUMAN_GESTURE_PHRASE_CHEER_HANDS } from "./presets/HUMAN_GESTURE_PHRASE_CHEER_HANDS";
import { HUMAN_GESTURE_PHRASE_CHIN_ON_FIST } from "./presets/HUMAN_GESTURE_PHRASE_CHIN_ON_FIST";
import { HUMAN_GESTURE_PHRASE_CLAP_HANDS } from "./presets/HUMAN_GESTURE_PHRASE_CLAP_HANDS";
import { HUMAN_GESTURE_PHRASE_DRINK_FROM } from "./presets/HUMAN_GESTURE_PHRASE_DRINK_FROM";
import { HUMAN_GESTURE_PHRASE_EAT_WITH } from "./presets/HUMAN_GESTURE_PHRASE_EAT_WITH";
import { HUMAN_GESTURE_PHRASE_FOLD_ARMS } from "./presets/HUMAN_GESTURE_PHRASE_FOLD_ARMS";
import { HUMAN_GESTURE_PHRASE_GLASSES_UP } from "./presets/HUMAN_GESTURE_PHRASE_GLASSES_UP";
import { HUMAN_GESTURE_PHRASE_HAIR_COMBING } from "./presets/HUMAN_GESTURE_PHRASE_HAIR_COMBING";
import { HUMAN_GESTURE_PHRASE_HAMMER_STROKES } from "./presets/HUMAN_GESTURE_PHRASE_HAMMER_STROKES";
import { HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND } from "./presets/HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND";
import { HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT } from "./presets/HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT";
import { HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD } from "./presets/HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD";
import { HUMAN_GESTURE_PHRASE_HAND_IN_POCKET } from "./presets/HUMAN_GESTURE_PHRASE_HAND_IN_POCKET";
import { HUMAN_GESTURE_PHRASE_HAND_ON_HIP } from "./presets/HUMAN_GESTURE_PHRASE_HAND_ON_HIP";
import { HUMAN_GESTURE_PHRASE_HAT_ON_HEAD } from "./presets/HUMAN_GESTURE_PHRASE_HAT_ON_HEAD";
import { HUMAN_GESTURE_PHRASE_HEAD_SCRATCH } from "./presets/HUMAN_GESTURE_PHRASE_HEAD_SCRATCH";
import { HUMAN_GESTURE_PHRASE_HOLD_ON } from "./presets/HUMAN_GESTURE_PHRASE_HOLD_ON";
import { HUMAN_GESTURE_PHRASE_PALM_UP } from "./presets/HUMAN_GESTURE_PHRASE_PALM_UP";
import { HUMAN_GESTURE_PHRASE_PAT_ON } from "./presets/HUMAN_GESTURE_PHRASE_PAT_ON";
import { HUMAN_GESTURE_PHRASE_PHONE_TO_EAR } from "./presets/HUMAN_GESTURE_PHRASE_PHONE_TO_EAR";
import { HUMAN_GESTURE_PHRASE_POINT_AT } from "./presets/HUMAN_GESTURE_PHRASE_POINT_AT";
import { HUMAN_GESTURE_PHRASE_PRESS_ON } from "./presets/HUMAN_GESTURE_PHRASE_PRESS_ON";
import { HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH } from "./presets/HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH";
import { HUMAN_GESTURE_PHRASE_RUB_ON } from "./presets/HUMAN_GESTURE_PHRASE_RUB_ON";
import { HUMAN_GESTURE_PHRASE_RUB_PALMS } from "./presets/HUMAN_GESTURE_PHRASE_RUB_PALMS";
import { HUMAN_GESTURE_PHRASE_SAW_STROKES } from "./presets/HUMAN_GESTURE_PHRASE_SAW_STROKES";
import { HUMAN_GESTURE_PHRASE_SCRATCH_ON } from "./presets/HUMAN_GESTURE_PHRASE_SCRATCH_ON";
import { HUMAN_GESTURE_PHRASE_SQUEEZE_ON } from "./presets/HUMAN_GESTURE_PHRASE_SQUEEZE_ON";
import { HUMAN_GESTURE_PHRASE_STIR_STROKES } from "./presets/HUMAN_GESTURE_PHRASE_STIR_STROKES";
import { HUMAN_GESTURE_PHRASE_STOP_HAND } from "./presets/HUMAN_GESTURE_PHRASE_STOP_HAND";
import { HUMAN_GESTURE_PHRASE_STROKE_DOWN } from "./presets/HUMAN_GESTURE_PHRASE_STROKE_DOWN";
import { HUMAN_GESTURE_PHRASE_TAP_ON } from "./presets/HUMAN_GESTURE_PHRASE_TAP_ON";
import { HUMAN_GESTURE_PHRASE_TEETH_BRUSHING } from "./presets/HUMAN_GESTURE_PHRASE_TEETH_BRUSHING";
import { HUMAN_GESTURE_PHRASE_WAVE_HAND } from "./presets/HUMAN_GESTURE_PHRASE_WAVE_HAND";
import { HUMAN_GESTURE_PHRASE_WIPE_ACROSS } from "./presets/HUMAN_GESTURE_PHRASE_WIPE_ACROSS";
import { HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS } from "./presets/HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS";
import { HUMAN_GESTURE_POINT } from "./presets/HUMAN_GESTURE_POINT";
import { HUMAN_GESTURE_PUSH_GLASSES } from "./presets/HUMAN_GESTURE_PUSH_GLASSES";
import { HUMAN_GESTURE_RAISE_HAND } from "./presets/HUMAN_GESTURE_RAISE_HAND";
import { HUMAN_GESTURE_RUB_HANDS } from "./presets/HUMAN_GESTURE_RUB_HANDS";
import { HUMAN_GESTURE_SCRATCH_HEAD } from "./presets/HUMAN_GESTURE_SCRATCH_HEAD";
import { HUMAN_GESTURE_SHAKE_HEAD } from "./presets/HUMAN_GESTURE_SHAKE_HEAD";
import { HUMAN_GESTURE_SHRUG } from "./presets/HUMAN_GESTURE_SHRUG";
import { HUMAN_GESTURE_SLUMP } from "./presets/HUMAN_GESTURE_SLUMP";
import { HUMAN_GESTURE_SQUARE_SHOULDERS } from "./presets/HUMAN_GESTURE_SQUARE_SHOULDERS";
import { HUMAN_GESTURE_STOP_PALM } from "./presets/HUMAN_GESTURE_STOP_PALM";
import { HUMAN_GESTURE_THUMBS_DOWN } from "./presets/HUMAN_GESTURE_THUMBS_DOWN";
import { HUMAN_GESTURE_TOUCH_FACE } from "./presets/HUMAN_GESTURE_TOUCH_FACE";
import { HUMAN_GESTURE_WAVE } from "./presets/HUMAN_GESTURE_WAVE";
import { HUMAN_GRAPPLE_JUDO_GRIP } from "./presets/HUMAN_GRAPPLE_JUDO_GRIP";
import { HUMAN_HAND_TO_BODY_TUCK_HAIR } from "./presets/HUMAN_HAND_TO_BODY_TUCK_HAIR";
import { HUMAN_LABOUR_HAMMER } from "./presets/HUMAN_LABOUR_HAMMER";
import { HUMAN_LABOUR_HAUL } from "./presets/HUMAN_LABOUR_HAUL";
import { HUMAN_LABOUR_SCRUB } from "./presets/HUMAN_LABOUR_SCRUB";
import { HUMAN_MILITARY_DRILL_AIM } from "./presets/HUMAN_MILITARY_DRILL_AIM";
import { HUMAN_MILITARY_DRILL_BITE_CARTRIDGE } from "./presets/HUMAN_MILITARY_DRILL_BITE_CARTRIDGE";
import { HUMAN_MILITARY_DRILL_COVER_VENT } from "./presets/HUMAN_MILITARY_DRILL_COVER_VENT";
import { HUMAN_MILITARY_DRILL_FRONT_KICK } from "./presets/HUMAN_MILITARY_DRILL_FRONT_KICK";
import { HUMAN_MILITARY_DRILL_HOOK } from "./presets/HUMAN_MILITARY_DRILL_HOOK";
import { HUMAN_MILITARY_DRILL_SEIZE } from "./presets/HUMAN_MILITARY_DRILL_SEIZE";
import { HUMAN_MILITARY_DRILL_SHOULDER_ARMS } from "./presets/HUMAN_MILITARY_DRILL_SHOULDER_ARMS";
import { HUMAN_MILITARY_DRILL_TAKE_FIRELOCK } from "./presets/HUMAN_MILITARY_DRILL_TAKE_FIRELOCK";
import { HUMAN_MILITARY_DRILL_UPPERCUT } from "./presets/HUMAN_MILITARY_DRILL_UPPERCUT";
import { HUMAN_SEAT_KNEEL_BRIEFLY } from "./presets/HUMAN_SEAT_KNEEL_BRIEFLY";
import { HUMAN_SEAT_KNEEL_SIT } from "./presets/HUMAN_SEAT_KNEEL_SIT";
import { HUMAN_SEAT_TAKE_A_KNEE } from "./presets/HUMAN_SEAT_TAKE_A_KNEE";
import { HUMAN_STAGE_FIGHT_BACKHAND } from "./presets/HUMAN_STAGE_FIGHT_BACKHAND";
import { HUMAN_STAGE_FIGHT_CHOKE } from "./presets/HUMAN_STAGE_FIGHT_CHOKE";
import { HUMAN_STAGE_FIGHT_DIVE_FOR_COVER } from "./presets/HUMAN_STAGE_FIGHT_DIVE_FOR_COVER";
import { HUMAN_STAGE_FIGHT_DODGE } from "./presets/HUMAN_STAGE_FIGHT_DODGE";
import { HUMAN_STAGE_FIGHT_DUCK } from "./presets/HUMAN_STAGE_FIGHT_DUCK";
import { HUMAN_STAGE_FIGHT_ESQUIVA } from "./presets/HUMAN_STAGE_FIGHT_ESQUIVA";
import { HUMAN_STAGE_FIGHT_GRAB } from "./presets/HUMAN_STAGE_FIGHT_GRAB";
import { HUMAN_STAGE_FIGHT_GRABBED } from "./presets/HUMAN_STAGE_FIGHT_GRABBED";
import { HUMAN_STAGE_FIGHT_HAIR_PULL } from "./presets/HUMAN_STAGE_FIGHT_HAIR_PULL";
import { HUMAN_STAGE_FIGHT_HEADLOCK } from "./presets/HUMAN_STAGE_FIGHT_HEADLOCK";
import { HUMAN_STAGE_FIGHT_LEAN_BACK } from "./presets/HUMAN_STAGE_FIGHT_LEAN_BACK";
import { HUMAN_STAGE_FIGHT_POKE } from "./presets/HUMAN_STAGE_FIGHT_POKE";
import { HUMAN_STAGE_FIGHT_PUSHED } from "./presets/HUMAN_STAGE_FIGHT_PUSHED";
import { HUMAN_STAGE_FIGHT_RESTRAIN } from "./presets/HUMAN_STAGE_FIGHT_RESTRAIN";
import { HUMAN_STAGE_FIGHT_SHOVE } from "./presets/HUMAN_STAGE_FIGHT_SHOVE";
import { HUMAN_STAGE_FIGHT_SHOVED } from "./presets/HUMAN_STAGE_FIGHT_SHOVED";
import { HUMAN_STAGE_FIGHT_SLAP } from "./presets/HUMAN_STAGE_FIGHT_SLAP";
import { HUMAN_STAGE_FIGHT_SLAPPED } from "./presets/HUMAN_STAGE_FIGHT_SLAPPED";
import { HUMAN_STAGE_FIGHT_STAGE_HEADBUTT } from "./presets/HUMAN_STAGE_FIGHT_STAGE_HEADBUTT";
import { HUMAN_STAGE_FIGHT_STAGE_PALM_STRIKE } from "./presets/HUMAN_STAGE_FIGHT_STAGE_PALM_STRIKE";
import { HUMAN_STAGE_FIGHT_STAGE_SLAP } from "./presets/HUMAN_STAGE_FIGHT_STAGE_SLAP";
import { HUMAN_STAGE_FIGHT_STRUGGLE } from "./presets/HUMAN_STAGE_FIGHT_STRUGGLE";
import { HUMAN_STANCE_ARMS_CROSSED } from "./presets/HUMAN_STANCE_ARMS_CROSSED";
import { HUMAN_STANCE_CHIN_REST } from "./presets/HUMAN_STANCE_CHIN_REST";
import { HUMAN_STANCE_ELBOW_SUPPORT } from "./presets/HUMAN_STANCE_ELBOW_SUPPORT";
import { HUMAN_STANCE_HANDS_BEHIND_HEAD } from "./presets/HUMAN_STANCE_HANDS_BEHIND_HEAD";
import { HUMAN_STANCE_HANDS_CLASPED } from "./presets/HUMAN_STANCE_HANDS_CLASPED";
import { HUMAN_STANCE_HANDS_IN_POCKETS } from "./presets/HUMAN_STANCE_HANDS_IN_POCKETS";
import { HUMAN_STANCE_HANDS_ON_HIPS } from "./presets/HUMAN_STANCE_HANDS_ON_HIPS";
import { HUMAN_STANCE_MOUNTAIN_POSE } from "./presets/HUMAN_STANCE_MOUNTAIN_POSE";
import { HUMAN_STANCE_PARADE_REST } from "./presets/HUMAN_STANCE_PARADE_REST";
import { HUMAN_STANCE_REST_SIDE } from "./presets/HUMAN_STANCE_REST_SIDE";
import { HUMAN_STANCE_SQUAT_SIT } from "./presets/HUMAN_STANCE_SQUAT_SIT";
import { HUMAN_STANCE_TAKE_COVER } from "./presets/HUMAN_STANCE_TAKE_COVER";
import { HUMAN_STANCE_THINKING } from "./presets/HUMAN_STANCE_THINKING";
import { HUMAN_STRIKE_ARMADA } from "./presets/HUMAN_STRIKE_ARMADA";
import { HUMAN_STRIKE_AXE_KICK } from "./presets/HUMAN_STRIKE_AXE_KICK";
import { HUMAN_STRIKE_BACKFIST } from "./presets/HUMAN_STRIKE_BACKFIST";
import { HUMAN_STRIKE_BACK_KICK } from "./presets/HUMAN_STRIKE_BACK_KICK";
import { HUMAN_STRIKE_CHAIN_PUNCH } from "./presets/HUMAN_STRIKE_CHAIN_PUNCH";
import { HUMAN_STRIKE_CRESCENT_KICK } from "./presets/HUMAN_STRIKE_CRESCENT_KICK";
import { HUMAN_STRIKE_CROSS } from "./presets/HUMAN_STRIKE_CROSS";
import { HUMAN_STRIKE_DESCENDING_ELBOW } from "./presets/HUMAN_STRIKE_DESCENDING_ELBOW";
import { HUMAN_STRIKE_HAMMERFIST } from "./presets/HUMAN_STRIKE_HAMMERFIST";
import { HUMAN_STRIKE_HEADBUTT } from "./presets/HUMAN_STRIKE_HEADBUTT";
import { HUMAN_STRIKE_HOOK_KICK } from "./presets/HUMAN_STRIKE_HOOK_KICK";
import { HUMAN_STRIKE_HORIZONTAL_ELBOW } from "./presets/HUMAN_STRIKE_HORIZONTAL_ELBOW";
import { HUMAN_STRIKE_JAB } from "./presets/HUMAN_STRIKE_JAB";
import { HUMAN_STRIKE_JUMPING_SIDE_KICK } from "./presets/HUMAN_STRIKE_JUMPING_SIDE_KICK";
import { HUMAN_STRIKE_LEAD_HOOK } from "./presets/HUMAN_STRIKE_LEAD_HOOK";
import { HUMAN_STRIKE_LEAD_KNEE } from "./presets/HUMAN_STRIKE_LEAD_KNEE";
import { HUMAN_STRIKE_LEAD_UPPERCUT } from "./presets/HUMAN_STRIKE_LEAD_UPPERCUT";
import { HUMAN_STRIKE_LEG_SWEEP } from "./presets/HUMAN_STRIKE_LEG_SWEEP";
import { HUMAN_STRIKE_MEIA_LUA_DE_FRENTE } from "./presets/HUMAN_STRIKE_MEIA_LUA_DE_FRENTE";
import { HUMAN_STRIKE_PALM_HEEL } from "./presets/HUMAN_STRIKE_PALM_HEEL";
import { HUMAN_STRIKE_PUSH_KICK } from "./presets/HUMAN_STRIKE_PUSH_KICK";
import { HUMAN_STRIKE_REAR_CHAIN_PUNCH } from "./presets/HUMAN_STRIKE_REAR_CHAIN_PUNCH";
import { HUMAN_STRIKE_REAR_HOOK } from "./presets/HUMAN_STRIKE_REAR_HOOK";
import { HUMAN_STRIKE_REAR_KNEE } from "./presets/HUMAN_STRIKE_REAR_KNEE";
import { HUMAN_STRIKE_REAR_UPPERCUT } from "./presets/HUMAN_STRIKE_REAR_UPPERCUT";
import { HUMAN_STRIKE_RISING_ELBOW } from "./presets/HUMAN_STRIKE_RISING_ELBOW";
import { HUMAN_STRIKE_ROUND_KICK } from "./presets/HUMAN_STRIKE_ROUND_KICK";
import { HUMAN_STRIKE_SIDE_KICK } from "./presets/HUMAN_STRIKE_SIDE_KICK";
import { HUMAN_STRIKE_SPINNING_BACKFIST } from "./presets/HUMAN_STRIKE_SPINNING_BACKFIST";
import { HUMAN_STRIKE_SPINNING_ELBOW } from "./presets/HUMAN_STRIKE_SPINNING_ELBOW";
import { HUMAN_STRIKE_SPINNING_HOOK_KICK } from "./presets/HUMAN_STRIKE_SPINNING_HOOK_KICK";
import { HUMAN_STRIKE_STOMP } from "./presets/HUMAN_STRIKE_STOMP";
import { HUMAN_STRIKE_SWITCH_KICK } from "./presets/HUMAN_STRIKE_SWITCH_KICK";
import { HUMAN_STRIKE_TEEP } from "./presets/HUMAN_STRIKE_TEEP";
import { HUMAN_SUPPORT_SCRAMBLE } from "./presets/HUMAN_SUPPORT_SCRAMBLE";
import { HUMAN_SUPPORT_SLIDE_OFF } from "./presets/HUMAN_SUPPORT_SLIDE_OFF";
import { HUMAN_THROWCATCH_CRICKET_BOWL } from "./presets/HUMAN_THROWCATCH_CRICKET_BOWL";
import { HUMAN_THROWCATCH_GLOVE_CATCH } from "./presets/HUMAN_THROWCATCH_GLOVE_CATCH";
import { HUMAN_THROWCATCH_GRIDIRON_PASS } from "./presets/HUMAN_THROWCATCH_GRIDIRON_PASS";
import { HUMAN_THROWCATCH_GRIDIRON_SNAP } from "./presets/HUMAN_THROWCATCH_GRIDIRON_SNAP";
import { HUMAN_THROWCATCH_KICK_LEFT } from "./presets/HUMAN_THROWCATCH_KICK_LEFT";
import { HUMAN_THROWCATCH_KICK_RIGHT } from "./presets/HUMAN_THROWCATCH_KICK_RIGHT";
import { HUMAN_THROWCATCH_PITCH } from "./presets/HUMAN_THROWCATCH_PITCH";
import { HUMAN_THROWCATCH_PUSH_PASS } from "./presets/HUMAN_THROWCATCH_PUSH_PASS";
import { HUMAN_THROWCATCH_RUGBY_PASS } from "./presets/HUMAN_THROWCATCH_RUGBY_PASS";
import { HUMAN_THROWCATCH_SOFTBALL_WINDMILL } from "./presets/HUMAN_THROWCATCH_SOFTBALL_WINDMILL";
import { HUMAN_THROWCATCH_TWO_HAND_CATCH } from "./presets/HUMAN_THROWCATCH_TWO_HAND_CATCH";
import { HUMAN_THROWCATCH_UNDERARM_PITCH } from "./presets/HUMAN_THROWCATCH_UNDERARM_PITCH";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND } from "./presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND";
import { HUMAN_TOUCH_EMBLEM_COVER_EARS } from "./presets/HUMAN_TOUCH_EMBLEM_COVER_EARS";
import { HUMAN_TOUCH_EMBLEM_COVER_MOUTH } from "./presets/HUMAN_TOUCH_EMBLEM_COVER_MOUTH";
import { HUMAN_TOUCH_EMBLEM_HAND_ON_HEART } from "./presets/HUMAN_TOUCH_EMBLEM_HAND_ON_HEART";
import { HUMAN_TOUCH_EMBLEM_SALUTE } from "./presets/HUMAN_TOUCH_EMBLEM_SALUTE";
import { HUMAN_TOUCH_HOLD } from "./presets/HUMAN_TOUCH_HOLD";
import { HUMAN_TOUCH_PARTNER_DANCE_HOLD } from "./presets/HUMAN_TOUCH_PARTNER_DANCE_HOLD";
import { HUMAN_TOUCH_PAT } from "./presets/HUMAN_TOUCH_PAT";
import { HUMAN_TOUCH_PRESS } from "./presets/HUMAN_TOUCH_PRESS";
import { HUMAN_TOUCH_RUB } from "./presets/HUMAN_TOUCH_RUB";
import { HUMAN_TOUCH_SCRATCH } from "./presets/HUMAN_TOUCH_SCRATCH";
import { HUMAN_TOUCH_SOCIAL_COMFORT } from "./presets/HUMAN_TOUCH_SOCIAL_COMFORT";
import { HUMAN_TOUCH_SOCIAL_FIRM_PRESS } from "./presets/HUMAN_TOUCH_SOCIAL_FIRM_PRESS";
import { HUMAN_TOUCH_SOCIAL_SHOULDER_PAT } from "./presets/HUMAN_TOUCH_SOCIAL_SHOULDER_PAT";
import { HUMAN_TOUCH_SQUEEZE } from "./presets/HUMAN_TOUCH_SQUEEZE";
import { HUMAN_TOUCH_STROKE } from "./presets/HUMAN_TOUCH_STROKE";
import { HUMAN_TOUCH_TAP } from "./presets/HUMAN_TOUCH_TAP";

/**
 * The lexicon: actions named under film, sport and drill vocabulary, each a
 * shipped template under a name of its own with some parameters fixed.
 *
 * A row is data, so the lexicon holds one table, `ROWS`, and one reader,
 * `register`, that turns each row into the registration the grammar runs.
 * A row inherits its template's cuts, yields, balance and refusals; the
 * composition gives the parameters the row leaves open.
 *
 * Modeled on three.js `AnimationClip` and `AnimationAction`: what a motion is
 * stays apart from how one playing of it is configured.
 */
export namespace AutoMovieMotionHumanLexicon {
  /** Every row of the lexicon, by group, in the order the groups list them. */
  export const ROWS: readonly IAutoMovieMotionHumanLexiconRow[] = [
    /*
     * A swing on a bar. Default 3 repetitions of 1.9 s after a 1 s entry;
     * provisional (WorkoutHanging.KINDS).
     */
    {
      group: "sportWorkout",
      name: "barSwing",
      template: "workout",
      fixed: {
          kind: "barSwing",
      },
    },
    /*
     * The military hand salute (US Army TC 3-21.5): the forefinger's end at the
     * right brow, the hand in line with the forearm, the upper arm level.
     */
    {
      group: "emblem",
      name: "salute",
      template: "touch",
      fixed: HUMAN_TOUCH_EMBLEM_SALUTE,
    },
    /*
     * Hush: the forefinger upright across the lips, its middle on them and the
     * palm turned to the other side, so the thumb's side of the finger meets the
     * mouth and the wrist stays near straight (provisional: the hold, the fifth
     * of a hand the tip stands above the lips, and the twentieth of a hand, the
     * finger's half thickness, its axis stands off them).
     */
    {
      group: "emblem",
      name: "hush",
      template: "handToFace",
      fixed: {
          kind: {
            region: "mouth",
            effector: {
              surface: "indexTip",
              shape: "point",
              tool: { fingers: -0.2, thumb: 0.05 },
              facing: "thumb",
              along: "fingers",
            },
            kind: "hold",
            count: 1,
            hold: 1,
            tangent: "up",
            // The lips face down as well as forward, so a finger laid up their
            // slope stood 16.6 to 18.1 degrees off upright; it stands upright.
            level: true,
            head: 0,
            at: "atLips",
          },
      },
    },
    /*
     * Palms together ahead of the chest, as a prayer or a greeting (wai, gassho):
     * the gesture's held meeting of the two palms.
     */
    {
      group: "emblem",
      name: "palmsTogether",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER,
    },
    /*
     * A hand on the heart: the right palm on the left chest.
     */
    {
      group: "emblem",
      name: "handOnHeart",
      template: "touch",
      fixed: HUMAN_TOUCH_EMBLEM_HAND_ON_HEART,
    },
    /*
     * The blown kiss's send, performed after `blownKiss`: the open hand, palm up,
     * swept forward from the lips and held a moment at the shoulder's height,
     * 0.818 of the stature, the forearm and the hand's length, 0.146 and 0.108 of
     * it, ahead of the performer (Drillis and Contini's segment proportions, as
     * Winter's Biomechanics and Motor Control of Human Movement tabulates them),
     * in the performer's own statures so it fits every body.
     */
    {
      group: "emblem",
      name: "blownKissSend",
      template: "touch",
      fixed: HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND,
    },
    /*
     * A blown kiss: the fingertips to the lips, then away (provisional: the
     * outward throw is the retraction). The hand leans half way between upright
     * and level, the fingers pointing up and back at the mouth with the palm
     * toward the chin, so the forearm comes from below.
     */
    {
      group: "emblem",
      name: "blownKiss",
      template: "handToFace",
      fixed: {
          kind: {
            region: "mouth",
            effector: {
              surface: "indexTip",
              shape: "flat",
              facing: { fingers: 1, palm: 1 },
              along: { fingers: 1, palm: -1 },
            },
            kind: "tap",
            count: 1,
            hold: 0.2,
            tangent: "up",
            head: 0,
            at: "atLips",
          },
      },
    },
    /*
     * A facepalm: the palm over the face, the head bowed into it (15 degrees,
     * provisional).
     */
    {
      group: "emblem",
      name: "facepalm",
      template: "handToFace",
      fixed: {
          kind: {
            region: "face",
            effector: { surface: "palm", shape: "flat" },
            kind: "hold",
            count: 1,
            hold: 1.2,
            tangent: "up",
            head: 15,
            at: "atFace",
          },
      },
    },
    /*
     * Both hands raised in surrender.
     */
    {
      group: "emblem",
      name: "handsUp",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_HANDS_UP,
    },
    /*
     * A stop sign: the palm held out.
     */
    {
      group: "emblem",
      name: "halt",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_HALT,
    },
    /*
     * A summons: the beckoning hand.
     */
    {
      group: "emblem",
      name: "comeHere",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COME_HERE,
    },
    /*
     * "I do not know": the shrug with the palms turned up.
     */
    {
      group: "emblem",
      name: "dontKnow",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_DONT_KNOW,
    },
    /*
     * A thumbs up: the fist held out before the shoulder, turned a quarter in its
     * palm's plane and then aimed so the straight thumb itself stands up (it lies
     * about 35 degrees off the knuckle line, so the quarter turn alone left it 42
     * degrees off).
     */
    {
      group: "emblem",
      name: "thumbsUp",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_THUMBS_UP,
    },
    /*
     * A thumbs down: the fist ahead of the shoulder with the forearm turned over
     * and the elbow raised outward, aimed so the straight thumb itself points
     * down.
     */
    {
      group: "emblem",
      name: "thumbsDown",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_THUMBS_DOWN,
    },
    /*
     * The OK sign: the forefinger and thumb in a ring, held out (first pass,
     * provisional attitude).
     */
    {
      group: "emblem",
      name: "okSign",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_OK_SIGN,
    },
    /*
     * The V sign: forefinger and middle finger spread, held out (first pass,
     * provisional attitude).
     */
    {
      group: "emblem",
      name: "victorySign",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_VICTORY_SIGN,
    },
    /*
     * Crossed fingers, held out (first pass, provisional attitude).
     */
    {
      group: "emblem",
      name: "crossedFingers",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS,
    },
    /*
     * Counting one on the fingers, from the forefinger on (one convention;
     * cultures differ).
     */
    {
      group: "emblem",
      name: "countOne",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COUNT_ONE,
    },
    /*
     * Counting two on the fingers.
     */
    {
      group: "emblem",
      name: "countTwo",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COUNT_TWO,
    },
    /*
     * Counting three on the fingers.
     */
    {
      group: "emblem",
      name: "countThree",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COUNT_THREE,
    },
    /*
     * Counting four on the fingers.
     */
    {
      group: "emblem",
      name: "countFour",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COUNT_FOUR,
    },
    /*
     * Counting five on the fingers: the open hand.
     */
    {
      group: "emblem",
      name: "countFive",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_COUNT_FIVE,
    },
    /*
     * A shaken fist: the raised fist swung from side to side (first pass on the
     * wave's stroke, provisional).
     */
    {
      group: "emblem",
      name: "shakeFist",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_SHAKE_FIST,
    },
    /*
     * The hand set for a finger snap: the middle fingertip on the thumb's, held
     * out (first pass: the snap's release is not moved).
     */
    {
      group: "emblem",
      name: "fingerSnap",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_FINGER_SNAP,
    },
    /*
     * Air quotes: both hands raised with two fingers hooked (first pass on the
     * raised hands of a cheer; the fingers do not flex twice yet).
     */
    {
      group: "emblem",
      name: "airQuotes",
      template: "gesture",
      fixed: HUMAN_GESTURE_EMBLEM_AIR_QUOTES,
    },
    /*
     * A hand over the mouth, as at a gasp or a yawn.
     */
    {
      group: "emblem",
      name: "coverMouth",
      template: "touch",
      fixed: HUMAN_TOUCH_EMBLEM_COVER_MOUTH,
    },
    /*
     * Both hands over the ears.
     */
    {
      group: "emblem",
      name: "coverEars",
      template: "touch",
      fixed: HUMAN_TOUCH_EMBLEM_COVER_EARS,
    },
    /*
     * A draw on a cigarette: held at the lips for a puff's length, drawn by the
     * seed between 1.6 and 2.1 s (mean puff durations of the Pennsylvania Adult
     * Smoking Study and NCT04844762; a cigarette's dozen puffs, their intervals
     * of 25 to 28 s and the decline of the puff over the cigarette are the
     * composition's), the head level, between fingers that point up and back at
     * the mouth with the palm toward the chin; its end stands 0.15 of a hand off
     * the fingertips' pads (provisional). With `prop`, the held cigarette's
     * `mouth` end meets the lips.
     */
    {
      group: "habit",
      name: "smoke",
      template: "handToFace",
      fixed: {
          kind: {
            region: "mouth",
            effector: {
              surface: "indexTip",
              shape: "relaxed",
              tool: { palm: 0.15 },
              facing: { fingers: 1, palm: 1 },
              along: { fingers: 1, palm: -1 },
            },
            kind: "hold",
            count: 1,
            hold: 1,
            tangent: "up",
            point: "mouth",
            head: 0,
            at: "atLips",
          },
          hold: { between: { minimumSeconds: 1.6, maximumSeconds: 2.1 } },
      },
    },
    /*
     * The walk under a screen read while walking (`handToFace({ kind: "read" })`
     * over it): the normal walk slowed by a third (a manner pace of 2/3), the
     * reduction Lamberg and Muratori 2012 report for texting walkers, inside the
     * 20 to 40 per cent band the research states (provisional until the paper's
     * table is read). The composition gives where to; a person walking while
     * reading or texting.
     */
    {
      group: "habit",
      name: "readingWalk",
      template: "walk",
      fixed: {
          manner: { pace: 2 / 3 },
      },
    },
    /*
     * A photograph through a camera's viewfinder, with the camera in hand: the
     * right hand took it up by its `grip` for this use (`pickUp` with `use: {
     * tip: "screen", line: "across", at: { region: "noseBridge" } }`), brings its
     * back to the bridge of the nose as that grasp presents it, and the left hand
     * takes its `support` end, the device archetype's compact camera
     * (`AutoMovieArchetypeDevice.create({ kind: "camera" })`) declaring all three.
     * Without the camera in hand the row is refused: no hand holds the attitude an
     * implied camera would ask at the eye. The camera's own points replace the
     * task's implied effector.
     */
    {
      group: "habit",
      name: "photograph",
      template: "handToFace",
      fixed: {
          point: "screen",
          grasp: { handle: "grip", line: "across" },
          other: "support",
          kind: {
            region: "noseBridge",
            other: "noseBridge",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { palm: 0.4, fingers: -0.2 },
              facing: "-fingers",
              along: "thumb",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "up",
            head: 0,
            at: "atEye",
          },
      },
    },
    /*
     * A look at a held screen, as a phone read at the reading distance. It holds
     * the screen at the reading distance for the `read` task's 3 s
     * (`handToFaceRows.ROWS`, provisional); glancing at a message.
     */
    {
      group: "habit",
      name: "checkPhone",
      template: "handToFace",
      fixed: {
          kind: "read",
      },
    },
    /*
     * A look at a wristwatch: the left wrist raised before the eyes at the
     * reading distance (`handToFaceSheet.READING`), its back turned to them and
     * the forearm across the body, the head bowed 20 degrees to it (provisional),
     * held a second and a half (provisional).
     */
    {
      group: "habit",
      name: "checkWatch",
      template: "handToFace",
      fixed: {
          kind: {
            region: null,
            effector: {
              surface: "wrist",
              shape: "relaxed",
              facing: "palm",
              along: "fingers",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "across",
            head: 20,
            at: "atWatch",
          },
          hand: "left",
      },
    },
    /*
     * Lipstick or balm drawn across the lips. Two strokes of 0.5 s and 0.2 s on
     * the lips, about 1.2 s after the reach
     * (`AutoMovieMotionHumanTouchForm.FORMS`, provisional); grooming.
     */
    {
      group: "habit",
      name: "applyLipstick",
      template: "handToFace",
      fixed: {
          kind: {
            region: "mouth",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "thumb",
              along: "palm",
            },
            kind: "rub",
            count: 2,
            hold: 0.2,
            tangent: "across",
            head: 0,
            at: "atLips",
          },
      },
    },
    /*
     * A shave: the head of a held razor rubbed up the right jaw three times
     * (`touch` with the held prop's working point). The composition names the
     * razor (`prop`) taken up for its use, and its working point (`point`), the
     * head; without a razor the palm's rub is mimed. Three strokes of 0.5 s and
     * 0.2 s, about 1.7 s after the reach (provisional); grooming.
     */
    {
      group: "habit",
      name: "shave",
      template: "touch",
      fixed: {
          target: { kind: "self", region: "jawRight" },
          kind: "rub",
          count: 3,
          hold: 0.2,
          tangent: "up",
      },
    },
    /*
     * A rub of tired eyes with the index fingertip, the other fingers curled
     * off the face: a flat hand laid across the bridge of the nose lies on the
     * brow above it. Two rubs of 0.5 s and 0.2 s, about 1.2 s after the reach
     * (provisional); tiredness.
     */
    {
      group: "habit",
      name: "rubEyes",
      template: "handToFace",
      fixed: {
          kind: {
            region: "noseBridge",
            effector: { surface: "indexTip", shape: "point" },
            kind: "rub",
            count: 2,
            hold: 0.2,
            tangent: "across",
            head: 10,
            at: "atEyes",
          },
      },
    },
    /*
     * A scratch of the nape. Three scratches of 0.2 s, then 0.4 s (`touch`'s
     * defaults), 1.0 s after the reach (provisional); idle, itch, unease.
     */
    {
      group: "habit",
      name: "scratchNape",
      template: "touch",
      fixed: {
          target: { kind: "self", region: "nape" },
          effector: "fingertips",
          kind: "scratch",
      },
    },
    /*
     * Blowing the nose: the hand, as with a tissue, held over the nose with the
     * head bowed a little (first pass; hold and bow provisional). Held 1 s
     * (provisional).
     */
    {
      group: "habit",
      name: "blowNose",
      template: "handToFace",
      fixed: {
          kind: {
            region: "nose",
            effector: { surface: "palm", shape: "flat" },
            kind: "hold",
            count: 1,
            hold: 1,
            tangent: "up",
            head: 10,
            at: "atNose",
          },
      },
    },
    /*
     * Cream rubbed on the face with both palms, twice up the cheeks. Two rubs of
     * 0.5 s then 0.4 s, 1.4 s after the reach (provisional); grooming.
     */
    {
      group: "habit",
      name: "applyCream",
      template: "handToFace",
      fixed: {
          kind: "washFace",
          count: 2,
      },
    },
    /*
     * Fanning oneself with a hand: six beats beside the face (first pass on the
     * wave's stroke, provisional). Six beats of 0.4 s, 2.4 s
     * (`motionHumanTiming.PAUSES`); heat, impatience.
     */
    {
      group: "habit",
      name: "fanSelf",
      template: "gesture",
      fixed: {
          kind: "wave",
          count: 6,
      },
    },
    /*
     * Smelling a held thing: brought under the nose and held, the head bowed to
     * it (first pass; values provisional). Held 0.6 s (provisional); checking
     * food, a flower, a smell.
     */
    {
      group: "habit",
      name: "sniff",
      template: "handToFace",
      fixed: {
          kind: {
            region: "nose",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "thumb",
              along: "palm",
            },
            kind: "hold",
            count: 1,
            hold: 0.6,
            tangent: "up",
            head: 5,
            at: "atNose",
          },
      },
    },
    /*
     * A selfie: a phone held out before the eyes at the reading distance, the
     * elbow-bent convention of about 30 cm, the head level, held a second and a
     * half (provisional).
     */
    {
      group: "habit",
      name: "selfie",
      template: "handToFace",
      fixed: {
          kind: {
            region: null,
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "-palm",
              along: "thumb",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "up",
            head: 0,
            at: "shutter",
          },
      },
    },
    /*
     * Lighting a cigarette: a flame brought to the cigarette's end before the
     * lips, the head bowed to it (first pass with one hand; the second, cupping
     * hand is not placed). The flame held 0.8 s (provisional).
     */
    {
      group: "habit",
      name: "lightCigarette",
      template: "handToFace",
      fixed: {
          kind: {
            region: "mouth",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.5 },
              facing: "thumb",
              along: "palm",
            },
            kind: "hold",
            count: 1,
            hold: 0.8,
            tangent: "up",
            head: 10,
            at: "atLips",
          },
      },
    },
    /*
     * Tapping the ash off a held cigarette: its lit end tapped twice on the place
     * the composition gives, such as an ashtray's surface (`target`); the
     * composition names the cigarette (`prop`). Two taps of 0.3 s, then 0.4 s,
     * 1.0 s after the reach (provisional).
     */
    {
      group: "habit",
      name: "ashTap",
      template: "touch",
      fixed: {
          kind: "tap",
          count: 2,
          point: "flame",
      },
    },
    /*
     * Stubbing a held cigarette out: its lit end pressed on the place the
     * composition gives and held there (the twist of the stub is not moved yet);
     * the composition names the cigarette (`prop`). Pressed and held 1.2 s
     * (`touch`'s default for a press, provisional).
     */
    {
      group: "habit",
      name: "stubOut",
      template: "touch",
      fixed: {
          kind: "press",
          count: 1,
          point: "flame",
      },
    },
    /*
     * Arms crossed on the chest.
     */
    {
      group: "stance",
      name: "armsCrossed",
      template: "rest",
      fixed: HUMAN_STANCE_ARMS_CROSSED,
    },
    /*
     * Hands on the hips.
     */
    {
      group: "stance",
      name: "handsOnHips",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_ON_HIPS,
    },
    /*
     * Hands in the pockets.
     */
    {
      group: "stance",
      name: "handsInPockets",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_IN_POCKETS,
    },
    /*
     * Parade rest: the hands clasped behind the back.
     */
    {
      group: "stance",
      name: "paradeRest",
      template: "rest",
      fixed: HUMAN_STANCE_PARADE_REST,
    },
    /*
     * The hands clasped in front.
     */
    {
      group: "stance",
      name: "handsClasped",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_CLASPED,
    },
    /*
     * The hands behind the head.
     */
    {
      group: "stance",
      name: "handsBehindHead",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_BEHIND_HEAD,
    },
    /*
     * The thinker: the chin on one hand, the other arm supporting its elbow.
     */
    {
      group: "stance",
      name: "thinking",
      template: "rest",
      fixed: HUMAN_STANCE_THINKING,
    },
    /*
     * A victory raise of the arms.
     */
    {
      group: "stance",
      name: "victory",
      template: "selfAction",
      fixed: {
          kind: "victory",
      },
    },
    /*
     * A fist pump.
     */
    {
      group: "stance",
      name: "fistPump",
      template: "selfAction",
      fixed: {
          kind: "fistPump",
      },
    },
    /*
     * A stretch on waking or after sitting long.
     */
    {
      group: "stance",
      name: "bigStretch",
      template: "selfAction",
      fixed: {
          kind: "stretch",
      },
    },
    /*
     * A roll of a stiff neck.
     */
    {
      group: "stance",
      name: "neckRoll",
      template: "selfAction",
      fixed: {
          kind: "neckRoll",
      },
    },
    /*
     * Take a knee and stay down three seconds (provisional), as a proposal or a
     * rest.
     */
    {
      group: "pose",
      name: "takeAKnee",
      template: "kneel",
      fixed: HUMAN_SEAT_TAKE_A_KNEE,
    },
    /*
     * Kneel, stay 1 s and get up again; checking something low, tying a shoe, a
     * quick bow of the knee (the descent and rise times are
     * `IAutoMovieMotionHumanKneel`'s, provisional).
     */
    {
      group: "pose",
      name: "kneelBriefly",
      template: "kneel",
      fixed: HUMAN_SEAT_KNEEL_BRIEFLY,
    },
    /*
     * Sit back on the heels from both knees and stay, the floor seat of a
     * kneel-sit, three seconds (provisional).
     */
    {
      group: "pose",
      name: "kneelSit",
      template: "kneel",
      fixed: HUMAN_SEAT_KNEEL_SIT,
    },
    /*
     * Sit down on the floor with the legs ahead and stay three seconds
     * (provisional).
     */
    {
      group: "pose",
      name: "sitOnFloor",
      template: "lieDown",
      fixed: HUMAN_FLOOR_SIT_ON_FLOOR,
    },
    /*
     * Sit down on the floor cross-legged and stay three seconds (provisional).
     */
    {
      group: "pose",
      name: "sitCrossLegged",
      template: "lieDown",
      fixed: HUMAN_FLOOR_SIT_CROSS_LEGGED,
    },
    /*
     * Sit down on the floor with both legs folded to the right, leaning on the
     * left hand, and stay three seconds (provisional).
     */
    {
      group: "pose",
      name: "sitSideways",
      template: "lieDown",
      fixed: HUMAN_FLOOR_SIT_SIDEWAYS,
    },
    /*
     * Squat fully, heels up, and hold three seconds (provisional), as people sit
     * low without a seat: the full squat takes 1.3 s down and as long up at the
     * reference hip (`IAutoMovieMotionHumanCrouch`), 5.6 s in all.
     */
    {
      group: "pose",
      name: "squatSit",
      template: "crouch",
      fixed: HUMAN_STANCE_SQUAT_SIT,
    },
    /*
     * Duck down and hold 2 s, as behind cover: the partial crouch takes 1.0 s
     * down and as long up at the reference hip (`IAutoMovieMotionHumanCrouch`), 4
     * s in all; hiding, ducking under fire.
     */
    {
      group: "pose",
      name: "takeCover",
      template: "crouch",
      fixed: HUMAN_STANCE_TAKE_COVER,
    },
    /*
     * Lie down and stay 3 s (provisional), as to sleep or to play dead; the
     * lying-down time is `IAutoMovieMotionHumanLieDown`'s.
     */
    {
      group: "pose",
      name: "lieStill",
      template: "lieDown",
      fixed: HUMAN_FLOOR_LIE_STILL,
    },
    /*
     * Brace for an impact: the brace of kind `impact`, set 0.6 s after the start
     * and lasting 1.5 s when `seconds` is absent (`IAutoMovieMotionHumanBrace`,
     * provisional); a crash, an explosion, a fall.
     */
    {
      group: "pose",
      name: "braceForImpact",
      template: "brace",
      fixed: {
          kind: "impact",
      },
    },
    /*
     * A startle: the full flinch (`intensity` 1): the peak at 0.2 s and back by
     * 0.6 s (`IAutoMovieMotionHumanFlinch`); a sudden noise, a near miss.
     */
    {
      group: "pose",
      name: "startle",
      template: "flinch",
      fixed: { intensity: 1 },
    },
    /*
     * A wince: the slight flinch, 0.4 of the startle's size in the same 0.6 s
     * (`IAutoMovieMotionHumanFlinch`, provisional); pain, distaste.
     */
    {
      group: "pose",
      name: "wince",
      template: "flinch",
      fixed: { intensity: 0.4 },
    },
    /*
     * A stumble from a shove that the body steps out of: a push of 0.5 m/s from
     * ahead, the speed whose extrapolated centre of mass a 9 degree backward lean
     * gives a small woman's pendulum (`omega l sin 9`, 0.50 m/s; 0.54 m/s on the
     * average man's), the largest backward lean young adults recover from by
     * stepping (Pitts et al. 2024, Appl Ergon 117:104236, unloaded: 9 degrees
     * backward, 20 forward). A shove at walking speed, 1.2 m/s, is a fall for
     * every body: four recovery steps catch at most 0.95 m/s pushed backward on
     * the small woman and 1.17 m/s on the average man. Those limits are people's:
     * released from a backward lean, young adults recover by stepping from at
     * most 16.4 +- 3.1 degrees (Telonio, Cyr, Moglo and Smeesters 2005, ISB XX
     * abstract 430), and more steps do not raise the lean recovered from (Cyr,
     * Moglo and Smeesters 2005, ISB XX abstract 401: 30.4, 33.2 and 32.2 degrees
     * forward with one step, two and no limit); the same pendulum reads 16.4
     * degrees as 0.90 m/s on the small woman and 0.97 m/s on the average man, and
     * 1.2 m/s as a lean of 22.0 and 20.3 degrees, past the measured threshold.
     */
    {
      group: "pose",
      name: "stumble",
      template: "stagger",
      fixed: { speed: 0.5 },
    },
    /*
     * The stroll: the walk with the stroll preset's pace, step and arm swing
     * fixed (`HUMAN_GAIT_STROLL`, `AutoMovieMotionHumanGait.STROLL`).
     */
    {
      group: "gait",
      name: "stroll",
      template: "walk",
      fixed: HUMAN_GAIT_STROLL,
    },
    /*
     * The hurry: the walk with the hurry preset's pace, step and arm swing fixed
     * (`HUMAN_GAIT_HURRY`, `AutoMovieMotionHumanGait.HURRY`).
     */
    {
      group: "gait",
      name: "hurry",
      template: "walk",
      fixed: HUMAN_GAIT_HURRY,
    },
    /*
     * The weary trudge: the walk with the trudge preset's pace, step and arm
     * swing fixed (`HUMAN_GAIT_TRUDGE`, `AutoMovieMotionHumanGait.TRUDGE`).
     */
    {
      group: "gait",
      name: "trudge",
      template: "walk",
      fixed: HUMAN_GAIT_TRUDGE,
    },
    /*
     * The swagger: the walk with the swagger preset's pace, arm swing and elbows
     * fixed (`HUMAN_GAIT_SWAGGER`, `AutoMovieMotionHumanGait.SWAGGER`).
     */
    {
      group: "gait",
      name: "swagger",
      template: "walk",
      fixed: HUMAN_GAIT_SWAGGER,
    },
    /*
     * A jog: the `jog` run (about 2.3 m/s, about 165 steps a minute); exercise,
     * an easy pace held for a long way
     * (IAutoMovieMotionHumanRun.IParams.pace).
     */
    {
      group: "gait",
      name: "jog",
      template: "run",
      fixed: { pace: "jog" },
    },
    /*
     * A sprint: the `sprint` run (about 6.8 m/s, about 234 steps a minute); a
     * charge, chase or escape at full effort
     * (IAutoMovieMotionHumanRun.IParams.pace).
     */
    {
      group: "gait",
      name: "sprint",
      template: "run",
      fixed: { pace: "sprint" },
    },
    /*
     * Come up behind a person at the social distance, as a follower closes the
     * gap.
     */
    {
      group: "pursuit",
      name: "follow",
      template: "approach",
      fixed: HUMAN_GAIT_FOLLOW,
    },
    /*
     * Come to a person's left side at the personal distance, as an escort takes
     * station.
     */
    {
      group: "pursuit",
      name: "escort",
      template: "approach",
      fixed: HUMAN_GAIT_ESCORT,
    },
    /*
     * Run after a person to arm's length of where they will be, as a chase ends:
     * a chase runs, so it is a row of `intercept` (the run's `run` pace when none
     * is given), never a walk.
     */
    {
      group: "pursuit",
      name: "chase",
      template: "intercept",
      fixed: {},
    },
    /*
     * Step up face to face, as a confrontation begins.
     */
    {
      group: "pursuit",
      name: "confront",
      template: "approach",
      fixed: HUMAN_GAIT_CONFRONT,
    },
    /*
     * A whisper: the lips brought to the partner's ear and held (two seconds,
     * provisional).
     */
    {
      group: "social",
      name: "whisper",
      template: "kiss",
      fixed: {
          region: "earLeft",
          hold: 2,
      },
    },
    /*
     * A kiss on the cheek. The lips stay 0.6 s (`kiss.HOLD`, provisional);
     * greeting, affection.
     */
    {
      group: "social",
      name: "cheekKiss",
      template: "kiss",
      fixed: {
          region: "cheekLeft",
      },
    },
    /*
     * A kiss on the forehead. The lips stay 0.6 s (`kiss.HOLD`, provisional);
     * tenderness, farewell.
     */
    {
      group: "social",
      name: "foreheadKiss",
      template: "kiss",
      fixed: {
          region: "forehead",
      },
    },
    /*
     * A pat on the partner's shoulder; the composition gives the shoulder as the
     * target. Two pats of 0.4 s, then 0.4 s, 1.2 s after the reach
     * (`AutoMovieMotionHumanTouchForm.FORMS`, provisional); encouragement,
     * praise.
     */
    {
      group: "social",
      name: "shoulderPat",
      template: "touch",
      fixed: HUMAN_TOUCH_SOCIAL_SHOULDER_PAT,
    },
    /*
     * A comforting hand held on the partner. Held 2 s after the reach
     * (provisional); condolence, reassurance.
     */
    {
      group: "social",
      name: "comfort",
      template: "touch",
      fixed: HUMAN_TOUCH_SOCIAL_COMFORT,
    },
    /*
     * A fist bump, one role of it. The fists stay together 0.1 s, then return in
     * the reach's time (`highFive.REBOUND`, provisional); a friendly greeting
     * between peers.
     */
    {
      group: "social",
      name: "fistBump",
      template: "highFive",
      fixed: {
          kind: "fist",
      },
    },
    /*
     * A low five, one role of it. The hands stay together 0.1 s, then return in
     * the reach's time (`highFive.REBOUND`, provisional); a low-key greeting, a
     * child's game.
     */
    {
      group: "social",
      name: "lowFive",
      template: "highFive",
      fixed: {
          kind: "low",
      },
    },
    /*
     * A sip taken after a toast. Takes the sip as the `sip` drink row does: held
     * 0.5 s at the mouth (`handToFaceRows.ROWS`, provisional).
     */
    {
      group: "social",
      name: "toastSip",
      template: "handToFace",
      fixed: {
          kind: "sip",
      },
    },
    /*
     * A pinky promise, one role of it: the hands meet at chest height as fists do
     * (first pass; the hooked little fingers are not shaped). The fists meet as a
     * fist bump does (`highFive.REBOUND`, 0.1 s); the hooked fingers are not
     * shaped; a promise between friends.
     */
    {
      group: "social",
      name: "pinkyPromise",
      template: "highFive",
      fixed: {
          kind: "fist",
      },
    },
    /*
     * A firm, slow pat or press of the palm on the partner (Laban's press:
     * strong, sustained, direct); the composition gives the region. The press
     * takes 0.4 s and holds 1.2 s (`touch`'s defaults, provisional); steadying,
     * emphasis.
     */
    {
      group: "social",
      name: "firmPress",
      template: "touch",
      fixed: HUMAN_TOUCH_SOCIAL_FIRM_PRESS,
    },
    /*
     * The incoming runner of a relay pass, performed over its run: the baton worn
     * in the hand pushed into the outgoing hand at the stated `at`. The
     * composition gives the partner, `at` and the baton. It has no timing of its
     * own: the pass happens at `at` over the runner's run (a jog, run or sprint
     * of `IAutoMovieMotionHumanRun`, 2.3 to 6.8 m/s at the reference hip); a
     * relay race.
     */
    {
      group: "social",
      name: "relayIncoming",
      template: "relayPass",
      fixed: {
          role: "incoming",
      },
    },
    /*
     * The outgoing runner of a relay pass, performed over its run: the hand back
     * and open at the stated `at`, the baton worn on it from then. The
     * composition gives the partner, `at` and the baton. It has no timing of its
     * own: the hand is back and open at `at` over the runner's run
     * (`IAutoMovieMotionHumanRun`); a relay race.
     */
    {
      group: "social",
      name: "relayOutgoing",
      template: "relayPass",
      fixed: {
          role: "outgoing",
      },
    },
    /*
     * The leader of a walking partner dance: the slow walk, about 0.82 m/s at the
     * reference hip (IAutoMovieMotionHumanWalkParams.pace), the follower
     * keeps pace with; a waltz-like promenade, a stately procession. The
     * composition gives where to.
     */
    {
      group: "social",
      name: "danceLead",
      template: "walk",
      fixed: {
          pace: "slow",
      },
    },
    /*
     * The follower of a walking partner dance: at the leader's right, 0.4 m off
     * (provisional, a promenade's side-by-side hold), walking at the leader's
     * speed (the slow walk, IAutoMovieMotionHumanWalkParams.pace) by the
     * speed-matching law of a follower (`approach`'s `track: "pace"`). The
     * composition gives the leader as the target.
     */
    {
      group: "social",
      name: "danceFollow",
      template: "approach",
      fixed: {
          from: "right",
          at: 0.4,
          pace: "slow",
          track: "pace",
      },
    },
    /*
     * The follower's hold of a walking partner dance once both stand: her left
     * palm laid on the leader and held 1.5 s. The composition gives the leader's
     * region (his near shoulder at her left in a promenade). A hold kept while
     * walking is coupled travel, not staged here: a speed-matching follower lags
     * while the leader walks.
     */
    {
      group: "social",
      name: "danceHold",
      template: "touch",
      fixed: HUMAN_TOUCH_PARTNER_DANCE_HOLD,
    },
    /*
     * Judo's grip (kumikata) for a throw: the right hand on the partner's left
     * collar and the left on the right sleeve, held two seconds (provisional).
     * The composition gives the partner.
     */
    {
      group: "social",
      name: "judoGrip",
      template: "clinch",
      fixed: HUMAN_GRAPPLE_JUDO_GRIP,
    },
    /*
     * The receiver of a judo throw drawn off balance forward (`kuzushi`), the
     * body tipped about the ankles over the toes and held a second.
     */
    {
      group: "social",
      name: "judoBroken",
      template: "kuzushi",
      fixed: {},
    },
    /*
     * A stage palm strike: the rear palm heel driven at the target and stopped
     * short at 0.85 of its delivery (provisional), with no contact declared. It
     * reaches the stop 0.26 s after the launch at elite skill (0.85 of the elite
     * cross's 0.310 s, Cheraghi et al. 2014) and returns in as long
     * (IAutoMovieMotionHumanPunch).
     */
    {
      group: "stageFight",
      name: "stagePalmStrike",
      template: "punch",
      fixed: HUMAN_STAGE_FIGHT_STAGE_PALM_STRIKE,
    },
    /*
     * A stage headbutt: the forehead driven at the target and stopped short at
     * 0.85 of its delivery (provisional), the hands on a person's neck, with no
     * contact declared. It stops 0.26 s after the launch at elite skill (0.85 of
     * the elite cross's 0.310 s) and returns in as long
     * (IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "stageFight",
      name: "stageHeadbutt",
      template: "closeStrike",
      fixed: HUMAN_STAGE_FIGHT_STAGE_HEADBUTT,
    },
    /*
     * A forehand slap: one tap of the open palm. The composition gives the cheek
     * as the target.
     */
    {
      group: "stageFight",
      name: "slap",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_SLAP,
    },
    /*
     * A stage slap, the non-contact one a stage fight uses: the open palm swung
     * across the cheek the composition names, half a hand's length clear of it
     * (provisional), with no contact declared. The receiver's `slapped` sells
     * it.
     */
    {
      group: "stageFight",
      name: "stageSlap",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_STAGE_SLAP,
    },
    /*
     * A backhand slap: one tap of the hand's back.
     */
    {
      group: "stageFight",
      name: "backhand",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_BACKHAND,
    },
    /*
     * A shove: the palm pressed on the partner's chest.
     */
    {
      group: "stageFight",
      name: "shove",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_SHOVE,
    },
    /*
     * A grab: the hand closed on the partner's region and held (a collar, an arm,
     * the hair at the crown).
     */
    {
      group: "stageFight",
      name: "grab",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_GRAB,
    },
    /*
     * A poke of the forefinger into the partner's chest, repeated.
     */
    {
      group: "stageFight",
      name: "poke",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_POKE,
    },
    /*
     * A hold on the partner by the clinch, kept three seconds (provisional).
     */
    {
      group: "stageFight",
      name: "restrain",
      template: "clinch",
      fixed: HUMAN_STAGE_FIGHT_RESTRAIN,
    },
    /*
     * The receiver of a slap: the head turned away from the hand (`from`). Sync
     * its start to the slap's contact.
     */
    {
      group: "stageFight",
      name: "slapped",
      template: "give",
      fixed: HUMAN_STAGE_FIGHT_SLAPPED,
    },
    /*
     * The receiver of a shove: a step back to catch the balance, the body leaving
     * at 0.8 m/s (provisional). Sync its start to the shove's contact.
     */
    {
      group: "stageFight",
      name: "shoved",
      template: "stagger",
      fixed: HUMAN_STAGE_FIGHT_SHOVED,
    },
    /*
     * The receiver of a grab: the trunk led toward the grabbing hand (`from`).
     * Sync its start to the grab's contact.
     */
    {
      group: "stageFight",
      name: "grabbed",
      template: "give",
      fixed: HUMAN_STAGE_FIGHT_GRABBED,
    },
    /*
     * A choke from the front: both palms closed on the neck and held two seconds
     * (provisional). The composition gives the two sides of the neck as `target`
     * and `other`.
     */
    {
      group: "stageFight",
      name: "choke",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_CHOKE,
    },
    /*
     * A headlock or a choke from behind: the clinch's hold on the partner's neck,
     * kept two seconds (provisional).
     */
    {
      group: "stageFight",
      name: "headlock",
      template: "clinch",
      fixed: HUMAN_STAGE_FIGHT_HEADLOCK,
    },
    /*
     * A hair pull: the hand closed on the crown, the temple or the nape the
     * composition names and held; the receiver's `grabbed` follows it. The puller
     * stands as close as for a slap: the row does not close the distance itself,
     * and a region beyond the arm is refused.
     */
    {
      group: "stageFight",
      name: "hairPull",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_HAIR_PULL,
    },
    /*
     * The receiver of a choke: both hands brought to the attacker's forearms. The
     * composition gives them as `target` and `other`.
     */
    {
      group: "stageFight",
      name: "struggle",
      template: "touch",
      fixed: HUMAN_STAGE_FIGHT_STRUGGLE,
    },
    /*
     * A dive for cover: down onto the floor, prone, and stay there three seconds
     * (provisional).
     */
    {
      group: "stageFight",
      name: "diveForCover",
      template: "lieDown",
      fixed: HUMAN_STAGE_FIGHT_DIVE_FOR_COVER,
    },
    /*
     * A duck under a threat with no strike to answer: a short partial crouch (0.3
     * s held, provisional).
     */
    {
      group: "stageFight",
      name: "duck",
      template: "crouch",
      fixed: HUMAN_STAGE_FIGHT_DUCK,
    },
    /*
     * Capoeira's esquiva baixa: a full crouch under a kick, held while it passes.
     */
    {
      group: "stageFight",
      name: "esquiva",
      template: "crouch",
      fixed: HUMAN_STAGE_FIGHT_ESQUIVA,
    },
    /*
     * A dodge with no strike to answer: one quick step to the right out of a
     * threat's line.
     */
    {
      group: "stageFight",
      name: "dodge",
      template: "step",
      fixed: HUMAN_STAGE_FIGHT_DODGE,
    },
    /*
     * A lean back out of a threat's line (`from`), the feet kept.
     */
    {
      group: "stageFight",
      name: "leanBack",
      template: "give",
      fixed: HUMAN_STAGE_FIGHT_LEAN_BACK,
    },
    /*
     * The receiver of a poke or a light push: the trunk giving way from the hand
     * (`from`) without a step.
     */
    {
      group: "stageFight",
      name: "pushed",
      template: "give",
      fixed: HUMAN_STAGE_FIGHT_PUSHED,
    },
    /*
     * A lead hook.
     */
    {
      group: "drill",
      name: "hook",
      template: "punch",
      fixed: HUMAN_MILITARY_DRILL_HOOK,
    },
    /*
     * A rear uppercut.
     */
    {
      group: "drill",
      name: "uppercut",
      template: "punch",
      fixed: HUMAN_MILITARY_DRILL_UPPERCUT,
    },
    /*
     * A front push kick with the lead leg, as a teep or a door kick.
     */
    {
      group: "drill",
      name: "frontKick",
      template: "kick",
      fixed: HUMAN_MILITARY_DRILL_FRONT_KICK,
    },
    /*
     * A southpaw guard.
     */
    {
      group: "drill",
      name: "southpaw",
      template: "guard",
      fixed: {
          stance: "southpaw",
      },
    },
    /*
     * Level a held thing at a target, as a weapon or a torch is aimed: the
     * pointing arm.
     */
    {
      group: "drill",
      name: "aim",
      template: "gesture",
      fixed: HUMAN_MILITARY_DRILL_AIM,
    },
    /*
     * Squats.
     */
    {
      group: "drill",
      name: "squats",
      template: "exercise",
      fixed: {
          kind: "squat",
      },
    },
    /*
     * Jumping jacks.
     */
    {
      group: "drill",
      name: "jumpingJacks",
      template: "exercise",
      fixed: {
          kind: "jumpingJack",
      },
    },
    /*
     * A sway to music.
     */
    {
      group: "drill",
      name: "sway",
      template: "dance",
      fixed: { kind: "sway" },
    },
    /*
     * The guard a fencer waits in: the hilt low in front, the point at the
     * opponent.
     */
    {
      group: "blade",
      name: "enGarde",
      template: "swordGuard",
      fixed: {
          guard: "middle",
      },
    },
    /*
     * Vom Tag: the hilt at the shoulder, the blade upright.
     */
    {
      group: "blade",
      name: "vomTag",
      template: "swordGuard",
      fixed: {
          guard: "shoulder",
      },
    },
    /*
     * Ochs: the hilt beside the head, the point at the opponent's face.
     */
    {
      group: "blade",
      name: "ochs",
      template: "swordGuard",
      fixed: {
          guard: "ox",
      },
    },
    /*
     * Pflug: the hilt at the hip, the point at the opponent's face.
     */
    {
      group: "blade",
      name: "pflug",
      template: "swordGuard",
      fixed: {
          guard: "middle",
      },
    },
    /*
     * Alber: the hilt low, the point at the ground ahead.
     */
    {
      group: "blade",
      name: "alber",
      template: "swordGuard",
      fixed: {
          guard: "low",
      },
    },
    /*
     * A descending cut from above.
     */
    {
      group: "blade",
      name: "cut",
      template: "swordCut",
      fixed: {
          from: "above",
      },
    },
    /*
     * A horizontal slash from the blade hand's side.
     */
    {
      group: "blade",
      name: "slash",
      template: "swordCut",
      fixed: {
          from: "forehand",
      },
    },
    /*
     * A rising cut from the off side, as a blade leaves its scabbard into a cut.
     */
    {
      group: "blade",
      name: "draw",
      template: "swordCut",
      fixed: {
          from: "belowBackhand",
      },
    },
    /*
     * A thrust, with the least advance that reaches its target.
     */
    {
      group: "blade",
      name: "thrust",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A lunge: a thrust carried by the leading foot's long step, then recovered.
     */
    {
      group: "blade",
      name: "lunge",
      template: "swordThrust",
      fixed: {
          advance: "lunge",
      },
    },
    /*
     * A stab with a knife or a dagger: a thrust, with the least advance that
     * reaches.
     */
    {
      group: "blade",
      name: "stab",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A backhand slash, the return of a forehand one.
     */
    {
      group: "blade",
      name: "backslash",
      template: "swordCut",
      fixed: {
          from: "backhand",
      },
    },
    /*
     * Fencing footwork, an advance: one step forward, the stance kept.
     */
    {
      group: "blade",
      name: "advance",
      template: "step",
      fixed: HUMAN_BLADE_ADVANCE,
    },
    /*
     * Fencing footwork, a retreat: one step back, the stance kept.
     */
    {
      group: "blade",
      name: "retreat",
      template: "step",
      fixed: HUMAN_BLADE_RETREAT,
    },
    /*
     * Fencing footwork, a traverse: one step to the left off the line.
     */
    {
      group: "blade",
      name: "traverse",
      template: "step",
      fixed: HUMAN_BLADE_TRAVERSE,
    },
    /*
     * A parry of the attack named by `against`, or of a line as a drill.
     */
    {
      group: "blade",
      name: "parry",
      template: "swordParry",
      fixed: {},
    },
    /*
     * A beat: the blade struck against the attacker's and taken off it at once
     * (`against`).
     */
    {
      group: "blade",
      name: "beat",
      template: "swordParry",
      fixed: HUMAN_BLADE_BEAT,
    },
    /*
     * A bind: the parry kept on the attacker's blade for a second (provisional),
     * from which a wind or a disengage follows.
     */
    {
      group: "blade",
      name: "bind",
      template: "swordParry",
      fixed: HUMAN_BLADE_BIND,
    },
    /*
     * A wind: out of a bind, the point turned in and thrust at the target without
     * leaving the blade's side. First pass: the thrust alone.
     */
    {
      group: "blade",
      name: "wind",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A disengage: out of a bind or past a parry, the thrust renewed at another
     * target. First pass: the thrust alone, the point's dip under the blade not
     * drawn.
     */
    {
      group: "blade",
      name: "disengage",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A feint: a cut shown to half its path and withdrawn (provisional share).
     */
    {
      group: "blade",
      name: "feint",
      template: "swordCut",
      fixed: HUMAN_BLADE_FEINT,
    },
    /*
     * A void: one step back out of the blade's reach, the stance kept.
     */
    {
      group: "blade",
      name: "voidStep",
      template: "step",
      fixed: HUMAN_BLADE_VOID_STEP,
    },
    /*
     * A riposte: the thrust that answers out of a parry.
     */
    {
      group: "blade",
      name: "riposte",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A taken blade: the attacker's blade kept on the parry that took it while it
     * is carried aside, then held there until `until` ends.
     */
    {
      group: "blade",
      name: "taken",
      template: "swordTaken",
      fixed: {},
    },
    /*
     * Reach for a holster at the right hip.
     */
    {
      group: "firearm",
      name: "reachHolster",
      template: "touch",
      fixed: HUMAN_FIREARM_REACH_HOLSTER,
    },
    /*
     * Level the weapon at the target and hold the aim.
     */
    {
      group: "firearm",
      name: "takeAim",
      template: "presentFirearm",
      fixed: {
          carriage: "aim",
      },
    },
    /*
     * Low ready: the weapon before the body, the muzzle down ahead.
     */
    {
      group: "firearm",
      name: "lowReady",
      template: "presentFirearm",
      fixed: {
          carriage: "lowReady",
      },
    },
    /*
     * High ready: the weapon before the chest, the muzzle up.
     */
    {
      group: "firearm",
      name: "highReady",
      template: "presentFirearm",
      fixed: {
          carriage: "highReady",
      },
    },
    /*
     * One shot: the trigger's press, the muzzle's rise and its return.
     */
    {
      group: "firearm",
      name: "recoil",
      template: "fireFirearm",
      fixed: {},
    },
    /*
     * Hands up at gunpoint.
     */
    {
      group: "firearm",
      name: "surrender",
      template: "gesture",
      fixed: HUMAN_FIREARM_SURRENDER,
    },
    /*
     * Carry a box in both hands, at the normal walk's speed (about 1.5 m/s,
     * IAutoMovieMotionHumanWalkParams.pace) with a load of 0.1 of the body
     * mass when `load` is absent; moving boxes, shopping.
     */
    {
      group: "labour",
      name: "carryBox",
      template: "carry",
      fixed: {
          kind: "twoHands",
      },
    },
    /*
     * Carry a bag or a case in one hand, at the normal walk's speed (about 1.5
     * m/s, IAutoMovieMotionHumanWalkParams.pace) with a load of 0.1 of the
     * body mass when `load` is absent; commuting, travelling.
     */
    {
      group: "labour",
      name: "carryBag",
      template: "carry",
      fixed: {
          kind: "oneHand",
      },
    },
    /*
     * Carry a load on the hip, as a basket or a child is carried, at the normal
     * walk's speed (about 1.5 m/s, IAutoMovieMotionHumanWalkParams.pace)
     * with a load of 0.1 of the body mass when `load` is absent.
     */
    {
      group: "labour",
      name: "carryOnHip",
      template: "carry",
      fixed: {
          kind: "hip",
      },
    },
    /*
     * Push a cart, a pram or a trolley ahead, at the normal walk's speed (about
     * 1.5 m/s, IAutoMovieMotionHumanWalkParams.pace); shopping, a stroll
     * with a pram.
     */
    {
      group: "labour",
      name: "pushCart",
      template: "carry",
      fixed: { kind: "push" },
    },
    /*
     * Haul a heavy load slowly in both hands: the slow walk (about 0.82 m/s,
     * IAutoMovieMotionHumanWalkParams.pace) with a load of 0.25 of the
     * body mass, the most a carry accepts; labour, strain.
     */
    {
      group: "labour",
      name: "haul",
      template: "carry",
      fixed: HUMAN_LABOUR_HAUL,
    },
    /*
     * Drive nails: a hammer swung four times at 2 Hz, 2 s
     * (useTool.PERIODS); building, repair.
     */
    {
      group: "labour",
      name: "hammer",
      template: "useTool",
      fixed: HUMAN_LABOUR_HAMMER,
    },
    /*
     * Saw through a board: 4 push-pull cycles of 0.5 s, 2 s, when `cycles` is
     * absent (useTool.PERIODS).
     */
    {
      group: "labour",
      name: "saw",
      template: "useTool",
      fixed: { tool: "saw" },
    },
    /*
     * Stir a pot.
     */
    {
      group: "labour",
      name: "stir",
      template: "useTool",
      fixed: { tool: "stir" },
    },
    /*
     * Drive a screw: 4 turns of 0.7 s, 2.8 s, when `cycles` is absent
     * (useTool.PERIODS).
     */
    {
      group: "labour",
      name: "screw",
      template: "useTool",
      fixed: {
          tool: "screwdriver",
      },
    },
    /*
     * Scrub a surface: six passes of the cloth. Circles at the tool-stroke hand
     * speed (`useTool.STROKE_SPEED`); cleaning a table, a window, a floor.
     */
    {
      group: "labour",
      name: "scrub",
      template: "wipe",
      fixed: HUMAN_LABOUR_SCRUB,
    },
    /*
     * Toss something lightly to a place or a person. The release speed follows
     * from the distance by the range equation (`throwObject`, Dupuy et al. 2000);
     * handing something across a short gap, a light throw.
     */
    {
      group: "labour",
      name: "toss",
      template: "throwObject",
      fixed: { style: "toss" },
    },
    /*
     * Hurl something overarm. The release speed follows from the distance by the
     * range equation (`throwObject`); a long or angry throw.
     */
    {
      group: "labour",
      name: "hurl",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Chop or split overhead with an axe onto a block or a log. 3 strokes when
     * `cycles` is absent; the time of a stroke is not stated in the law
     * (`longTool`, provisional, missing a timing study).
     */
    {
      group: "labour",
      name: "chop",
      template: "longTool",
      fixed: { stroke: "chop" },
    },
    /*
     * Chop level into a standing trunk. 3 strokes when `cycles` is absent; the
     * time of a stroke is not stated in the law (`longTool`, provisional, missing
     * a timing study).
     */
    {
      group: "labour",
      name: "sideChop",
      template: "longTool",
      fixed: {
          stroke: "side",
      },
    },
    /*
     * Swing a sledgehammer or a pickaxe down at the ground. 3 strokes when
     * `cycles` is absent; the time of a stroke is not stated in the law
     * (`longTool`, provisional, missing a timing study).
     */
    {
      group: "labour",
      name: "sledge",
      template: "longTool",
      fixed: { stroke: "swing" },
    },
    /*
     * Dig with a shovel and throw each load aside. 3 strokes when `cycles` is
     * absent; the time of a stroke is not stated in the law (`longTool`,
     * provisional, missing a timing study).
     */
    {
      group: "labour",
      name: "dig",
      template: "longTool",
      fixed: { stroke: "dig" },
    },
    /*
     * Rake or hoe the ground toward oneself. 3 strokes when `cycles` is absent;
     * the time of a stroke is not stated in the law (`longTool`, provisional,
     * missing a timing study).
     */
    {
      group: "labour",
      name: "rake",
      template: "longTool",
      fixed: { stroke: "rake" },
    },
    /*
     * Cradle an infant across the front, its head in the holding arm's crook.
     * Held 4 s when `seconds` is absent (`IAutoMovieMotionHumanHoldInfant`,
     * provisional).
     */
    {
      group: "labour",
      name: "cradleInfant",
      template: "holdInfant",
      fixed: {
          kind: "cradle",
      },
    },
    /*
     * Hold an infant against the shoulder and pat its back. Held 4 s when
     * `seconds` is absent (`IAutoMovieMotionHumanHoldInfant`, provisional).
     */
    {
      group: "labour",
      name: "burpInfant",
      template: "holdInfant",
      fixed: {
          kind: "shoulder",
      },
    },
    /*
     * Feed a cradled infant from a bottle in the other hand. Held 4 s when
     * `seconds` is absent (`IAutoMovieMotionHumanHoldInfant`, provisional).
     */
    {
      group: "labour",
      name: "feedInfant",
      template: "holdInfant",
      fixed: {
          kind: "feed",
      },
    },
    /*
     * Walking-free lunges in place. Default 3 repetitions of 3.3 s at the default
     * tempo (IAutoMovieMotionHumanExercise.IParams.tempo).
     */
    {
      group: "sport",
      name: "lunges",
      template: "exercise",
      fixed: {
          kind: "lunge",
      },
    },
    /*
     * High knees, running in place. Default 3 repetitions, one knee each,
     * alternating, of 3.3 s at the default tempo; the repetition clock reads
     * `tempo` (IAutoMovieMotionHumanExercise.IParams.tempo) as every
     * exercise does, so running knees need a short `tempo` (the 0.3 s at the top
     * stays).
     */
    {
      group: "sport",
      name: "highKnees",
      template: "exercise",
      fixed: {
          kind: "highKnees",
      },
    },
    /*
     * A neck stretch to the side. A moderate-intensity stretch: 1.5 s to enter,
     * 30 s held, 1.5 s to release (stretch.HOLD); `seconds` sets the
     * hold.
     */
    {
      group: "sport",
      name: "neckStretch",
      template: "stretch",
      fixed: {
          kind: "neckSide",
      },
    },
    /*
     * A shoulder stretch, the arm drawn across the chest. A moderate-intensity
     * stretch: 1.5 s to enter, 30 s held, 1.5 s to release (stretch.HOLD);
     * `seconds` sets the hold.
     */
    {
      group: "sport",
      name: "shoulderStretch",
      template: "stretch",
      fixed: {
          kind: "crossBody",
      },
    },
    /*
     * A side stretch, the arm overhead. A moderate-intensity stretch: 1.5 s to
     * enter, 30 s held, 1.5 s to release (stretch.HOLD); `seconds` sets
     * the hold.
     */
    {
      group: "sport",
      name: "sideStretch",
      template: "stretch",
      fixed: {
          kind: "overheadSide",
      },
    },
    /*
     * A standing quadriceps stretch, the heel drawn to the seat. A
     * moderate-intensity stretch: 1.5 s to enter, 30 s held, 1.5 s to release
     * (stretch.HOLD); `seconds` sets the hold.
     */
    {
      group: "sport",
      name: "quadStretch",
      template: "stretch",
      fixed: {
          kind: "quadriceps",
      },
    },
    /*
     * The tree pose of yoga. A moderate-intensity stretch: 1.5 s to enter, 30 s
     * held, 1.5 s to release (stretch.HOLD); `seconds` sets the hold.
     */
    {
      group: "sport",
      name: "treePose",
      template: "stretch",
      fixed: {
          kind: "tree",
      },
    },
    /*
     * A bounce to the beat. Default 8 beats at 120 beats a minute, 0.5 s a beat:
     * 4 s plus one beat (IAutoMovieMotionHumanDance.IParams.beats).
     */
    {
      group: "sport",
      name: "bounce",
      template: "dance",
      fixed: { kind: "bounce" },
    },
    /*
     * A step-touch to the beat. Default 8 beats at 120 beats a minute, 0.5 s a
     * beat: 4 s plus one beat (IAutoMovieMotionHumanDance.IParams.beats).
     */
    {
      group: "sport",
      name: "stepTouch",
      template: "dance",
      fixed: {
          kind: "stepTouch",
      },
    },
    /*
     * A box step to the beat: forward, side, close, back, side, close. Default 8
     * beats at 120 beats a minute, 0.5 s a beat: 4 s plus one beat
     * (IAutoMovieMotionHumanDance.IParams.beats).
     */
    {
      group: "sport",
      name: "boxStep",
      template: "dance",
      fixed: {
          kind: "boxStep",
      },
    },
    /*
     * The set position of a sprint start. Crouches over 1.5 s
     * (athletics.CROUCH), then holds the set 1.5 s by default (`seconds`);
     * provisional.
     */
    {
      group: "sport",
      name: "sprintStart",
      template: "athletics",
      fixed: {},
    },
    /*
     * A handstand. Enters over 1.5 s (gymnastics.ENTER) and holds 2 s by
     * default (`seconds`).
     */
    {
      group: "sport",
      name: "handstand",
      template: "gymnastics",
      fixed: {},
    },
    /*
     * The horse stance of karate and kung fu.
     */
    {
      group: "sport",
      name: "horseStance",
      template: "martialArt",
      fixed: {
          kind: "horseStance",
      },
    },
    /*
     * Straight punches from the horse stance (choku-zuki). Four punches by
     * default, each extending in 0.2 s and staying 0.2 s, the 400 ms of a
     * choku-zuki (VencesBrito et al. 2011, martialArt.PUNCH).
     */
    {
      group: "sport",
      name: "karatePunches",
      template: "martialArt",
      fixed: {
          kind: "chokuZuki",
      },
    },
    /*
     * The push of tai chi. Four phases of 3 s each (step in, push, weight back,
     * foot back): 12 s, the slow form (martialArt.PUSH, provisional; Wu
     * and Hitt 2005).
     */
    {
      group: "sport",
      name: "taiChiPush",
      template: "martialArt",
      fixed: {
          kind: "taiChiPush",
      },
    },
    /*
     * Dribbling a basketball. Four bounces by default at 2 a second, a 2 s
     * dribble (ballSport.BOUNCES, provisional).
     */
    {
      group: "sport",
      name: "dribble",
      template: "ballSport",
      fixed: {
          kind: "dribble",
      },
    },
    /*
     * A volleyball dig on the forearms.
     */
    {
      group: "sport",
      name: "volleyDig",
      template: "ballSport",
      fixed: {
          kind: "dig",
      },
    },
    /*
     * A volleyball set overhead.
     */
    {
      group: "sport",
      name: "volleySet",
      template: "ballSport",
      fixed: {
          kind: "set",
      },
    },
    /*
     * A football throw-in.
     */
    {
      group: "sport",
      name: "throwIn",
      template: "ballSport",
      fixed: {
          kind: "throwIn",
      },
    },
    /*
     * A catcher's crouch behind the plate. Into the position in 0.8 s, held 1 s
     * by default (`seconds`) and back in 0.8 s; provisional
     * (IAutoMovieMotionHumanBaseball).
     */
    {
      group: "sport",
      name: "catcherCrouch",
      template: "baseball",
      fixed: {
          kind: "catcherCrouch",
      },
    },
    /*
     * Fielding a ground ball. Into the position in 0.8 s, held 1 s by default
     * (`seconds`) and back in 0.8 s; provisional
     * (IAutoMovieMotionHumanBaseball).
     */
    {
      group: "sport",
      name: "fieldGrounder",
      template: "baseball",
      fixed: {
          kind: "groundBall",
      },
    },
    /*
     * A batter's stance. Into the position in 0.8 s, held 1 s by default
     * (`seconds`) and back in 0.8 s; provisional
     * (IAutoMovieMotionHumanBaseball).
     */
    {
      group: "sport",
      name: "battingStance",
      template: "baseball",
      fixed: {
          kind: "battingStance",
      },
    },
    /*
     * The ready position of tennis and badminton. Into the position in 0.6 s, the
     * hop or waggle, held 0.6 s by default (`seconds`) and back in 0.6 s
     * (IAutoMovieMotionHumanRacket).
     */
    {
      group: "sport",
      name: "readyPosition",
      template: "racket",
      fixed: {
          kind: "readyPosition",
      },
    },
    /*
     * The split step before a return. Into the position in 0.6 s, the hop or
     * waggle, held 0.6 s by default (`seconds`) and back in 0.6 s
     * (IAutoMovieMotionHumanRacket).
     */
    {
      group: "sport",
      name: "splitStep",
      template: "racket",
      fixed: {
          kind: "splitStep",
      },
    },
    /*
     * Addressing the ball in golf. Into the position in 0.6 s, the hop or waggle,
     * held 0.6 s by default (`seconds`) and back in 0.6 s
     * (IAutoMovieMotionHumanRacket).
     */
    {
      group: "sport",
      name: "golfAddress",
      template: "racket",
      fixed: {
          kind: "golfAddress",
      },
    },
    /*
     * A two-step shuffle to the left in the fighting stance: the `step` law
     * carrying a boxing or kickboxing guard, a boxer's footwork and not a low
     * basketball stance. It is a row of the lexicon (`HUMAN_LEXICON.sport`) and
     * belongs to no family namespace. Two steps of 0.35 s each, about three a
     * second, each half a stance long (IAutoMovieMotionHumanStep).
     */
    {
      group: "sport",
      name: "defensiveSlide",
      template: "step",
      fixed: {
          direction: "left",
          steps: 2,
      },
    },
    /*
     * The chair pose of yoga: a partial squat held five seconds (provisional).
     */
    {
      group: "sport",
      name: "chairPose",
      template: "crouch",
      fixed: {
          depth: "partial",
          hold: 5,
      },
    },
    /*
     * The child's pose of yoga: kneeling, sat back on the heels, ten seconds
     * (provisional).
     */
    {
      group: "sport",
      name: "childsPose",
      template: "kneel",
      fixed: {
          kind: "sitBack",
          hold: 10,
      },
    },
    /*
     * A hip flexor stretch in the half kneel, twenty seconds (provisional).
     */
    {
      group: "sport",
      name: "hipFlexorStretch",
      template: "kneel",
      fixed: {
          kind: "one",
          hold: 20,
      },
    },
    /*
     * The corpse pose of yoga: lying on the back, ten seconds (provisional).
     */
    {
      group: "sport",
      name: "corpsePose",
      template: "lieDown",
      fixed: {
          kind: "supine",
          hold: 10,
      },
    },
    /*
     * A standing hamstring stretch: a bend down to the right foot, held twenty
     * seconds (provisional).
     */
    {
      group: "sport",
      name: "toeTouch",
      template: "bend",
      fixed: {
          target: { kind: "self", region: "footTopRight" },
          hold: 20,
      },
    },
    /*
     * Treading water. Cycles of 1 s, 3 by default: 3 s, in place
     * (swim.CYCLE).
     */
    {
      group: "sport",
      name: "treadWater",
      template: "swim",
      fixed: {
          kind: "treadWater",
      },
    },
    /*
     * Swimming the front crawl. Cycles of 1.4 s, 3 by default: 4.2 s, gliding at
     * 1 m/s (swim.CYCLE).
     */
    {
      group: "sport",
      name: "frontCrawl",
      template: "swim",
      fixed: {
          kind: "frontCrawl",
      },
    },
    /*
     * Swimming the breaststroke. Glides at 0.9 m/s, 3 cycles by default
     * (SwimStroke.strokes, provisional).
     */
    {
      group: "sport",
      name: "breaststroke",
      template: "swim",
      fixed: {
          kind: "breaststroke",
      },
    },
    /*
     * Swimming the backstroke, head first the way the back faced. Cycles of 1.4
     * s, 3 by default: 4.2 s, travelling at 1 m/s head first
     * (SwimStroke.strokes, provisional).
     */
    {
      group: "sport",
      name: "backstroke",
      template: "swim",
      fixed: {
          kind: "backstroke",
      },
    },
    /*
     * Floating on the back. Held on the back at rest with no travel
     * (SwimStroke.strokes).
     */
    {
      group: "sport",
      name: "floating",
      template: "swim",
      fixed: {
          kind: "float",
      },
    },
    /*
     * Tap steps whose strikes sound on the beat's subdivisions.
     */
    {
      group: "sport",
      name: "tap",
      template: "tapDance",
      fixed: {},
    },
    /*
     * A ballet position, pirouette or grand jeté.
     */
    {
      group: "sport",
      name: "ballet",
      template: "balletStep",
      fixed: {},
    },
    /*
     * A street groove: the rock with its hits, or the moonwalk.
     */
    {
      group: "sport",
      name: "streetGroove",
      template: "streetDance",
      fixed: {},
    },
    /*
     * A social group dance: a line, a circle or a conga.
     */
    {
      group: "sport",
      name: "socialDance",
      template: "groupDance",
      fixed: {},
    },
    /*
     * A bear crawl: on the hands and the feet, the knees held off the floor.
     * Default 3 cycles of 1.2 s at a 0.93 m hip (`crawl.CYCLE`, provisional), 3.6
     * s of crawling.
     */
    {
      group: "sportGym",
      name: "bearCrawl",
      template: "crawl",
      fixed: {
          kind: "bear",
      },
    },
    /*
     * Inchworms: folded, the hands walked out to a plank, the feet walked in to
     * the hands, and up. Default 3 cycles of 1.2 s at a 0.93 m hip
     * (`crawl.CYCLE`, provisional), 3.6 s of crawling.
     */
    {
      group: "sportGym",
      name: "inchworm",
      template: "crawl",
      fixed: {
          kind: "inchworm",
      },
    },
    /*
     * Bent-over rows, without the bar. Default 5 repetitions of 2.1 s after a 0.8
     * s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "bentOverRow",
      template: "workout",
      fixed: {
          kind: "bentOverRow",
      },
    },
    /*
     * Curls, without the weight. Default 5 repetitions of 2.1 s after a 0.8 s
     * entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "curl",
      template: "workout",
      fixed: {
          kind: "curl",
      },
    },
    /*
     * Overhead triceps extensions, without the weight. Default 5 repetitions of
     * 2.1 s after a 0.8 s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "tricepsExtension",
      template: "workout",
      fixed: {
          kind: "tricepsExtension",
      },
    },
    /*
     * Lateral raises, without the weights. Default 5 repetitions of 2.1 s after a
     * 0.8 s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "lateralRaise",
      template: "workout",
      fixed: {
          kind: "lateralRaise",
      },
    },
    /*
     * Front raises, without the weights. Default 5 repetitions of 2.1 s after a
     * 0.8 s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "frontRaise",
      template: "workout",
      fixed: {
          kind: "frontRaise",
      },
    },
    /*
     * Shrugs, without the weights. Default 8 repetitions of 1.4 s after a 0.8 s
     * entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "shrug",
      template: "workout",
      fixed: {
          kind: "shrug",
      },
    },
    /*
     * Calf raises. Default 8 repetitions of 1.7 s after a 0 s entry; provisional
     * (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "calfRaise",
      template: "workout",
      fixed: {
          kind: "calfRaise",
      },
    },
    /*
     * Front squats, without the bar. Default 5 repetitions of 3 s after a 0.8 s
     * entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "frontSquat",
      template: "workout",
      fixed: {
          kind: "frontSquat",
      },
    },
    /*
     * Goblet squats, without the bell. Default 5 repetitions of 3 s after a 0.8 s
     * entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "gobletSquat",
      template: "workout",
      fixed: {
          kind: "gobletSquat",
      },
    },
    /*
     * Split squats. Default 5 repetitions of 2.5 s after a 1.2 s entry;
     * provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "splitSquat",
      template: "workout",
      fixed: {
          kind: "splitSquat",
      },
    },
    /*
     * A wall sit that bears on a finite wall named by `on`. Held 30 s after a 1.5
     * s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "wallSit",
      template: "workout",
      fixed: {
          kind: "wallSit",
      },
    },
    /*
     * Romanian deadlifts, without the bar. Default 5 repetitions of 3 s after a
     * 0.8 s entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "romanianDeadlift",
      template: "workout",
      fixed: {
          kind: "romanianDeadlift",
      },
    },
    /*
     * Good mornings, without the bar. Default 5 repetitions of 3 s after a 0.8 s
     * entry; provisional (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "goodMorning",
      template: "workout",
      fixed: {
          kind: "goodMorning",
      },
    },
    /*
     * A power clean as its positions, without the bar. One lift of 3.55 s after a
     * 1 s entry: set 1.3 s, pull 0.45 s, catch 0.5 s, rack 1.3 s; provisional
     * (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "powerClean",
      template: "workout",
      fixed: {
          kind: "powerClean",
      },
    },
    /*
     * A snatch as its positions, without the bar. One lift of 3.9 s after a 1 s
     * entry: set 1.3 s, pull 0.45 s, catch 0.65 s, overhead 1.5 s; provisional
     * (WorkoutGym.KINDS).
     */
    {
      group: "sportGym",
      name: "snatch",
      template: "workout",
      fixed: {
          kind: "snatch",
      },
    },
    /*
     * Pike push-ups. Default 5 repetitions of 2.2 s after a 2 s entry;
     * provisional (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "pikePushUp",
      template: "workout",
      fixed: {
          kind: "pikePushUp",
      },
    },
    /*
     * Supermans. Default 5 repetitions of 3 s after a 2.4 s entry; provisional
     * (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "superman",
      template: "workout",
      fixed: {
          kind: "superman",
      },
    },
    /*
     * Bird dogs. Default 6 repetitions of 3 s after a 2.4 s entry; provisional
     * (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "birdDog",
      template: "workout",
      fixed: {
          kind: "birdDog",
      },
    },
    /*
     * Lying leg raises. Default 6 repetitions of 2.7 s after a 2.4 s entry;
     * provisional (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "lyingLegRaise",
      template: "workout",
      fixed: {
          kind: "lyingLegRaise",
      },
    },
    /*
     * Bicycle crunches. Default 8 repetitions of 1 s after a 2.4 s entry;
     * provisional (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "bicycleCrunch",
      template: "workout",
      fixed: {
          kind: "bicycleCrunch",
      },
    },
    /*
     * Russian twists. Default 8 repetitions of 1 s after a 2.4 s entry;
     * provisional (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "russianTwist",
      template: "workout",
      fixed: {
          kind: "russianTwist",
      },
    },
    /*
     * Dead bugs. Default 6 repetitions of 2.7 s after a 2.4 s entry; provisional
     * (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "deadBug",
      template: "workout",
      fixed: {
          kind: "deadBug",
      },
    },
    /*
     * Step-ups onto the box the composition names (`on`); an imagined one when
     * none is named. Default 5 repetitions of 2.3 s after a 1 s entry;
     * provisional (WorkoutEquipment.KINDS).
     */
    {
      group: "sportGym",
      name: "stepUp",
      template: "workout",
      fixed: {
          kind: "stepUp",
      },
    },
    /*
     * Hip thrusts, the upper back on the bench's edge the composition names
     * (`on`), the performer standing with the back to it. Default 5 repetitions
     * of 2.5 s after a 2.4 s entry; provisional (WorkoutEquipment.KINDS).
     */
    {
      group: "sportGym",
      name: "hipThrust",
      template: "workout",
      fixed: {
          kind: "hipThrust",
      },
    },
    /*
     * Incline push-ups, the hands on the bench the composition names (`on`).
     * Default 5 repetitions of 2 s after a 1.5 s entry; provisional
     * (WorkoutEquipment.KINDS).
     */
    {
      group: "sportGym",
      name: "inclinePushUp",
      template: "workout",
      fixed: {
          kind: "inclinePushUp",
      },
    },
    /*
     * Decline push-ups, the toes on the bench the composition names (`on`).
     * Default 5 repetitions of 2 s after a 1.5 s entry; provisional
     * (WorkoutEquipment.KINDS).
     */
    {
      group: "sportGym",
      name: "declinePushUp",
      template: "workout",
      fixed: {
          kind: "declinePushUp",
      },
    },
    /*
     * Dips, the bars not shown. Default 5 repetitions of 2.3 s after a 1 s entry;
     * provisional (WorkoutBodyweight.KINDS).
     */
    {
      group: "sportGym",
      name: "dip",
      template: "workout",
      fixed: {
          kind: "dip",
      },
    },
    /*
     * A farmer's walk: a slow walk with the arms still, carrying what both hands
     * took before it (a kettlebell or a dumbbell in each), so the arms hang and
     * do not swing (provisional: no arm swing, as a loaded carry is taught). The
     * composition gives where to. The `slow` walk's speed, about 0.82 m/s at the
     * reference hip (IAutoMovieMotionHumanWalkParams.pace).
     */
    {
      group: "sportCarry",
      name: "farmersWalk",
      template: "walk",
      fixed: {
          pace: "slow",
          armSwing: 0,
      },
    },
    /*
     * The loads of a farmer's walk held at the sides with the arms hanging,
     * performed over `farmersWalk`: the composition names the prop in each hand
     * and how long.
     */
    {
      group: "sportCarry",
      name: "farmersHold",
      template: "carryHang",
      fixed: {},
    },
    /*
     * A sled push: the handles of a pushed load held in both hands through a slow
     * walk, the trunk leaning as measured pushers do at the handles' height
     * (`pushSledStance`). The composition gives the sled and where to.
     */
    {
      group: "sportCarry",
      name: "sledPush",
      template: "pushSled",
      fixed: {},
    },
    /*
     * A forward roll: crouch, roll over the back forward, rise on the feet.
     * Crouches and rises in about 0.7 s each, with about 1.1 s for the turn.
     * Skill and seed vary those provisional times.
     */
    {
      group: "floorRoll",
      name: "forwardRoll",
      template: "roll",
      fixed: {
          direction: "forward",
      },
    },
    /*
     * A backward roll: crouch, roll over the back backward, rise on the feet.
     * Crouches and rises in about 0.7 s each, with about 1.1 s for the turn.
     * Skill and seed vary those provisional times.
     */
    {
      group: "floorRoll",
      name: "backwardRoll",
      template: "roll",
      fixed: {
          direction: "backward",
      },
    },
    /*
     * A goalkeeper's dive to the left: off the feet to the side, landing on the
     * side with the hip and the lower hand on the floor. Crouches 0.3 s, flies
     * 0.45 s and rests 0.6 s (1.35 s in all), the hips moving 0.8 statures to the
     * side (`dive.PHASES`, `dive.REACH`, provisional).
     */
    {
      group: "floorFall",
      name: "goalkeeperDiveLeft",
      template: "dive",
      fixed: {
          kind: "dive",
          ...HUMAN_FALL_GOALKEEPER_DIVE_LEFT,
      },
    },
    /*
     * A goalkeeper's dive to the right. Crouches 0.3 s, flies 0.45 s and rests
     * 0.6 s (1.35 s in all), the hips moving 0.8 statures to the side
     * (`dive.PHASES`, `dive.REACH`, provisional).
     */
    {
      group: "floorFall",
      name: "goalkeeperDiveRight",
      template: "dive",
      fixed: {
          kind: "dive",
          ...HUMAN_FALL_GOALKEEPER_DIVE_RIGHT,
      },
    },
    /*
     * A sliding tackle: leaning back onto the hip and sliding forward with the
     * lead leg reaching ahead. Crouches 0.2 s, slides 0.8 s and rests 0.5 s (1.5
     * s in all), the hips sliding 0.7 statures forward (`dive.PHASES`,
     * `dive.REACH`, provisional).
     */
    {
      group: "floorFall",
      name: "slidingTackle",
      template: "dive",
      fixed: {
          kind: "slide",
      },
    },
    /*
     * Scramble up onto a ledge: the palms on its top, a knee up onto its edge,
     * the other foot up, standing on it. Each of its 4 stances takes
     * `support.SECONDS`, 1 s, so about 4 s (provisional: no timing study);
     * getting onto a ledge, a wall, a table.
     */
    {
      group: "support",
      name: "scramble",
      template: "support",
      fixed: HUMAN_SUPPORT_SCRAMBLE,
    },
    /*
     * Slide off a table's edge: seated upright on it with the hands beside the
     * seat, the feet down to the floor, standing. Each of its 3 stances takes
     * `support.SECONDS`, 1 s, so about 3 s (provisional: no timing study);
     * getting down from a table or a counter.
     */
    {
      group: "support",
      name: "slideOff",
      template: "support",
      fixed: HUMAN_SUPPORT_SLIDE_OFF,
    },
    /*
     * A baseball pitch, a crow-hop throw or a javelin throw: overarm. The windup
     * is not planned. Overarm: release 20 degrees above the horizontal after a
     * 0.5 s windup. A farther target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "pitch",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_PITCH,
    },
    /*
     * A softball pitch or a bowling delivery: underarm. The windmill is not
     * planned. Underarm: release 40 degrees after a 0.45 s windup. A farther
     * target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "underarmPitch",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_UNDERARM_PITCH,
    },
    /*
     * A fastpitch softball delivery with an underhand windmill. Release 2 degrees
     * after a 0.64 s windup. A farther target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "softballWindmill",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_SOFTBALL_WINDMILL,
    },
    /*
     * A high cricket release directed toward the authored pitch bounce. Release 4
     * degrees below the horizontal after a 0.42 s windup. A farther target is a
     * faster throw.
     */
    {
      group: "sportThrow",
      name: "cricketBowl",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_CRICKET_BOWL,
    },
    /*
     * The low delivery of a one-handed ten-pin bowling approach. Release 1 degree
     * below the horizontal after a 0.58 s windup, along the lane. A farther
     * target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "bowlingDelivery",
      template: "throwObject",
      fixed: HUMAN_BOWLING_DELIVERY,
    },
    /*
     * A one-hand push pass, a free throw or a shot put (the two-hand chest and
     * bounce passes are `ballSport` kinds `chestPass` and `bouncePass`): a push
     * from before the chest. The leap of a jump shot and the glide of a shot put
     * are not planned. Toss: release 50 degrees after a 0.35 s windup. A farther
     * target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "pushPass",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_PUSH_PASS,
    },
    /*
     * Rugby pass with a two-hand release to the receiver's mark. Release 18
     * degrees after a 0.3 s windup. A farther target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "rugbyPass",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_RUGBY_PASS,
    },
    /*
     * Overarm gridiron pass. Release 17 degrees after a 0.45 s windup. A farther
     * target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "gridironPass",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_GRIDIRON_PASS,
    },
    /*
     * Gridiron snap from a folded stance. Release 22 degrees after a 0.24 s
     * windup. A farther target is a faster throw.
     */
    {
      group: "sportThrow",
      name: "gridironSnap",
      template: "throwObject",
      fixed: HUMAN_THROWCATCH_GRIDIRON_SNAP,
    },
    /*
     * A catch of a fly ball or a thrown ball in one hand.
     */
    {
      group: "sportThrow",
      name: "gloveCatch",
      template: "catchObject",
      fixed: HUMAN_THROWCATCH_GLOVE_CATCH,
    },
    /*
     * A goalkeeper's or a receiver's catch in both hands.
     */
    {
      group: "sportThrow",
      name: "twoHandCatch",
      template: "catchObject",
      fixed: HUMAN_THROWCATCH_TWO_HAND_CATCH,
    },
    /*
     * A football pass, shot, cross or punt with the right foot; the composition
     * gives the ball and where it goes.
     */
    {
      group: "sportThrow",
      name: "kickRight",
      template: "kickBall",
      fixed: HUMAN_THROWCATCH_KICK_RIGHT,
    },
    /*
     * The same with the left foot.
     */
    {
      group: "sportThrow",
      name: "kickLeft",
      template: "kickBall",
      fixed: HUMAN_THROWCATCH_KICK_LEFT,
    },
    /*
     * A rebound, a block, a long jump or a hurdle clearance: a jump to the place
     * the composition gives. The run-up is a run before it; a hurdle's trail leg
     * is not planned, and a high jump's arch over the bar is
     * `HumanGymnastics.fosburyFlop`.
     */
    {
      group: "sportThrow",
      name: "leap",
      template: "jump",
      fixed: {},
    },
    /*
     * A box jump: a jump onto a box, landing on its top. The composition gives
     * `to` as the top's place with its height as `y`, `on` as the box's prop, and
     * an `apex` above the climb.
     */
    {
      group: "sportThrow",
      name: "boxJump",
      template: "jump",
      fixed: {},
    },
    /*
     * A forward salto to the place the composition gives: one turn in the flight,
     * the body not tucked.
     */
    {
      group: "sportThrow",
      name: "frontSalto",
      template: "salto",
      fixed: {
          way: "forward",
      },
    },
    /*
     * A backward salto to the place the composition gives.
     */
    {
      group: "sportThrow",
      name: "backSalto",
      template: "salto",
      fixed: {
          way: "backward",
      },
    },
    /*
     * A cartwheel to the performer's left: one sideways turn over a foot, the two
     * hands and the other foot. Takes 1.6 s by default (`cartwheel.SECONDS`,
     * provisional).
     */
    {
      group: "sportThrow",
      name: "cartwheelLeft",
      template: "cartwheel",
      fixed: {
          to: "left",
      },
    },
    /*
     * Capoeira's aú: a cartwheel to the left through both hands. Takes 1.6 s by
     * default (`cartwheel.SECONDS`, provisional).
     */
    {
      group: "sportThrow",
      name: "au",
      template: "cartwheel",
      fixed: {
          to: "left",
      },
    },
    /*
     * A cartwheel to the performer's right. Takes 1.6 s by default
     * (`cartwheel.SECONDS`, provisional).
     */
    {
      group: "sportThrow",
      name: "cartwheelRight",
      template: "cartwheel",
      fixed: {
          to: "right",
      },
    },
    /*
     * A sprint: the acceleration out of the start, a base run or a run-up, at
     * sprint pace. The `sprint` run: about 6.8 m/s at the reference hip
     * (IAutoMovieMotionHumanRun.IParams.pace); a start, a charge or a
     * finish.
     */
    {
      group: "sportThrow",
      name: "dash",
      template: "run",
      fixed: { pace: "sprint" },
    },
    /*
     * Push-ups. Default 5 repetitions of 2 s after a 1.5 s entry; provisional
     * (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "pushUp",
      template: "workout",
      fixed: {
          kind: "pushUp",
      },
    },
    /*
     * Wide push-ups. Default 5 repetitions of 2 s after a 1.5 s entry;
     * provisional (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "widePushUp",
      template: "workout",
      fixed: {
          kind: "widePushUp",
      },
    },
    /*
     * A plank on the straight arms. Held 30 s after a 1.5 s entry; provisional
     * (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "plank",
      template: "workout",
      fixed: { kind: "plank" },
    },
    /*
     * Mountain climbers. Default 8 repetitions of 0.6 s after a 1.5 s entry;
     * provisional (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "mountainClimber",
      template: "workout",
      fixed: {
          kind: "mountainClimber",
      },
    },
    /*
     * Burpees, without the jump. Default 3 repetitions of 1.1 s after a 0.8 s
     * entry; provisional (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "burpee",
      template: "workout",
      fixed: {
          kind: "burpee",
      },
    },
    /*
     * The downward dog of yoga. Held 15 s after a 2 s entry; provisional
     * (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "downwardDog",
      template: "workout",
      fixed: {
          kind: "downwardDog",
      },
    },
    /*
     * The cobra of yoga. Held 10 s after a 2.4 s entry; provisional
     * (WorkoutFloor.KINDS).
     */
    {
      group: "sportWorkout",
      name: "cobra",
      template: "workout",
      fixed: { kind: "cobra" },
    },
    /*
     * Sit-ups. Default 5 repetitions of 2 s after a 2.4 s entry; provisional
     * (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "sitUp",
      template: "workout",
      fixed: { kind: "sitUp" },
    },
    /*
     * Crunches. Default 8 repetitions of 1.6 s after a 2.4 s entry; provisional
     * (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "crunch",
      template: "workout",
      fixed: {
          kind: "crunch",
      },
    },
    /*
     * Glute bridges. Default 5 repetitions of 3 s after a 2.4 s entry;
     * provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "gluteBridge",
      template: "workout",
      fixed: {
          kind: "gluteBridge",
      },
    },
    /*
     * A partner's hamstring stretch, the stretched person's part. Held 20 s after
     * a 2.4 s entry; provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "pnfHamstring",
      template: "workout",
      fixed: {
          kind: "pnfHamstring",
      },
    },
    /*
     * A side plank. Held 20 s after a 2.4 s entry; provisional
     * (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "sidePlank",
      template: "workout",
      fixed: {
          kind: "sidePlank",
      },
    },
    /*
     * The seated forward fold of yoga, and the seated hamstring stretch. Held 20
     * s after a 2 s entry; provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "seatedFold",
      template: "workout",
      fixed: {
          kind: "seatedFold",
      },
    },
    /*
     * The hurdler's hamstring stretch. Held 20 s after a 2 s entry; provisional
     * (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "hurdlerStretch",
      template: "workout",
      fixed: {
          kind: "hurdlerStretch",
      },
    },
    /*
     * A bench press, without its bar and bench. Default 5 repetitions of 2.5 s
     * after a 2.4 s entry; provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "benchPress",
      template: "workout",
      fixed: {
          kind: "benchPress",
      },
    },
    /*
     * Rowing on a machine. Default 5 repetitions of 2.2 s after a 2 s entry;
     * provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "rowing",
      template: "workout",
      fixed: {
          kind: "rowing",
      },
    },
    /*
     * Pedalling a stationary bicycle. Default 8 repetitions of 0.8 s after a 2 s
     * entry; provisional (WorkoutLying.KINDS).
     */
    {
      group: "sportWorkout",
      name: "cycling",
      template: "workout",
      fixed: {
          kind: "cycling",
      },
    },
    /*
     * Deadlifts, without the bar. Default 5 repetitions of 2.7 s after a 0 s
     * entry; provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "deadlift",
      template: "workout",
      fixed: {
          kind: "deadlift",
      },
    },
    /*
     * Back squats, without the bar. Default 5 repetitions of 3 s after a 0.8 s
     * entry; provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "backSquat",
      template: "workout",
      fixed: {
          kind: "backSquat",
      },
    },
    /*
     * Kettlebell swings, without the bell. Default 8 repetitions of 0.9 s after a
     * 0.8 s entry; provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "kettlebellSwing",
      template: "workout",
      fixed: {
          kind: "kettlebellSwing",
      },
    },
    /*
     * Overhead presses, without the bar. Default 5 repetitions of 2 s after a 0.8
     * s entry; provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "overheadPress",
      template: "workout",
      fixed: {
          kind: "overheadPress",
      },
    },
    /*
     * Arm circles. Default 5 repetitions of 1.4 s after a 0.3 s entry;
     * provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "armCircles",
      template: "workout",
      fixed: {
          kind: "armCircles",
      },
    },
    /*
     * Leg swings. Default 6 repetitions of 1.3 s after a 0 s entry; provisional
     * (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "legSwings",
      template: "workout",
      fixed: {
          kind: "legSwings",
      },
    },
    /*
     * Butt kicks in place. Default 8 repetitions of 0.4 s after a 0 s entry;
     * provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "buttKicks",
      template: "workout",
      fixed: {
          kind: "buttKicks",
      },
    },
    /*
     * The A-skip in place: the knees driven up in turn.
     */
    {
      group: "sportWorkout",
      name: "aSkip",
      template: "exercise",
      fixed: {
          kind: "highKnees",
      },
    },
    /*
     * The B-skip in place. Default 6 repetitions of 0.65 s after a 0 s entry;
     * provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "bSkip",
      template: "workout",
      fixed: { kind: "bSkip" },
    },
    /*
     * Strides: a run at an easy fast pace to the place the composition gives.
     */
    {
      group: "sportWorkout",
      name: "strides",
      template: "run",
      fixed: { pace: "run" },
    },
    /*
     * Skipping rope, the rope not shown. Default 10 repetitions of 0.3 s after a
     * 0.3 s entry; provisional (WorkoutStanding.KINDS).
     */
    {
      group: "sportWorkout",
      name: "jumpRope",
      template: "workout",
      fixed: {
          kind: "jumpRope",
      },
    },
    /*
     * A standing calf stretch.
     */
    {
      group: "sportWorkout",
      name: "calfStretch",
      template: "workout",
      fixed: {
          kind: "calfStretch",
      },
    },
    /*
     * A chest stretch.
     */
    {
      group: "sportWorkout",
      name: "chestStretch",
      template: "workout",
      fixed: {
          kind: "chestStretch",
      },
    },
    /*
     * A triceps stretch.
     */
    {
      group: "sportWorkout",
      name: "tricepsStretch",
      template: "workout",
      fixed: {
          kind: "tricepsStretch",
      },
    },
    /*
     * A lunge with a twist, in place.
     */
    {
      group: "sportWorkout",
      name: "lungeTwist",
      template: "workout",
      fixed: {
          kind: "lungeTwist",
      },
    },
    /*
     * The mountain pose of yoga: standing still ten seconds (provisional).
     */
    {
      group: "sportWorkout",
      name: "mountainPose",
      template: "stand",
      fixed: HUMAN_STANCE_MOUNTAIN_POSE,
    },
    /*
     * Warrior I of yoga.
     */
    {
      group: "sportWorkout",
      name: "warriorOne",
      template: "workout",
      fixed: {
          kind: "warriorOne",
      },
    },
    /*
     * Warrior II of yoga.
     */
    {
      group: "sportWorkout",
      name: "warriorTwo",
      template: "workout",
      fixed: {
          kind: "warriorTwo",
      },
    },
    /*
     * The standing half of a sun salutation; the plank, the cobra and the dog
     * complete the flow as their own rows.
     */
    {
      group: "sportWorkout",
      name: "sunSalutation",
      template: "workout",
      fixed: {
          kind: "sunSalutation",
      },
    },
    /*
     * The triangle of yoga.
     */
    {
      group: "sportWorkout",
      name: "triangle",
      template: "workout",
      fixed: {
          kind: "triangle",
      },
    },
    /*
     * Karate's front stance.
     */
    {
      group: "sportWorkout",
      name: "frontStance",
      template: "workout",
      fixed: {
          kind: "frontStance",
      },
    },
    /*
     * Karate's low block.
     */
    {
      group: "sportWorkout",
      name: "lowBlock",
      template: "workout",
      fixed: {
          kind: "lowBlock",
      },
    },
    /*
     * Karate's rising block.
     */
    {
      group: "sportWorkout",
      name: "risingBlock",
      template: "workout",
      fixed: {
          kind: "risingBlock",
      },
    },
    /*
     * A football header, the ball not moved.
     */
    {
      group: "sportWorkout",
      name: "header",
      template: "workout",
      fixed: {
          kind: "header",
      },
    },
    /*
     * A chest trap, the ball not moved.
     */
    {
      group: "sportWorkout",
      name: "chestTrap",
      template: "workout",
      fixed: {
          kind: "chestTrap",
      },
    },
    /*
     * A thigh trap, the ball not moved.
     */
    {
      group: "sportWorkout",
      name: "thighTrap",
      template: "workout",
      fixed: {
          kind: "thighTrap",
      },
    },
    /*
     * A dancer's full turn.
     */
    {
      group: "sportWorkout",
      name: "spin",
      template: "workout",
      fixed: { kind: "spin" },
    },
    /*
     * The follower's underarm turn.
     */
    {
      group: "sportWorkout",
      name: "underarmTurn",
      template: "workout",
      fixed: {
          kind: "underarmTurn",
      },
    },
    /*
     * One turn of a hammer or discus thrower.
     */
    {
      group: "sportWorkout",
      name: "hammerTurn",
      template: "workout",
      fixed: {
          kind: "hammerTurn",
      },
    },
    /*
     * A ballroom closed hold.
     */
    {
      group: "sportWorkout",
      name: "closedHold",
      template: "workout",
      fixed: {
          kind: "closedHold",
      },
    },
    /*
     * A ballet arabesque on the left foot.
     */
    {
      group: "sportWorkout",
      name: "arabesque",
      template: "workout",
      fixed: {
          kind: "arabesque",
      },
    },
    /*
     * A breaking baby freeze on both hands. Held 2 s after a 1.5 s entry;
     * provisional (WorkoutDance.KINDS).
     */
    {
      group: "sportWorkout",
      name: "babyFreeze",
      template: "workout",
      fixed: {
          kind: "babyFreeze",
      },
    },
    /*
     * A street rock with chest and head isolations.
     */
    {
      group: "sportWorkout",
      name: "streetRock",
      template: "workout",
      fixed: {
          kind: "streetRock",
      },
    },
    /*
     * A dead hang from a bar. Held 10 s after a 1 s entry; provisional
     * (WorkoutHanging.KINDS).
     */
    {
      group: "sportWorkout",
      name: "deadHang",
      template: "workout",
      fixed: {
          kind: "deadHang",
      },
    },
    /*
     * Pull-ups. Default 3 repetitions of 2.5 s after a 1 s entry; provisional
     * (WorkoutHanging.KINDS).
     */
    {
      group: "sportWorkout",
      name: "pullUp",
      template: "workout",
      fixed: {
          kind: "pullUp",
      },
    },
    /*
     * Chin-ups. Default 3 repetitions of 2.5 s after a 1 s entry; provisional
     * (WorkoutHanging.KINDS).
     */
    {
      group: "sportWorkout",
      name: "chinUp",
      template: "workout",
      fixed: {
          kind: "chinUp",
      },
    },
    /*
     * Hanging knee raises. Default 5 repetitions of 2 s after a 1 s entry;
     * provisional (WorkoutHanging.KINDS).
     */
    {
      group: "sportWorkout",
      name: "kneeRaise",
      template: "workout",
      fixed: {
          kind: "kneeRaise",
      },
    },
    /*
     * A round-off leading with the left hand, landing on both feet facing back.
     * Takes 1.2 s by default (`roundOff.SECONDS`, provisional).
     */
    {
      group: "gymnastics",
      name: "roundOffLeft",
      template: "roundOff",
      fixed: HUMAN_ACROBATICS_ROUND_OFF_LEFT,
    },
    /*
     * A round-off leading with the right hand. Takes 1.2 s by default
     * (`roundOff.SECONDS`, provisional).
     */
    {
      group: "gymnastics",
      name: "roundOffRight",
      template: "roundOff",
      fixed: HUMAN_ACROBATICS_ROUND_OFF_RIGHT,
    },
    /*
     * A front handspring on the floor, lunging on the left leg; the composition
     * may lead with the right.
     */
    {
      group: "gymnastics",
      name: "frontHandspring",
      template: "handspring",
      fixed: {},
    },
    /*
     * A handspring vault: the hands on the top of the prop the composition names
     * as `on`.
     */
    {
      group: "gymnastics",
      name: "handspringVault",
      template: "vault",
      fixed: {},
    },
    /*
     * A two-hand box vault: the hands on the near edge of the top of the box the
     * composition names as `on`, the body tucked over them and flying to land
     * beyond its far edge.
     */
    {
      group: "gymnastics",
      name: "boxVault",
      template: "squatVault",
      fixed: {},
    },
    /*
     * A Fosbury flop over the bar the composition sets, onto its landing place.
     */
    {
      group: "gymnastics",
      name: "fosburyFlop",
      template: "highJump",
      fixed: {},
    },
    /*
     * A vault on the pole the hand holds, out of a run.
     */
    {
      group: "gymnastics",
      name: "vaultOnPole",
      template: "poleVault",
      fixed: {},
    },
    /*
     * A long jump out of a run into the sand of the pit the composition names, to
     * the distance it gives.
     */
    {
      group: "gymnastics",
      name: "longJump",
      template: "horizontalJump",
      fixed: {},
    },
    /*
     * A hurdle cleared out of a run, landing on the lead foot for the run to take
     * the stride on.
     */
    {
      group: "gymnastics",
      name: "hurdleClear",
      template: "hurdleClearLaw",
      fixed: {},
    },
    /*
     * A shot, discus or hammer thrown from a circle, or a javelin thrown out of a
     * run, to the distance the composition gives. The delivery takes 0.25 s from
     * the end of the turn to the release and the recovery 0.8 s
     * (`fieldThrow.DELIVER`, `fieldThrow.RECOVER`, provisional); the throw's
     * speed follows from the distance.
     */
    {
      group: "gymnastics",
      name: "fieldThrow",
      template: "fieldThrowLaw",
      fixed: {},
    },
    /*
     * A walk heel to toe along a beam or a rope, arms out for balance. A step
     * takes 0.9 s, a careful balance walk's (`lineWalk.PERIOD`, provisional),
     * about 67 steps a minute.
     */
    {
      group: "gymnastics",
      name: "lineWalk",
      template: "lineWalkLaw",
      fixed: {},
    },
    /*
     * Toss juggling: a cascade or a shower.
     */
    {
      group: "gymnastics",
      name: "juggling",
      template: "juggle",
      fixed: {},
    },
    /*
     * A walk on stilts. A step takes 0.8 s and is 0.35 hip heights long
     * (`stiltWalk.PERIOD`, `stiltWalk.STEP`, provisional), so about 0.4 m/s at
     * the reference hip.
     */
    {
      group: "gymnastics",
      name: "stilts",
      template: "stiltWalk",
      fixed: {},
    },
    /*
     * Bouncing on a trampoline. Four bounces by default, the bed returning 0.9 of
     * the energy (`trampolineBounce.KEEP`, provisional).
     */
    {
      group: "gymnastics",
      name: "trampoline",
      template: "trampolineBounce",
      fixed: {},
    },
    /*
     * Draw: take the holstered firearm by its grip, the bore continuing the
     * forearm, and lift it clear. The composition gives the firearm (`prop`).
     */
    {
      group: "weaponFirearm",
      name: "drawFirearm",
      template: "pickUp",
      fixed: HUMAN_FIREARM_DRAW,
    },
    /*
     * Holster: put the firearm back where the composition says its holster holds
     * it (`prop` and `at`).
     */
    {
      group: "weaponFirearm",
      name: "holsterFirearm",
      template: "putDown",
      fixed: {},
    },
    /*
     * A club or a bat swung level at a person or a thing.
     */
    {
      group: "weaponMelee",
      name: "clubSwing",
      template: "swordCut",
      fixed: HUMAN_BLADE_CLUB_SWING,
    },
    /*
     * A club or a baton brought down from overhead.
     */
    {
      group: "weaponMelee",
      name: "clubStrike",
      template: "swordCut",
      fixed: HUMAN_BLADE_CLUB_STRIKE,
    },
    /*
     * A knife slashed across from the knife hand's side.
     */
    {
      group: "weaponMelee",
      name: "knifeSlash",
      template: "swordCut",
      fixed: {
          from: "forehand",
      },
    },
    /*
     * A knife slashed back across from the off side.
     */
    {
      group: "weaponMelee",
      name: "knifeBackslash",
      template: "swordCut",
      fixed: {
          from: "backhand",
      },
    },
    /*
     * A knife driven forward, the point first, with the least advance that
     * reaches.
     */
    {
      group: "weaponMelee",
      name: "knifeStab",
      template: "swordThrust",
      fixed: {},
    },
    /*
     * A knife held point down (taken by its `reverseGrip`) and driven down from
     * overhead.
     */
    {
      group: "weaponMelee",
      name: "stabOverhand",
      template: "swordCut",
      fixed: {
          from: "above",
      },
    },
    /*
     * A reload: the support hand's palm pressed once to the magazine well the
     * composition names.
     */
    {
      group: "weaponMelee",
      name: "reloadFirearm",
      template: "touch",
      fixed: HUMAN_BLADE_RELOAD,
    },
    /*
     * Touch typing: a text on a keyboard, both hands, each letter by the digit
     * the home-row chart assigns; one letter every 0.5 s at novice skill to 0.15
     * s at elite (manipulate, Salthouse 1986).
     */
    {
      group: "manipulate",
      name: "type",
      template: "manipulate",
      fixed: { hand: "both" },
    },
    /*
     * Two-finger typing: a text on a keyboard, each key pressed by the forefinger
     * of the hand on its side, `typeText`'s act as a row of the keyed sequence.
     */
    {
      group: "manipulate",
      name: "typeTwoFinger",
      template: "manipulate",
      fixed: {
          hand: "both",
          digit: "index",
      },
    },
    /*
     * Playing a keyboard instrument: both hands, each note's digit by the
     * fingering that keeps the hands still unless the score names it. One note
     * every 0.5 s at novice skill to 0.15 s at elite (manipulate,
     * Salthouse 1986, a typing interval used for want of a measured piano one:
     * provisional) unless the notes give their times (`at`); playing a piece.
     */
    {
      group: "manipulate",
      name: "play",
      template: "manipulate",
      fixed: { hand: "both" },
    },
    /*
     * Fretting a guitar: the left hand's digits on the fret sites, the fingering
     * keeping the hand still (Handrix's outcome, ElKoura and Singh 2003). The
     * chord or note times are the score's `at`, or the skill interval of
     * `manipulate` (0.5 s novice to 0.15 s elite, provisional for guitar);
     * playing guitar.
     */
    {
      group: "manipulate",
      name: "fret",
      template: "manipulate",
      fixed: { hand: "left" },
    },
    /*
     * Strumming or plucking: the right hand's digits across the string sites. The
     * strum times are the score's `at`, or the skill interval of `manipulate`
     * (0.5 s novice to 0.15 s elite, provisional for guitar); strumming a chord.
     */
    {
      group: "manipulate",
      name: "strum",
      template: "manipulate",
      fixed: {
          hand: "right",
      },
    },
    /*
     * Dialling: the right forefinger on each key in turn; one key every 0.5 s at
     * novice skill to 0.15 s at elite (manipulate, Salthouse 1986) unless
     * the contacts give their times.
     */
    {
      group: "manipulate",
      name: "dial",
      template: "manipulate",
      fixed: {
          hand: "right",
          digit: "index",
      },
    },
    /*
     * A key or a cap turned about its own axis by the wrist, the grip held. A
     * quarter turn takes 0.6 s, longer or shorter in proportion to the angle
     * (provisional: no measured time); a key, a cap, a doorknob.
     */
    {
      group: "regrasp",
      name: "twist",
      template: "regrasp",
      fixed: { kind: "twist" },
    },
    /*
     * The object shifted in the still hand to another of its grips. A grip change
     * takes 0.6 s (provisional); shifting a tool or a pen in the hand.
     */
    {
      group: "regrasp",
      name: "regrip",
      template: "regrasp",
      fixed: {
          kind: "regrip",
      },
    },
    /*
     * A small round object rolled across the fingers. A roll across the fingers
     * takes 0.6 s (provisional); fidgeting with a coin or a ball.
     */
    {
      group: "regrasp",
      name: "roll",
      template: "regrasp",
      fixed: { kind: "roll" },
    },
    /*
     * A wave: the open hand oscillates out and in, raised beside the head, palm
     * forward.
     */
    {
      group: "upperPhrase",
      name: "waveHand",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_WAVE_HAND,
    },
    /*
     * A raised hand: the open hand visits a place above the shoulder, palm
     * forward, and holds it.
     */
    {
      group: "upperPhrase",
      name: "raiseHandHigh",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH,
    },
    /*
     * A stop sign: the open hand held out ahead at shoulder height, palm forward.
     */
    {
      group: "upperPhrase",
      name: "stopHand",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_STOP_HAND,
    },
    /*
     * A point: the forefinger's tip visits a place on the target's line, the hand
     * pointing.
     */
    {
      group: "upperPhrase",
      name: "pointAt",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_POINT_AT,
    },
    /*
     * A tap: the fingertips visit the target with no hold.
     */
    {
      group: "upperPhrase",
      name: "tapOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_TAP_ON,
    },
    /*
     * A press: the palm visits the target and holds.
     */
    {
      group: "upperPhrase",
      name: "pressOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_PRESS_ON,
    },
    /*
     * A rub: the palm oscillates across the target.
     */
    {
      group: "upperPhrase",
      name: "rubOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_RUB_ON,
    },
    /*
     * A stroke: the palm draws down along the target.
     */
    {
      group: "upperPhrase",
      name: "strokeDown",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_STROKE_DOWN,
    },
    /*
     * Hand on the hip: the palm visits the near hip and stays.
     */
    {
      group: "upperPhrase",
      name: "handOnHip",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAND_ON_HIP,
    },
    /*
     * Chin in hand: the fist visits the chin and stays.
     */
    {
      group: "upperPhrase",
      name: "chinOnFist",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_CHIN_ON_FIST,
    },
    /*
     * Wiping the mouth: the back of the hand draws across the lips.
     */
    {
      group: "upperPhrase",
      name: "wipeMouthAcross",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS,
    },
    /*
     * Wiping a surface: the flat palm oscillates across the target.
     */
    {
      group: "upperPhrase",
      name: "wipeAcross",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_WIPE_ACROSS,
    },
    /*
     * Hammering: the fist that holds the hammer strikes down and back on the
     * target, up and down.
     */
    {
      group: "upperPhrase",
      name: "hammerStrokes",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAMMER_STROKES,
    },
    /*
     * Sawing: the fist that holds the saw draws forward and back over the target.
     */
    {
      group: "upperPhrase",
      name: "sawStrokes",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_SAW_STROKES,
    },
    /*
     * Stirring: the fist that holds the spoon circles out and in over the pot.
     */
    {
      group: "upperPhrase",
      name: "stirStrokes",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_STIR_STROKES,
    },
    /*
     * Putting on a hat: the hand that holds it visits the crown and stays a beat.
     */
    {
      group: "upperPhrase",
      name: "hatOnHead",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAT_ON_HEAD,
    },
    /*
     * Palms up: the open hand held out ahead at waist height, palm up.
     */
    {
      group: "upperPhrase",
      name: "palmUp",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_PALM_UP,
    },
    /*
     * Pushing up one's glasses: the forefinger's tip visits the bridge of the
     * nose.
     */
    {
      group: "upperPhrase",
      name: "glassesUp",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_GLASSES_UP,
    },
    /*
     * Scratching the head: the forefinger's tip oscillates on the crown.
     */
    {
      group: "upperPhrase",
      name: "headScratch",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HEAD_SCRATCH,
    },
    /*
     * A hand to the cheek: the palm visits the cheek and stays a beat.
     */
    {
      group: "upperPhrase",
      name: "cheekInHand",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND,
    },
    /*
     * A hand in the pocket: the fingertips visit the front pocket and stay.
     */
    {
      group: "upperPhrase",
      name: "handInPocket",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAND_IN_POCKET,
    },
    /*
     * A hand behind the head: the palm visits the back of the head and stays.
     */
    {
      group: "upperPhrase",
      name: "handBehindHead",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD,
    },
    /*
     * A phone to the ear: the hand that holds it visits the ear and stays.
     */
    {
      group: "upperPhrase",
      name: "phoneToEar",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_PHONE_TO_EAR,
    },
    /*
     * Brushing the teeth: the hand that holds the brush oscillates before the
     * mouth.
     */
    {
      group: "upperPhrase",
      name: "teethBrushing",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_TEETH_BRUSHING,
    },
    /*
     * Combing: the hand that holds the comb draws it back over the crown.
     */
    {
      group: "upperPhrase",
      name: "hairCombing",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HAIR_COMBING,
    },
    /*
     * Clapping: both palms meet ahead of the chest and part, out and in.
     */
    {
      group: "upperPhrase",
      name: "clapHands",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_CLAP_HANDS,
    },
    /*
     * Rubbing the hands: both palms together ahead of the chest, sliding up and
     * down.
     */
    {
      group: "upperPhrase",
      name: "rubPalms",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_RUB_PALMS,
    },
    /*
     * Hands clasped in front: both palms meet before the abdomen and stay.
     */
    {
      group: "upperPhrase",
      name: "handsTogetherFront",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT,
    },
    /*
     * A cheer: both open hands visit places above and beside the head, palms
     * forward, for a beat.
     */
    {
      group: "upperPhrase",
      name: "cheerHands",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_CHEER_HANDS,
    },
    /*
     * A beckon: the open hand held out ahead, palm up, draws in toward the chest
     * and out again.
     */
    {
      group: "upperPhrase",
      name: "beckonHand",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_BECKON_HAND,
    },
    /*
     * Folding the arms: each hand visits the far arm before the chest, the
     * forearms folded, and stays (the phrase that reaches
     * `HumanStance.armsCrossed`, which holds the rest itself).
     */
    {
      group: "upperPhrase",
      name: "foldArms",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_FOLD_ARMS,
    },
    /*
     * Hands clasped behind: both palms meet behind the lower back and stay.
     */
    {
      group: "upperPhrase",
      name: "handsClaspedBehind",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND,
    },
    /*
     * An arm at rest at the side: the relaxed hand visits a place beside the
     * thigh, palm in, and stays.
     */
    {
      group: "upperPhrase",
      name: "armAtSide",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_ARM_AT_SIDE,
    },
    /*
     * A pat: the flat palm bounces on the target, up and down.
     */
    {
      group: "upperPhrase",
      name: "patOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_PAT_ON,
    },
    /*
     * A squeeze: the hand closes on the target and holds.
     */
    {
      group: "upperPhrase",
      name: "squeezeOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_SQUEEZE_ON,
    },
    /*
     * A hold: the relaxed palm rests on the target and stays.
     */
    {
      group: "upperPhrase",
      name: "holdOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_HOLD_ON,
    },
    /*
     * Drinking: the hand that holds a vessel brings its lip to the mouth and
     * holds it there; the vessel is named as `held`.
     */
    {
      group: "upperPhrase",
      name: "drinkFrom",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_DRINK_FROM,
    },
    /*
     * Eating: the hand that holds a utensil brings the point it names (a fork's
     * `face`) to the mouth for a beat; the utensil is named as `held`.
     */
    {
      group: "upperPhrase",
      name: "eatWith",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_EAT_WITH,
    },
    /*
     * A scratch: the fingertips oscillate in short strokes on the target.
     */
    {
      group: "upperPhrase",
      name: "scratchOn",
      template: "armPhrase",
      fixed: HUMAN_GESTURE_PHRASE_SCRATCH_ON,
    },
    /*
     * `gesture` of kind `wave`: three swings of 0.4 s, a stroke of 1.2 s, plus
     * the preparation and retraction; fits a greeting, a farewell, hailing
     * someone (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureWave",
      template: "gesture",
      fixed: HUMAN_GESTURE_WAVE,
    },
    /*
     * `gesture` of kind `raiseHand`: one raise of 0.5 s, plus the preparation and
     * retraction; fits asking to speak, volunteering, calling for attention
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureRaiseHand",
      template: "gesture",
      fixed: HUMAN_GESTURE_RAISE_HAND,
    },
    /*
     * `gesture` of kind `cheer`: two raises of 0.5 s, a stroke of 1.0 s, both
     * hands, plus the preparation and retraction; fits celebrating, a win,
     * acclaim (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureCheer",
      template: "gesture",
      fixed: HUMAN_GESTURE_CHEER,
    },
    /*
     * `gesture` of kind `stopPalm`: one push of 0.35 s, plus the preparation and
     * retraction; fits halting someone, refusing, "wait"
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureStopPalm",
      template: "gesture",
      fixed: HUMAN_GESTURE_STOP_PALM,
    },
    /*
     * `gesture` of kind `point`: one point of 0.5 s, plus the preparation and
     * retraction; fits showing a thing or a direction to someone
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gesturePoint",
      template: "gesture",
      fixed: HUMAN_GESTURE_POINT,
    },
    /*
     * `gesture` of kind `palmsUp`: one opening of 0.6 s, both hands, plus the
     * preparation and retraction; fits "I do not know", an appeal, offering an
     * explanation (gestureStrokeTables.RHYTHM, `count` repeats the
     * stroke).
     */
    {
      group: "upperGesture",
      name: "gesturePalmsUp",
      template: "gesture",
      fixed: HUMAN_GESTURE_PALMS_UP,
    },
    /*
     * `gesture` of kind `beckon`: two curls of 0.6 s, a stroke of 1.2 s, plus the
     * preparation and retraction; fits calling someone over
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureBeckon",
      template: "gesture",
      fixed: HUMAN_GESTURE_BECKON,
    },
    /*
     * `gesture` of kind `clap`: four claps at 4 a second (Neda et al. 2000), a
     * stroke of 1.0 s, both hands, plus the preparation and retraction; fits
     * applause, a cheer, getting attention (gestureStrokeTables.RHYTHM,
     * `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureClap",
      template: "gesture",
      fixed: HUMAN_GESTURE_CLAP,
    },
    /*
     * `gesture` of kind `rubHands`: three rubs of 0.35 s, a stroke of 1.05 s,
     * both hands, plus the preparation and retraction; fits anticipation, cold,
     * scheming (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureRubHands",
      template: "gesture",
      fixed: HUMAN_GESTURE_RUB_HANDS,
    },
    /*
     * `gesture` of kind `palmsTogether`: one close of 0.8 s, both hands, plus the
     * preparation and retraction; fits a plea, a prayer, thanks
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gesturePalmsTogether",
      template: "gesture",
      fixed: HUMAN_GESTURE_PALMS_TOGETHER,
    },
    /*
     * `gesture` of kind `thumbsDown`: a held sign of 0.8 s, plus the preparation
     * and retraction; fits disapproval, rejection
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureThumbsDown",
      template: "gesture",
      fixed: HUMAN_GESTURE_THUMBS_DOWN,
    },
    /*
     * `gesture` of kind `touchFace`: a held touch of 0.8 s, plus the preparation
     * and retraction; fits thinking, doubt, embarrassment
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureTouchFace",
      template: "gesture",
      fixed: HUMAN_GESTURE_TOUCH_FACE,
    },
    /*
     * `gesture` of kind `pushGlasses`: one push of 0.3 s, plus the preparation
     * and retraction; fits a nervous or studious beat
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gesturePushGlasses",
      template: "gesture",
      fixed: HUMAN_GESTURE_PUSH_GLASSES,
    },
    /*
     * `gesture` of kind `scratchHead`: four scratches of 0.25 s, a stroke of 1.0
     * s, plus the preparation and retraction; fits puzzlement, confusion
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureScratchHead",
      template: "gesture",
      fixed: HUMAN_GESTURE_SCRATCH_HEAD,
    },
    /*
     * `gesture` of kind `shrug`: one shrug of 0.7 s, both shoulders, plus the
     * preparation and retraction; fits indifference, "I do not know"
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureShrug",
      template: "gesture",
      fixed: HUMAN_GESTURE_SHRUG,
    },
    /*
     * `gesture` of kind `nod`: two nods of 0.5 s, a stroke of 1.0 s, plus the
     * preparation and retraction; fits yes, agreement, acknowledgement
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureNod",
      template: "gesture",
      fixed: HUMAN_GESTURE_NOD,
    },
    /*
     * `gesture` of kind `shakeHead`: three turns of 0.45 s, a stroke of 1.35 s,
     * plus the preparation and retraction; fits no, disagreement, disbelief
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureShakeHead",
      template: "gesture",
      fixed: HUMAN_GESTURE_SHAKE_HEAD,
    },
    /*
     * `gesture` of kind `bow`: the trunk goes down at about 50 degrees a second,
     * is held 0.95 s at the deepest (Kawabata et al. 2009) and comes up at about
     * 43 degrees a second; 30 degrees when `depth` is absent, plus the
     * preparation and retraction; fits a greeting of respect, thanks, an apology
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureBow",
      template: "gesture",
      fixed: HUMAN_GESTURE_BOW,
    },
    /*
     * `gesture` of kind `chinLift`: a held pose of 0.8 s, plus the preparation
     * and retraction; fits pride, defiance (gestureStrokeTables.RHYTHM,
     * `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureChinLift",
      template: "gesture",
      fixed: HUMAN_GESTURE_CHIN_LIFT,
    },
    /*
     * `gesture` of kind `squareShoulders`: a held pose of 0.8 s, plus the
     * preparation and retraction; fits resolve, readiness
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureSquareShoulders",
      template: "gesture",
      fixed: HUMAN_GESTURE_SQUARE_SHOULDERS,
    },
    /*
     * `gesture` of kind `slump`: a held pose of 0.8 s, plus the preparation and
     * retraction; fits defeat, exhaustion, dejection
     * (gestureStrokeTables.RHYTHM, `count` repeats the stroke).
     */
    {
      group: "upperGesture",
      name: "gestureSlump",
      template: "gesture",
      fixed: HUMAN_GESTURE_SLUMP,
    },
    /*
     * `rest` with both hands at `side`: the arms hang; a neutral wait, listening;
     * held 2 s after the hands arrive when `seconds` is absent
     * (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restSide",
      template: "rest",
      fixed: HUMAN_STANCE_REST_SIDE,
    },
    /*
     * `rest` with both hands at `pocket`: the hands in the front pockets; idling,
     * casual waiting; held 2 s after the hands arrive when `seconds` is absent
     * (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restPocket",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_IN_POCKETS,
    },
    /*
     * `rest` with both hands at `hip`: the hands on the hips, elbows out;
     * impatience, confidence, surveying; held 2 s after the hands arrive when
     * `seconds` is absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restHip",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_ON_HIPS,
    },
    /*
     * `rest` with both hands at `crossed`: the arms crossed over the chest;
     * waiting, distance, defensiveness; held 2 s after the hands arrive when
     * `seconds` is absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restCrossed",
      template: "rest",
      fixed: HUMAN_STANCE_ARMS_CROSSED,
    },
    /*
     * `rest` with both hands at `claspedFront`: the hands clasped in front;
     * formal waiting, humility; held 2 s after the hands arrive when `seconds` is
     * absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restClaspedFront",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_CLASPED,
    },
    /*
     * `rest` with both hands at `claspedBehind`: the hands clasped behind the
     * back; strolling, at ease, inspecting; held 2 s after the hands arrive when
     * `seconds` is absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restClaspedBehind",
      template: "rest",
      fixed: HUMAN_STANCE_PARADE_REST,
    },
    /*
     * `rest` with both hands at `behindHead`: the hands behind the head;
     * relaxing, stretching; held 2 s after the hands arrive when `seconds` is
     * absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restBehindHead",
      template: "rest",
      fixed: HUMAN_STANCE_HANDS_BEHIND_HEAD,
    },
    /*
     * `rest` with both hands at `chinRest`: the chin on a fist; thinking,
     * boredom; held 2 s after the hands arrive when `seconds` is absent
     * (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restChinRest",
      template: "rest",
      fixed: HUMAN_STANCE_CHIN_REST,
    },
    /*
     * `rest` with both hands at `elbowSupport`: one elbow supported by the other
     * hand; considering, listening; held 2 s after the hands arrive when
     * `seconds` is absent (IAutoMovieMotionHumanRest.IParams).
     */
    {
      group: "upperRest",
      name: "restElbowSupport",
      template: "rest",
      fixed: HUMAN_STANCE_ELBOW_SUPPORT,
    },
    /*
     * `touch` of kind `tap`: 3 taps of 0.3 s, then 0.4 s on the place, in all 1.3
     * s after the reach; a light attention-getting touch on a shoulder or an arm
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchTap",
      template: "touch",
      fixed: HUMAN_TOUCH_TAP,
    },
    /*
     * `touch` of kind `pat`: 3 pats of 0.4 s, then 0.4 s, 1.6 s after the reach;
     * comfort, praise, a friendly pat
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchPat",
      template: "touch",
      fixed: HUMAN_TOUCH_PAT,
    },
    /*
     * `touch` of kind `stroke`: one stroke at a 5 cm/s peak (the pleasant-touch
     * rate, Loken et al. 2009), about 5 s for a 0.2 m hand, then 0.4 s; a caress,
     * soothing (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold`
     * override; provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchStroke",
      template: "touch",
      fixed: HUMAN_TOUCH_STROKE,
    },
    /*
     * `touch` of kind `rub`: 3 rubs of 0.5 s, then 0.4 s, 1.9 s after the reach;
     * warming, soothing, rubbing a shoulder or a back
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchRub",
      template: "touch",
      fixed: HUMAN_TOUCH_RUB,
    },
    /*
     * `touch` of kind `press`: one press of 0.4 s, then held 1.2 s, 1.6 s after
     * the reach; a firm touch, pushing a button on a person, steadying
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchPress",
      template: "touch",
      fixed: HUMAN_TOUCH_PRESS,
    },
    /*
     * `touch` of kind `squeeze`: one squeeze of 0.4 s with the fingers curled 20
     * degrees, held 1.2 s, 1.6 s after the reach; reassurance, a grip on an arm
     * or a hand (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold`
     * override; provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchSqueeze",
      template: "touch",
      fixed: HUMAN_TOUCH_SQUEEZE,
    },
    /*
     * `touch` of kind `hold`: one placement of 0.4 s, then held 1.2 s, 1.6 s
     * after the reach; a hand laid on a shoulder or an arm
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchHold",
      template: "touch",
      fixed: HUMAN_TOUCH_HOLD,
    },
    /*
     * `touch` of kind `scratch`: 3 scratches of 0.2 s with curled fingers, then
     * 0.4 s, 1.0 s after the reach; an itch, scratching the head or an arm
     * (AutoMovieMotionHumanTouchForm.FORMS; `count` and `hold` override;
     * provisional except the stroke).
     */
    {
      group: "upperTouch",
      name: "touchScratch",
      template: "touch",
      fixed: HUMAN_TOUCH_SCRATCH,
    },
    /*
     * `selfAction` of kind `stretch`: both arms overhead, palms up, 6 s in all
     * (the yawn's duration, Provine 1986, unverified); waking, tiredness, relief
     * (selfAction.YAWN).
     */
    {
      group: "upperTouch",
      name: "selfStretch",
      template: "selfAction",
      fixed: {
          kind: "stretch",
      },
    },
    /*
     * `selfAction` of kind `victory`: both fists raised overhead and outside the
     * shoulders, held 0.8 s after the rise; winning, triumph (Hwang and Matsumoto
     * 2014; times provisional, selfAction).
     */
    {
      group: "upperTouch",
      name: "selfVictory",
      template: "selfAction",
      fixed: {
          kind: "victory",
      },
    },
    /*
     * `selfAction` of kind `fistPump`: a fist at eye height dropped a fifth of
     * the arm and raised again 3 times of 0.4 s, 1.2 s in all after the rise; a
     * small win, determination (provisional, selfAction).
     */
    {
      group: "upperTouch",
      name: "selfFistPump",
      template: "selfAction",
      fixed: {
          kind: "fistPump",
      },
    },
    /*
     * `selfAction` of kind `neckRoll`: the head circled through a light share of
     * its range, 2 circles of 1.0 s, 2.0 s in all after the rise; loosening up,
     * tension (provisional, selfAction).
     */
    {
      group: "upperTouch",
      name: "selfNeckRoll",
      template: "selfAction",
      fixed: {
          kind: "neckRoll",
      },
    },
    /*
     * `selfAction` of kind `shoulderRoll`: both shoulders circled through a light
     * share of their range, 2 circles of 1.0 s, 2.0 s in all after the rise;
     * loosening up, tension (provisional, selfAction).
     */
    {
      group: "upperTouch",
      name: "selfShoulderRoll",
      template: "selfAction",
      fixed: {
          kind: "shoulderRoll",
      },
    },
    /*
     * The relaxed index fingertip sweeps from in front of the same-side ear to
     * behind it and retracts. Register the row with `AutoMovieMotionHumanPerformance` and author
     * it by name, optionally selecting `side` or `manner`.
     *
     * The grooming action is described in
     * https://pmc.ncbi.nlm.nih.gov/articles/PMC6137092/. The start and end offsets
     * are provisional shares of arm length. A slightly outward offset clears the
     * head as the fingertip passes the ear landmark.
     */
    {
      group: "upperTouch",
      name: "tuckHair",
      template: "armPhrase",
      fixed: HUMAN_HAND_TO_BODY_TUCK_HAIR,
    },
    /*
     * `handToFace` doing `drink`: held 1.71 s at the mouth (Alt Murphy et al.
     * 2006, healthy controls); drinking a glass or a cup
     * (handToFaceRows.ROWS; the hand's travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceDrink",
      template: "handToFace",
      fixed: {
          kind: "drink",
      },
    },
    /*
     * `handToFace` doing `sip`: held 0.5 s at the mouth, provisional; a taste, a
     * small sip (handToFaceRows.ROWS; the hand's travel to the face comes
     * before).
     */
    {
      group: "upperFace",
      name: "faceSip",
      template: "handToFace",
      fixed: {
          kind: "sip",
      },
    },
    /*
     * `handToFace` doing `eat`: held 0.3 s at the mouth, provisional; a mouthful
     * by hand (handToFaceRows.ROWS; the hand's travel to the face comes
     * before).
     */
    {
      group: "upperFace",
      name: "faceEat",
      template: "handToFace",
      fixed: {
          kind: "eat",
      },
    },
    /*
     * `handToFace` doing `bite`: held 0.4 s at the mouth, provisional; a bite of
     * something held (handToFaceRows.ROWS; the hand's travel to the face
     * comes before).
     */
    {
      group: "upperFace",
      name: "faceBite",
      template: "handToFace",
      fixed: {
          kind: "bite",
      },
    },
    /*
     * `handToFace` doing `phone`: held 3 s at the ear, provisional; a phone call
     * (handToFaceRows.ROWS; the hand's travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "facePhone",
      template: "handToFace",
      fixed: {
          kind: "phone",
      },
    },
    /*
     * `handToFace` doing `read`: held 3 s at the reading distance, provisional; a
     * glance at a sheet or a screen (handToFaceRows.ROWS; the hand's
     * travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceRead",
      template: "handToFace",
      fixed: {
          kind: "read",
      },
    },
    /*
     * `handToFace` doing `brushTeeth`: 8 strokes at the mouth, then 0.2 s,
     * provisional; brushing the teeth (handToFaceRows.ROWS; the hand's
     * travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceBrushTeeth",
      template: "handToFace",
      fixed: {
          kind: "brushTeeth",
      },
    },
    /*
     * `handToFace` doing `comb`: 3 strokes at the temple, then 0.2 s,
     * provisional; combing the hair (handToFaceRows.ROWS; the hand's
     * travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceComb",
      template: "handToFace",
      fixed: {
          kind: "comb",
      },
    },
    /*
     * `handToFace` doing `washFace`: 3 strokes on the cheeks with both palms,
     * then 0.2 s, provisional; washing the face (handToFaceRows.ROWS; the
     * hand's travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceWashFace",
      template: "handToFace",
      fixed: {
          kind: "washFace",
      },
    },
    /*
     * `handToFace` doing `wipeMouth`: 2 strokes across the mouth, then 0.2 s,
     * provisional; wiping the mouth (handToFaceRows.ROWS; the hand's
     * travel to the face comes before).
     */
    {
      group: "upperFace",
      name: "faceWipeMouth",
      template: "handToFace",
      fixed: {
          kind: "wipeMouth",
      },
    },
    /*
     * `handToFace` doing `pinchNose`: held 1 s at the nose, provisional; a diver
     * equalizing (handToFaceRows.ROWS; the hand's travel to the face comes
     * before).
     */
    {
      group: "upperFace",
      name: "facePinchNose",
      template: "handToFace",
      fixed: {
          kind: "pinchNose",
      },
    },
    /*
     * `dress` putting on a `hat`. The hand reaches the head in the free-space
     * time of its travel, strokes the hat on, holds it a moment and returns
     * (`dress`; no timing study, provisional); a hat on or off, a greeting.
     */
    {
      group: "upperDress",
      name: "dressHat",
      template: "dress",
      fixed: { item: "hat" },
    },
    /*
     * `dress` putting on a `glasses`. The same phases as the hat without the turn
     * (`dress`, provisional); putting glasses on.
     */
    {
      group: "upperDress",
      name: "dressGlasses",
      template: "dress",
      fixed: {
          item: "glasses",
      },
    },
    /*
     * `useTool` working with a `hammer`: strikes at 2 Hz (0.5 s a cycle, Petric
     * et al. 2017), 4 cycles, 2 s, when `count` is absent
     * (useTool.PERIODS); nailing, breaking, building.
     */
    {
      group: "upperTool",
      name: "toolHammer",
      template: "useTool",
      fixed: {
          tool: "hammer",
      },
    },
    /*
     * `useTool` working with a `saw`: push and pull at 2 Hz (0.5 s a cycle,
     * Starke and Baber 2017), 4 cycles, 2 s, when `count` is absent
     * (useTool.PERIODS); cutting wood.
     */
    {
      group: "upperTool",
      name: "toolSaw",
      template: "useTool",
      fixed: { tool: "saw" },
    },
    /*
     * `useTool` working with a `stir`: a circle whose time follows from its
     * length at a tool speed, 4 cycles when `count` is absent (useTool);
     * cooking, mixing a cup.
     */
    {
      group: "upperTool",
      name: "toolStir",
      template: "useTool",
      fixed: {
          tool: "stir",
      },
    },
    /*
     * `useTool` working with a `screwdriver`: 0.7 s a turn (provisional), 4
     * cycles, 2.8 s, when `count` is absent (useTool.PERIODS); fastening
     * a screw, repair.
     */
    {
      group: "upperTool",
      name: "toolScrewdriver",
      template: "useTool",
      fixed: {
          tool: "screwdriver",
      },
    },
    /*
     * A straight punch with the lead hand. Launch to contact 0.310 s at elite
     * skill for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "jab",
      template: "punch",
      fixed: HUMAN_STRIKE_JAB,
    },
    /*
     * A straight punch with the rear hand. Launch to contact 0.310 s at elite
     * skill for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "cross",
      template: "punch",
      fixed: HUMAN_STRIKE_CROSS,
    },
    /*
     * A hook with the lead hand. Launch to contact 0.310 s at elite skill for a
     * rear-hand straight (Cheraghi et al. 2014), other punches in proportion to
     * their path (`StrikingSkill.lone`), 1.06 times that at novice, and 0.35 s
     * back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "leadHook",
      template: "punch",
      fixed: HUMAN_STRIKE_LEAD_HOOK,
    },
    /*
     * A hook with the rear hand. Launch to contact 0.310 s at elite skill for a
     * rear-hand straight (Cheraghi et al. 2014), other punches in proportion to
     * their path (`StrikingSkill.lone`), 1.06 times that at novice, and 0.35 s
     * back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "rearHook",
      template: "punch",
      fixed: HUMAN_STRIKE_REAR_HOOK,
    },
    /*
     * An uppercut with the lead hand. Launch to contact 0.310 s at elite skill
     * for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "leadUppercut",
      template: "punch",
      fixed: HUMAN_STRIKE_LEAD_UPPERCUT,
    },
    /*
     * An uppercut with the rear hand. Launch to contact 0.310 s at elite skill
     * for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "rearUppercut",
      template: "punch",
      fixed: HUMAN_STRIKE_REAR_UPPERCUT,
    },
    /*
     * A wing chun chain punch with the lead hand: a vertical fist along the
     * centreline. Launch to contact 0.310 s at elite skill for a rear-hand
     * straight (Cheraghi et al. 2014), other punches in proportion to their path
     * (`StrikingSkill.lone`), 1.06 times that at novice, and 0.35 s back to the
     * guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "chainPunch",
      template: "punch",
      fixed: HUMAN_STRIKE_CHAIN_PUNCH,
    },
    /*
     * A wing chun chain punch with the rear hand. Launch to contact 0.310 s at
     * elite skill for a rear-hand straight (Cheraghi et al. 2014), other punches
     * in proportion to their path (`StrikingSkill.lone`), 1.06 times that at
     * novice, and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "rearChainPunch",
      template: "punch",
      fixed: HUMAN_STRIKE_REAR_CHAIN_PUNCH,
    },
    /*
     * Capoeira's meia-lua de frente: the rear leg's straight sweep inward across
     * the front. Launch to contact 0.33 s at elite skill, 1.06 times that at
     * novice, recoil 0.65 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "meiaLuaDeFrente",
      template: "footStrike",
      fixed: HUMAN_STRIKE_MEIA_LUA_DE_FRENTE,
    },
    /*
     * Capoeira's armada: a whole turn, then the rear leg's straight sweep
     * outward. Launch to contact 0.66 s at elite skill: a whole turn of 0.33 s,
     * then the kick's 0.33 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "armada",
      template: "footStrike",
      fixed: HUMAN_STRIKE_ARMADA,
    },
    /*
     * A backfist with the lead hand. Launch to contact 0.310 s at elite skill for
     * a rear-hand straight (Cheraghi et al. 2014), other punches in proportion to
     * their path (`StrikingSkill.lone`), 1.06 times that at novice, and 0.35 s
     * back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "backfist",
      template: "punch",
      fixed: HUMAN_STRIKE_BACKFIST,
    },
    /*
     * A hammerfist with the rear hand. Launch to contact 0.310 s at elite skill
     * for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "hammerfist",
      template: "punch",
      fixed: HUMAN_STRIKE_HAMMERFIST,
    },
    /*
     * A palm-heel strike with the rear hand. Launch to contact 0.310 s at elite
     * skill for a rear-hand straight (Cheraghi et al. 2014), other punches in
     * proportion to their path (`StrikingSkill.lone`), 1.06 times that at novice,
     * and 0.35 s back to the guard (IAutoMovieMotionHumanPunch).
     */
    {
      group: "strike",
      name: "palmHeel",
      template: "punch",
      fixed: HUMAN_STRIKE_PALM_HEEL,
    },
    /*
     * A horizontal elbow with the rear arm, swept across the line. Launch to
     * contact 0.310 s at elite skill, the elite cross's (Cheraghi et al. 2014),
     * 1.06 times that at novice (the punch's timing,
     * IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "horizontalElbow",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_HORIZONTAL_ELBOW,
    },
    /*
     * A rising elbow with the rear arm, brought up under the target. Launch to
     * contact 0.310 s at elite skill, the elite cross's (Cheraghi et al. 2014),
     * 1.06 times that at novice (the punch's timing,
     * IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "risingElbow",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_RISING_ELBOW,
    },
    /*
     * A descending elbow with the rear arm, brought down onto the target. Launch
     * to contact 0.310 s at elite skill, the elite cross's (Cheraghi et al.
     * 2014), 1.06 times that at novice (the punch's timing,
     * IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "descendingElbow",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_DESCENDING_ELBOW,
    },
    /*
     * A spinning elbow: a whole turn on the lead ball, the rear elbow landing as
     * it comes past. Launch to contact 0.310 s at elite skill, the elite cross's
     * (Cheraghi et al. 2014), 1.06 times that at novice (the punch's timing,
     * IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "spinningElbow",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_SPINNING_ELBOW,
    },
    /*
     * A spinning backfist: a whole turn on the lead ball, the back of the rear
     * fist landing as it comes past. Launch to contact 0.310 s at elite skill,
     * the elite cross's (Cheraghi et al. 2014), 1.06 times that at novice (the
     * punch's timing, IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "spinningBackfist",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_SPINNING_BACKFIST,
    },
    /*
     * A headbutt: the forehead driven onto the target, the hands on a person's
     * neck. Launch to contact 0.310 s at elite skill, the elite cross's (Cheraghi
     * et al. 2014), 1.06 times that at novice (the punch's timing,
     * IAutoMovieMotionHumanCloseStrike).
     */
    {
      group: "strike",
      name: "headbutt",
      template: "closeStrike",
      fixed: HUMAN_STRIKE_HEADBUTT,
    },
    /*
     * A side kick with the lead leg: the heel driven along the line, the hip
     * turned over. Launch to contact 0.77 s at elite skill (Pieter and Pieter),
     * 1.06 times that at novice (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "sideKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_SIDE_KICK,
    },
    /*
     * A back kick with the rear leg: turned away, the heel thrust behind. Launch
     * to contact 0.33 s at elite skill, 1.06 times that at novice, recoil 0.65 s
     * (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "backKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_BACK_KICK,
    },
    /*
     * A hook kick with the lead leg: the heel swept toward the kicker's own side.
     * Launch to contact 0.33 s at elite skill, 1.06 times that at novice, recoil
     * 0.65 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "hookKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_HOOK_KICK,
    },
    /*
     * A crescent kick with the rear leg: the sole swept away from the kicker's
     * side. Launch to contact 0.33 s at elite skill, 1.06 times that at novice,
     * recoil 0.65 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "crescentKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_CRESCENT_KICK,
    },
    /*
     * An axe kick with the rear leg: the heel brought down from above. Launch to
     * contact 0.33 s at elite skill, 1.06 times that at novice, recoil 0.65 s
     * (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "axeKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_AXE_KICK,
    },
    /*
     * A stomp with the rear leg: the sole driven straight down onto a floor-level
     * target. Launch to contact 0.33 s at elite skill, 1.06 times that at novice,
     * recoil 0.65 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "stomp",
      template: "footStrike",
      fixed: HUMAN_STRIKE_STOMP,
    },
    /*
     * A leg sweep with the lead leg: the sole reaping the partner's support
     * ankle. Launch to contact 0.33 s at elite skill, 1.06 times that at novice,
     * recoil 0.65 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "legSweep",
      template: "footStrike",
      fixed: HUMAN_STRIKE_LEG_SWEEP,
    },
    /*
     * A spinning hook kick with the rear leg: a whole turn, then the heel swept
     * across. Launch to contact 0.66 s at elite skill: a whole turn of 0.33 s,
     * then the kick's 0.33 s (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "spinningHookKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_SPINNING_HOOK_KICK,
    },
    /*
     * A jumping side kick with the lead leg: off the floor at the contact. Launch
     * to contact 0.92 s at elite skill: the side kick's 0.77 s and 0.15 s of jump
     * (IAutoMovieMotionHumanFootStrike).
     */
    {
      group: "strike",
      name: "jumpingSideKick",
      template: "footStrike",
      fixed: HUMAN_STRIKE_JUMPING_SIDE_KICK,
    },
    /*
     * A round kick with the rear leg's shin. Launch to contact 0.33 s at elite
     * skill, 0.39 s at novice, the whole kick 0.98 to 1.30 s
     * (IAutoMovieMotionHumanKick).
     */
    {
      group: "strike",
      name: "roundKick",
      template: "kick",
      fixed: HUMAN_STRIKE_ROUND_KICK,
    },
    /*
     * A round kick with the lead leg. Launch to contact 0.33 s at elite skill,
     * 0.39 s at novice, the whole kick 0.98 to 1.30 s
     * (IAutoMovieMotionHumanKick).
     */
    {
      group: "strike",
      name: "switchKick",
      template: "kick",
      fixed: HUMAN_STRIKE_SWITCH_KICK,
    },
    /*
     * A push kick with the lead foot. Launch to contact 0.33 s at elite skill,
     * 0.39 s at novice, the whole kick 0.98 to 1.30 s
     * (IAutoMovieMotionHumanKick).
     */
    {
      group: "strike",
      name: "pushKick",
      template: "kick",
      fixed: HUMAN_STRIKE_PUSH_KICK,
    },
    /*
     * A push kick with the rear foot. Launch to contact 0.33 s at elite skill,
     * 0.39 s at novice, the whole kick 0.98 to 1.30 s
     * (IAutoMovieMotionHumanKick).
     */
    {
      group: "strike",
      name: "teep",
      template: "kick",
      fixed: HUMAN_STRIKE_TEEP,
    },
    /*
     * A knee with the lead leg. Launch to contact 0.22 s at elite skill, 0.65 s
     * of recoil (IAutoMovieMotionHumanKnee).
     */
    {
      group: "strike",
      name: "leadKnee",
      template: "knee",
      fixed: HUMAN_STRIKE_LEAD_KNEE,
    },
    /*
     * A knee with the rear leg. Launch to contact 0.22 s at elite skill, 0.65 s
     * of recoil (IAutoMovieMotionHumanKnee).
     */
    {
      group: "strike",
      name: "rearKnee",
      template: "knee",
      fixed: HUMAN_STRIKE_REAR_KNEE,
    },
    /*
     * Both forearms brought up to cover the head.
     */
    {
      group: "defence",
      name: "cover",
      template: "defend",
      fixed: HUMAN_DEFENCE_COVER,
    },
    /*
     * The incoming fist deflected by the hand.
     */
    {
      group: "defence",
      name: "handParry",
      template: "defend",
      fixed: HUMAN_DEFENCE_HAND_PARRY,
    },
    /*
     * A body strike taken on the elbow.
     */
    {
      group: "defence",
      name: "elbowBlock",
      template: "defend",
      fixed: HUMAN_DEFENCE_ELBOW_BLOCK,
    },
    /*
     * A high strike taken on the raised forearm.
     */
    {
      group: "defence",
      name: "highBlock",
      template: "defend",
      fixed: HUMAN_DEFENCE_HIGH_BLOCK,
    },
    /*
     * A kick checked with the raised shin.
     */
    {
      group: "defence",
      name: "checkKick",
      template: "defend",
      fixed: HUMAN_DEFENCE_CHECK_KICK,
    },
    /*
     * The head moved off the line of a straight punch.
     */
    {
      group: "defence",
      name: "slip",
      template: "defend",
      fixed: HUMAN_DEFENCE_SLIP,
    },
    /*
     * The body rolled under a hook.
     */
    {
      group: "defence",
      name: "rollUnder",
      template: "defend",
      fixed: HUMAN_DEFENCE_ROLL_UNDER,
    },
    /*
     * The trunk swayed back from a strike.
     */
    {
      group: "defence",
      name: "swayBack",
      template: "defend",
      fixed: HUMAN_DEFENCE_SWAY_BACK,
    },
    /*
     * The stance widened and lowered for an impact.
     */
    {
      group: "defence",
      name: "braceImpact",
      template: "brace",
      fixed: {
          kind: "impact",
      },
    },
    /*
     * The stance set against a push.
     */
    {
      group: "defence",
      name: "bracePush",
      template: "brace",
      fixed: {
          kind: "push",
      },
    },
    /*
     * Throw a javelin overarm, its shaft along its flight.
     */
    {
      group: "thrownWeapon",
      name: "throwJavelin",
      template: "throwObject",
      fixed: HUMAN_ARCHERY_THROW_JAVELIN,
    },
    /*
     * Throw a spear overarm, its shaft along its flight.
     */
    {
      group: "thrownWeapon",
      name: "throwSpear",
      template: "throwObject",
      fixed: HUMAN_ARCHERY_THROW_JAVELIN,
    },
    /*
     * Throw a knife overarm, spinning whole half turns to the target.
     */
    {
      group: "thrownWeapon",
      name: "throwKnife",
      template: "throwObject",
      fixed: HUMAN_ARCHERY_THROW_KNIFE,
    },
    /*
     * Lob a grenade overarm.
     */
    {
      group: "thrownWeapon",
      name: "throwGrenade",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Hurl a stone overarm.
     */
    {
      group: "thrownWeapon",
      name: "hurlStone",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Hurl a bottle overarm.
     */
    {
      group: "thrownWeapon",
      name: "hurlBottle",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Sling a stone from the sling the composition names (`implement`).
     */
    {
      group: "thrownWeapon",
      name: "sling",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Cast a dart with the atlatl the composition names (`implement`).
     */
    {
      group: "thrownWeapon",
      name: "castAtlatl",
      template: "throwObject",
      fixed: {
          style: "overarm",
      },
    },
    /*
     * Cover the vent with the fingertips.
     */
    {
      group: "gunDrill",
      name: "coverVent",
      template: "touch",
      fixed: HUMAN_MILITARY_DRILL_COVER_VENT,
    },
    /*
     * Sponge the bore.
     */
    {
      group: "gunDrill",
      name: "spongeBore",
      template: "operate",
      fixed: {},
    },
    /*
     * Pass the charge to the loader.
     */
    {
      group: "gunDrill",
      name: "passCharge",
      template: "handOver",
      fixed: {},
    },
    /*
     * Place the charge in the muzzle.
     */
    {
      group: "gunDrill",
      name: "loadCharge",
      template: "putDown",
      fixed: {},
    },
    /*
     * Ram the charge home.
     */
    {
      group: "gunDrill",
      name: "ramCharge",
      template: "operate",
      fixed: {},
    },
    /*
     * Prick the cartridge through the vent.
     */
    {
      group: "gunDrill",
      name: "prickVent",
      template: "operate",
      fixed: {},
    },
    /*
     * Run the gun up into battery.
     */
    {
      group: "gunDrill",
      name: "runUp",
      template: "operate",
      fixed: {},
    },
    /*
     * Lay the gun by its elevating screw.
     */
    {
      group: "gunDrill",
      name: "layGun",
      template: "operate",
      fixed: {},
    },
    /*
     * Hook the primer into the vent.
     */
    {
      group: "gunDrill",
      name: "hookPrimer",
      template: "putDown",
      fixed: {},
    },
    /*
     * Step clear of the wheels and the muzzle.
     */
    {
      group: "gunDrill",
      name: "standClear",
      template: "walk",
      fixed: {},
    },
    /*
     * Pull the lanyard.
     */
    {
      group: "gunDrill",
      name: "pullLanyard",
      template: "operate",
      fixed: {},
    },
    /*
     * Take the firelock: the musket taken up by its butt in the left hand, the
     * hand that carries it shouldered ("Quit the left Hand and place it strong
     * Upon the Butt", the 1764 Manual Exercise, Shoulder your Firelocks).
     */
    {
      group: "musketDrill",
      name: "takeFirelock",
      template: "pickUp",
      fixed: HUMAN_MILITARY_DRILL_TAKE_FIRELOCK,
    },
    /*
     * Shoulder arms: the manual's Position of a Soldier under Arms, "the firelock
     * to be carried on the left Shoulder", "the Flat of the Butt, to be supported
     * against the hip-bone ... that it may stand before the Hollow of the
     * Shoulder ... the barrel almost perpendicular", in the left hand, "the right
     * Hand hanging straight down the Side" (a present at the `shoulder`
     * carriage).
     */
    {
      group: "musketDrill",
      name: "shoulderArms",
      template: "presentWeapon",
      fixed: HUMAN_MILITARY_DRILL_SHOULDER_ARMS,
    },
    /*
     * Order arms: set the butt down by the foot.
     */
    {
      group: "musketDrill",
      name: "orderArms",
      template: "putDown",
      fixed: {},
    },
    /*
     * Handle cartridge: take one from the pouch.
     */
    {
      group: "musketDrill",
      name: "handleCartridge",
      template: "pickUp",
      fixed: {
          handle: "body",
      },
    },
    /*
     * Bite the cartridge: its end brought to the mouth.
     */
    {
      group: "musketDrill",
      name: "biteCartridge",
      template: "touch",
      fixed: HUMAN_MILITARY_DRILL_BITE_CARTRIDGE,
    },
    /*
     * Prime: the cartridge brought to the pan.
     */
    {
      group: "musketDrill",
      name: "prime",
      template: "touch",
      fixed: {},
    },
    /*
     * Shut the pan: the frizzen closed.
     */
    {
      group: "musketDrill",
      name: "shutPan",
      template: "operate",
      fixed: {},
    },
    /*
     * Cast about: the musket brought before the body, the muzzle up.
     */
    {
      group: "musketDrill",
      name: "castAbout",
      template: "presentWeapon",
      fixed: {
          carriage: "highReady",
      },
    },
    /*
     * Charge with cartridge: the cartridge set into the muzzle.
     */
    {
      group: "musketDrill",
      name: "charge",
      template: "putDown",
      fixed: {},
    },
    /*
     * Draw the rammer from its pipe.
     */
    {
      group: "musketDrill",
      name: "drawRammer",
      template: "operate",
      fixed: {},
    },
    /*
     * Ram down the cartridge: the rod inserted into the bore and withdrawn.
     */
    {
      group: "musketDrill",
      name: "ramDown",
      template: "operate",
      fixed: {},
    },
    /*
     * Return the rammer to its pipe.
     */
    {
      group: "musketDrill",
      name: "returnRammer",
      template: "putDown",
      fixed: {},
    },
    /*
     * Seize: the right hand raised from the side to take the shouldered firelock
     * by the small of its stock, "the right hand is raised briskly from the right
     * Side, and seizes the Firelock across the breast" (the 1764 Manual Exercise,
     * Prime and Load, first motion; Poise, first motion: "Seize the firelock with
     * your right hand"), the left still under the butt.
     */
    {
      group: "musketDrill",
      name: "seize",
      template: "pickUp",
      fixed: HUMAN_MILITARY_DRILL_SEIZE,
    },
    /*
     * Recover: the firelock brought from the shoulder upright before the body,
     * "the Butt close to the left breast, but not pressed, the Firelock
     * perpendicular, opposite the left Side of the Face" (the 1764 Manual
     * Exercise, Make Ready: "SPRING the firelock briskly to the recover"), the
     * left hand coming "with a quick motion from the Butt" to seize "the Firelock
     * strong above the Lock" (Prime and Load, first motion), after `seize` has
     * the right hand on the stock.
     */
    {
      group: "musketDrill",
      name: "recover",
      template: "presentWeapon",
      fixed: {
          carriage: "recover",
      },
    },
    /*
     * Make ready: the cock drawn to full cock, over `recover`
     * (`AutoMovieMotionHumanChain.over`).
     */
    {
      group: "musketDrill",
      name: "makeReady",
      template: "operate",
      fixed: {},
    },
    /*
     * Present: the musket to the cheek on the line.
     */
    {
      group: "musketDrill",
      name: "presentMusket",
      template: "presentWeapon",
      fixed: {},
    },
    /*
     * Fire: the trigger pulled, the lock falling.
     */
    {
      group: "musketDrill",
      name: "fireMusket",
      template: "fireWeapon",
      fixed: {},
    },
    /*
     * Lift the bolt handle.
     */
    {
      group: "boltAction",
      name: "liftBolt",
      template: "operate",
      fixed: {},
    },
    /*
     * Draw the bolt back.
     */
    {
      group: "boltAction",
      name: "drawBolt",
      template: "operate",
      fixed: {},
    },
    /*
     * Run the bolt forward.
     */
    {
      group: "boltAction",
      name: "closeBolt",
      template: "operate",
      fixed: {},
    },
    /*
     * Turn the bolt handle down.
     */
    {
      group: "boltAction",
      name: "lowerBolt",
      template: "operate",
      fixed: {},
    },
    /*
     * Seat a magazine in its well.
     */
    {
      group: "boltAction",
      name: "seatMagazine",
      template: "operate",
      fixed: {},
    },
    /*
     * Press the magazine release.
     */
    {
      group: "boltAction",
      name: "pressRelease",
      template: "operate",
      fixed: {},
    },
    /*
     * Let the empty magazine drop.
     */
    {
      group: "boltAction",
      name: "dropMagazine",
      template: "release",
      fixed: {},
    },
    /*
     * Cock the hammer with the thumb.
     */
    {
      group: "revolver",
      name: "cockRevolver",
      template: "operate",
      fixed: {},
    },
    /*
     * Fan the hammer with the other palm.
     */
    {
      group: "revolver",
      name: "fanHammer",
      template: "operate",
      fixed: {},
    },
    /*
     * Open the loading gate.
     */
    {
      group: "revolver",
      name: "openGate",
      template: "operate",
      fixed: {},
    },
    /*
     * Load a cartridge into the chamber at the gate.
     */
    {
      group: "revolver",
      name: "loadChamber",
      template: "operate",
      fixed: {},
    },
    /*
     * Close the loading gate.
     */
    {
      group: "revolver",
      name: "closeGate",
      template: "operate",
      fixed: {},
    },
    /*
     * Take an arrow by its shaft.
     */
    {
      group: "archery",
      name: "takeArrow",
      template: "pickUp",
      fixed: {
          handle: "nockGrip",
      },
    },
    /*
     * Hold the bow out in one hand on the line from the face to the target.
     */
    {
      group: "archery",
      name: "presentBow",
      template: "presentWeapon",
      fixed: HUMAN_ARCHERY_PRESENT_BOW,
    },
    /*
     * Open the drawing hand or perform the authored hand-off at the same named
     * event.
     */
    {
      group: "archery",
      name: "loose",
      template: "release",
      fixed: {},
    },
    /*
     * Span a crossbow by its string or its crank.
     */
    {
      group: "archery",
      name: "spanCrossbow",
      template: "operate",
      fixed: {},
    },
    /*
     * Present the crossbow at the cheek with the prop's fixed rail mark.
     */
    {
      group: "archery",
      name: "presentCrossbow",
      template: "presentWeapon",
      fixed: {
          anchor: "cheek",
      },
    },
    /*
     * Play the crossbow cue and transfer the named bolt to its continuation.
     */
    {
      group: "archery",
      name: "shootCrossbow",
      template: "fireWeapon",
      fixed: {},
    },
  ];

  /**
   * Register the lexicon's rows over the templates they name.
   *
   * Each row keeps its template's function and descriptor, under the row's own
   * name, with the template's name as its family and the row's parameters
   * fixed over the template's. Pass the result to a performance's laws with
   * the templates themselves.
   *
   * @param templates The registered templates, read by their descriptor's name.
   * @returns One registration per row, in `ROWS` order.
   * @throws {Error} A row names a template absent from `templates`; register
   *   that template too.
   */
  export function register(
    templates: readonly IAutoMovieMotionHumanRegistration[],
  ): IAutoMovieMotionHumanRegistration[] {
    const byName: Map<string, IAutoMovieMotionHumanRegistration> = new Map(
      templates.map(
        (
          registration: IAutoMovieMotionHumanRegistration,
        ): [string, IAutoMovieMotionHumanRegistration] => [
          registration.descriptor.name,
          registration,
        ],
      ),
    );
    return ROWS.map(
      (row: IAutoMovieMotionHumanLexiconRow): IAutoMovieMotionHumanRegistration => {
        const of: IAutoMovieMotionHumanRegistration | undefined = byName.get(
          row.template,
        );
        if (of === undefined)
          throw new Error(
            `AutoMovieMotionHumanLexicon.register: the row "${row.name}" names the template "${row.template}", which is not registered.`,
          );
        return {
          template: of.template,
          descriptor: {
            ...of.descriptor,
            name: row.name,
            family: of.descriptor.family ?? of.descriptor.name,
            fixed: { ...of.descriptor.fixed, ...row.fixed },
          },
        };
      },
    );
  }
}
