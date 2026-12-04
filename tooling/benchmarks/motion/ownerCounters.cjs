const { createHash } = require("node:crypto");
const path = require("node:path");

const key = "automovie.motionBenchmark.ownerCounters";
const declaration = `const __bench = globalThis[Symbol.for(${JSON.stringify(key)})];\n`;

/** Separately instrument known owners without changing either checkout. */
function prepareOwnerCounters(workload) {
  const counts = {};
  const files = [];
  const stations = new Set();
  const gaps = createHash("sha256");
  const endpoints = createHash("sha256");
  const coordinates = Buffer.allocUnsafe(32);
  let maxNominal = 0;
  let maxFitted = 0;
  let scope;
  function count(name, value = 1) {
    counts[name] = (counts[name] ?? 0) + value;
  }
  globalThis[Symbol.for(key)] = {
    count,
    call(name, fn, ...args) {
      const prior = scope;
      scope = name;
      try {
        count(name);
        const result = fn(...args);
        if (name === "palmBrackets") {
          count(result === undefined ? "palmRefused" : "palmAccepted");
          endpoints.update(JSON.stringify(result ?? null) + "\n");
        }
        return result;
      } finally {
        scope = prior;
      }
    },
    composed() {
      if (scope === "placementCompositions") count("placedSegmentsComposed");
    },
    shapePair(pair) {
      if (scope !== "palmBrackets") return pair;
      count("palmPairPreparations");
      return (left, right, best) => {
        const result = pair(left, right, best);
        const { x, y, z } = right.position;
        coordinates.writeDoubleLE(x, 0);
        coordinates.writeDoubleLE(y, 8);
        coordinates.writeDoubleLE(z, 16);
        coordinates.writeDoubleLE(result, 24);
        gaps.update(coordinates);
        count("palmPairQueries");
        return result;
      };
    },
    station(offset, from, to, nominal, fitted, retried) {
      count("correctedStationKnots");
      stations.add(JSON.stringify([offset, from, to]));
      if (retried) count("lockedStationRetries");
      maxNominal = Math.max(maxNominal, nominal);
      maxFitted = Math.max(maxFitted, fitted);
    },
  };

  function source(file, text) {
    const filename = path.basename(file);
    let observed = text;
    if (workload === "office" || workload === "office-40") {
      if (filename === "preparePlaceHumanIntent.ts")
        observed = observed.replace(/(\n    )composeHumanPerson\(/, '$1__bench.call("placementCompositions", composeHumanPerson, ');
      if (filename === "composeHumanPerson.ts")
        observed = observed.replace(
          "segment.composed = composeHumanSegment(person, segment);",
          "__bench.composed();\n    segment.composed = composeHumanSegment(person, segment);",
        );
    }
    if (workload === "selective-set-down") {
      if (filename === "prepareSelectiveSetDownGrip.ts")
        observed = observed.replace(
          /(const withPalm: IAutoMovieRigidTransform \| undefined = )(touchPalm|findSelectiveSetDownPalmContact)\(/,
          '$1__bench.call("palmBrackets", $2, ',
        );
      if (filename === "AutoMovieEnginePhysics.ts")
        observed = observed.replace(
          /return (physicalShapePairDistanceImplementation\.preparePhysicalShapePairDistance\(\s*shapeA,\s*shapeB,\s*\));/,
          "return __bench.shapePair($1);",
        );
      if (filename === "preparePoseOverlay.ts")
        observed = observed
          .replace(
            /(function resolve<T>\([\s\S]*?\): T \{)/,
            '$1\n    __bench.count("overlayResolves");',
          )
          .replace(
            /const (starts: number\[\] = \[\.\.\.(?:admitted|writes)\.keys\(\)\]\.sort\()/,
            '__bench.count("overlaySortedLayouts");\n    const $1',
          )
          .replace(
            /return project\((current\.compose|compose)\(articulations, root\)\);/,
            (_, compose) => {
              const rows = compose === "compose" ? "affected" : "current.affected";
              return `__bench.count("overlayComposedRows", ${rows}.length);\n      return project(${compose}(articulations, root));`;
            },
          );
    }
    if (workload === "monkey" && filename === "prepareSupportStationInterval.ts")
      observed = observed.replace(
        "const error: number = miss(placed);",
        "const error: number = miss(placed);\n      __bench.station(offset, a.time, b.time, sample.miss, error, result !== soft);",
      );
    if (observed === text) return text;
    files.push({ file, hash: createHash("sha256").update(text).digest("hex") });
    return declaration + observed;
  }

  return {
    source,
    result: () => ({
      files, counts, physicalStationIntervals: stations.size,
      maxNominalStationGap: stations.size > 0 ? maxNominal : null,
      maxFittedStationGap: stations.size > 0 ? maxFitted : null,
      palmGapHash: counts.palmPairQueries === undefined ? null : gaps.digest("hex"),
      palmEndpointHash: counts.palmBrackets === undefined ? null : endpoints.digest("hex"),
    }),
  };
}

module.exports = { prepareOwnerCounters };
