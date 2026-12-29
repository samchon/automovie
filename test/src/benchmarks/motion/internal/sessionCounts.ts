import { Session } from "node:inspector/promises";

/** Count calls in the measured bundles alone. Instrumented trials supply no timing evidence. */
export async function sessionCounts<Value>(enabled: boolean, run: () => Value) {
  if (!enabled) return { value: run() };
  const session = new Session();
  session.connect();
  try {
    await session.post("Profiler.enable");
    await session.post("Profiler.startPreciseCoverage", {
      callCount: true,
      detailed: false,
    });
    const value = run();
    const { result } = await session.post("Profiler.takePreciseCoverage");
    await session.post("Profiler.stopPreciseCoverage");
    const names = new Set([
      "findTipped",
      "planSpans",
      "castKnot",
      "castCheck",
      "castRenewal",
      "followLooseSite",
      "placeLooseSite",
      "fitLooseSurface",
      "nearestRotation",
      "turningSpeedOfFit",
      "turnLooseCord",
      "turnLooseSite",
      "placeEndSite",
      "turnEndSite",
      "gripEnd",
      "loadEnd",
      "sumPoints",
      "products",
      "lessMean",
      "stateProblem",
      "readState",
      "sweepFrames",
      "listFreedoms",
      "settleQuestion",
      "moveMass",
      "moveMasses",
      "checkBase",
      "playFrom",
      "again",
      "restart",
      "tryAgain",
      "poseFor",
      "perform",
      "solvePose",
      "checkMovement",
      "measureStatement",
      "readSupports",
      "measureClearances",
      "readSolids",
      "readSupport",
      "preparePairGround",
      "pairsNear",
      "shareTied",
      "judgeLeaves",
      "answerInstant",
      "findTouchPlane",
      "prepareClearanceQuery",
      "prepareShapes",
      "runRounds",
      "settleStep",
      "setTimes",
      "chooseSpans",
      "traceMotionDemand",
      "fitCurve",
      "cubicRange",
      "readCubicEvidence",
      "encloseCubicLevel",
      "encloseUnitPolynomialRoots",
      "cubicLevels",
      "cutAtBounds",
      "stretchTimes",
      "proveOverTime",
      "readLinkDistance",
      "readSolidDistance",
      "measureValue",
      "shareLists",
      "equalNumbers",
      "visitList",
      "visitBinary",
      "prepareWantedPlaces",
      "prepareParts",
      "charge",
      "releaseRecord",
      "releaseAnswer",
      "equalValues",
      "recallPoses",
      "repeatAnswer",
      "solveSecond",
      "solveMoment",
      "solveSpan",
      "playSteps",
      "correctSpans",
      "leadTargets",
      "poseTarget",
      "foldMotion",
      "foldCurve",
      "playMovement",
      "writeCubicPiece",
      "playLeg",
      "playLegs",
      "nextDecision",
      "prepareWriting",
      "cutSections",
      "carryMotion",
      "readRig",
      "sweepRest",
      "keyedWay",
      "knotCurve",
      "playSupport",
      "bearing",
      "prepareBearingMeasure",
      "weighBody",
      "moveBodies",
      "bearLoads",
      "measureEffort",
      "readRelationForces",
      "sourcePress",
      "loadLimits",
      "readContactWrench",
      "readStagedCurve",
      "sampleSeen",
      "versionOf",
      "inspectOpaque",
      "prepareActivity",
      "findTargets",
      "preparePhasePlacing",
      "prepareReserveReader",
      "resolveDemand",
      "proveClearance",
      "boundApartLinks",
      "smoothTwoLinkSnap",
      "easePinnedHeights",
      "askHold",
    ]);
    // Only report functions actually found by V8. A missing function is
    // unobserved, never an inferred zero. Offsets separate namesakes.
    const calls: Record<string, number> = {};
    for (const script of result) {
      const owner = script.url.replaceAll("\\", "/").split("/packages/")[1];
      if (!owner) continue;
      for (const fn of script.functions) {
        const name = fn.functionName.replace(/\d+$/u, "");
        if (!names.has(name)) continue;
        const { startOffset, count } = fn.ranges[0]!;
        calls[`${owner}#${fn.functionName}@${startOffset}`] = count;
      }
    }
    return { value, calls };
  } finally {
    session.disconnect();
  }
}
