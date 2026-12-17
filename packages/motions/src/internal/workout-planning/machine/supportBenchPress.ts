import { compileMotionSupport } from "../../motion-compiler/composition/compileMotionSupport";

/** The lying support is bound once, and only its accepted placement reaches the barbell path. */
export const supportBenchPress: ReturnType<typeof compileMotionSupport> = compileMotionSupport();
