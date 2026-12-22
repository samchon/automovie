import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";
import {
  AutoMovieMotionHumanConversation as Talk,
  AutoMovieMotionHumanFacial as Facial,
} from "@automovie/motions";

const { act, person }: typeof SceneBuild = SceneBuild;

/** Seconds the performer stands: longer than the longest of these acts. */
const STAND: number = 8;

function worldAt(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** Lay each face, look, breath, nod and way of talking over a planted stand. */
export function profileActingFixtures(): Map<string, IPlaygroundComposition> {
  const fixtures: Map<string, IPlaygroundComposition> = new Map();
  function add(action: SceneBuild.Action): void {
    if (fixtures.has(action.name)) throw new Error("Duplicate acting fixture " + action.name);
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [act("stand", { hold: STAND }, { over: [action] })])],
      mutuals: [],
    });
  }

  /** Eye height, two metres ahead. */
  const ahead: IAutoMovieMotionFrameTargetWorld = worldAt(0, 1.6, 2);

  // Eyes.
  add(act("blinkNatural", {}));
  add(act("blinkSlow", {}));
  add(act("blinkDouble", {}));
  add(act("blinkFlutter", {}));
  add(act("wink", { side: "left" }));
  add(act("saccade", { mode: "eyeLeadHead", target: worldAt(1.2, 1.55, 2), hold: 1.5, back: 0.6 }));

  // Faces.
  add(act("joyGenuine", {}));
  add(act("joyPolite", {}));
  add(act("joyGrin", {}));
  add(act("joyWarm", {}));
  add(act("smirkPlayful", { side: "left" }));
  add(act("smirkSmug", { side: "right" }));
  add(act("smirkWry", { side: "left" }));
  add(act("sadnessMelancholy", {}));
  add(act("sadnessDejected", {}));
  add(act("sadnessGrief", {}));
  add(act("angerSimmering", {}));
  add(act("angerFierce", {}));
  add(act("angerSnarl", {}));
  add(act("glareLocked", { gaze: ahead }));
  add(act("fearFrightened", {}));
  add(act("surpriseStartled", {}));
  add(act("disgustFace", {}));
  add(act("contemptFace", { side: "left" }));
  add(act("confusionFace", { side: "left" }));
  add(act("concentrationCalm", {}));
  add(act("skepticismFace", { side: "left" }));
  add(act("aweFace", { gaze: ahead }));
  add(act("painWinceSharp", {}));
  add(act("exhaustionFace", {}));
  add(act("reliefBreath", {}));
  add(act("embarrassmentFace", { side: "right" }));
  add(act("boredomFace", { side: "left" }));
  add(act("tearfulTrembling", {}));
  add(act("eyeRolling", { direction: "leftToRight" }));
  add(act("poutSulking", {}));
  add(act("tongueOutCheeky", {}));
  add(act("squintSuspicious", {}));
  add(act("wideEyedShock", {}));
  add(act("nostrilFlaring", {}));
  add(act("faceGulp", Facial.GULP));

  // Breath.
  add(act("sighWeary", {}));
  add(act("gaspShock", {}));
  add(act("yawnWide", { cover: "right" }));
  add(act("morningStretch", {}));
  add(act("coughDry", { cover: "right" }));
  add(act("throatClearing", {}));
  add(act("sneezeOnce", { cover: "right" }));
  add(act("hiccupOnce", {}));
  add(act("distressStomach", {}));

  // Nods and shakes.
  add(act("nodAffirmative", {}));
  add(act("nodEmphatic", {}));
  add(act("nodSlowThoughtful", {}));
  add(act("nodQuickAcknowledge", {}));
  add(act("shakeHeadPlain", { side: "left" }));
  add(act("shakeHeadFirm", { side: "right" }));
  add(act("shakeHeadDisbelief", { side: "left" }));
  add(act("chinLiftGreeting", {}));

  // Talk with a partner two steps ahead at eye height.
  const talk = { partner: worldAt(0, 1.6, 1.4), duration: 3 };
  const { SPEECH_ATTITUDES: speech, LISTEN_ATTITUDES: listen } = Talk;
  add(act("speakConversational", { ...speech.conversational, ...talk }));
  add(act("speakExplain", { ...speech.explaining, ...talk }));
  add(act("speakEmphatically", talk));
  add(act("speakArgue", { ...speech.arguing, ...talk }));
  add(act("speakConfidential", { ...speech.confidential, ...talk }));
  add(act("speakFormalAddress", { ...speech.formal, ...talk }));
  add(act("listenActive", talk));
  add(act("listenSkeptical", talk));
  add(act("empatheticListen", { ...listen.empathetic, ...talk }));
  add(act("boredListen", { ...listen.bored, ...talk }));
  add(act("ponderingThink", {
    duration: 2.5, seekSeconds: 0.4, ahaSeconds: 0.4, restSeconds: 0.4,
    side: "left", lift: 8, face: Talk.PONDER_FACE, hand: { side: "right", region: "chin" },
  }));
  return fixtures;
}
