/** These fixtures run directly in Kinematics without opening a compiler session. */
export function isSessionTrial(scene: string): scene is isSessionTrial.Scene {
  return scene === "squat" || scene === "slides" || scene === "slides-report" ||
    scene === "slides-play" || scene === "slides-held";
}

export declare namespace isSessionTrial {
  export type Scene = "squat" | "slides" | "slides-report" | "slides-play" | "slides-held";
}
