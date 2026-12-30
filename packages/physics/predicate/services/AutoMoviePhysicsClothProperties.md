# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.flexuralRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Verify cubic thickness scaling, the Poisson correction and the fallback at extreme exponents against the sheet input.

`@automovie/physics` owns evaluating Peirce's cantilever flexural rigidity law `B = density * gravity * bendingLength^3` (N m; Peirce 1930, T377) from caller-supplied areal `density`, `gravity`, and `bendingLength` (`src/services/AutoMoviePhysicsClothProperties.ts#flexuralRigidity`, delegating to `src/internal/cloth-properties/clothFlexuralRigidity.ts`). It distinguishes limp sheets (`bendingLength === 0` -> `0`) from invalid nonpositive `density`/`gravity`, negative `bendingLength`, and overflowing/underflowing range loss (`range` findings with `value: null`), serving unrelated fabrics across extreme binary exponents (`2^-600..2^600`) and dimensional rescalings (`sM * sL^2 / sT^2`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClothProperties.test.ts` passed (`11/11`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `clothFlexuralRigidity.ts` (`11/11` passed in `src/services/AutoMoviePhysicsClothProperties.test.ts`): short-circuits `bendingLength === 0` to `{ success: true, value: 0 }` and evaluates ordinary normal-range inputs (`[2^-204, 2^204]`) directly in 4 binary64 multiplications without allocating `measureProperty` validation tuples, closures, or BigInts (`0` `decomposeFiniteBinary64` calls), invoking exact dyadic exponent scaling (`decomposeFiniteBinary64` + `roundDyadicQuotient`, `3` calls) only outside `DIRECT_LIMIT`.
- Physical response: Reviewed and applied; exact closed-form material law with 0 simulation starts.
- Coupling: Reviewed and inapplicable; scalar material property (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static fabric parameter.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds; refuses overflow and underflow-to-zero for positive `bendingLength` via `measureProperty(..., "positive")`.
- Approximation: Reviewed and applied; exact Peirce law with exact dyadic rounding outside `DIRECT_LIMIT`, preserving extreme weights (`2^600 * 2^600 * (2^-400)^3 = 1`) and `Number.MIN_VALUE` subnormals within `1e-12` relative error.
- Total cost: Reviewed and applied in `clothFlexuralRigidity.ts` (`11/11` passed): O(1) arithmetic with direct fast-path return (0 `measureProperty` tuple/closure allocations and `0` `decomposeFiniteBinary64` calls on normal range vs `3` calls on extreme-exponent dyadic fallback, verified in `AutoMoviePhysicsClothProperties.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`flexuralRigidity` is a stateless O(1) closed-form law where direct evaluation is cheaper than storing results. `prepareClothProperties` calls `clothFlexuralRigidity` at most once when `bending` is omitted and `bendingLength > 0`, with no global cache, and `src/services/AutoMoviePhysicsClothProperties.test.ts` (`11/11`) verifies `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` against fresh `structuredClone` inputs.

- satisfied: false

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the length derived from rigidity and load over ordinary and extreme weights. Include the downstream choice of cell size.

`@automovie/physics` owns evaluating the inverse of Peirce's law `c = (B / (density * gravity))^(1/3)` (m; Peirce 1930, T377) from caller-supplied `density`, `gravity`, and `bending` (`src/services/AutoMoviePhysicsClothProperties.ts#bendingLength`, delegating to `src/internal/cloth-properties/clothBendingLength.ts`). It distinguishes limp sheets (`bending === 0` -> `0`) from invalid inputs, unbounded limit inputs, and range overflow/underflow (`range` findings with `value: null`), serving unrelated fabrics across extreme scales (`Number.MIN_VALUE..Number.MAX_VALUE`) and dimensional rescalings (`sL`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClothProperties.test.ts` passed (`11/11`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `clothBendingLength.ts` (`11/11` passed in `src/services/AutoMoviePhysicsClothProperties.test.ts`): short-circuits `bending === 0` to `{ success: true, value: 0 }` and evaluates normal-range inputs (`[2^-340, 2^340]`) directly via `pow(bending / (density * gravity), 1 / 3)` without `measureProperty` tuple/closure or BigInt allocations (`0` `decomposeFiniteBinary64` calls), and on extreme dyadic inputs (`3` calls) computes bit length via zero-allocation `bitsOf(bigint)` (`Math.clz32` plus 32-bit shifts) instead of `.toString(2).length`.
- Physical response: Reviewed and applied; closed-form inverse material law with 0 simulation starts.
- Coupling: Reviewed and inapplicable; scalar material property (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static fabric parameter.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds; exact rounding-boundary test at `scale === 1023` separates `Number.MAX_VALUE` from `Infinity` overflow.
- Approximation: Reviewed and applied; deterministic `AutoMovieGeometryMath.pow(..., 1 / 3)` with exact power-of-eight dyadic rescaling outside `DIRECT_LIMIT`, matching extreme test cases within `1e-12` relative error.
- Total cost: Reviewed and applied in `clothBendingLength.ts` (`11/11` passed): O(1) arithmetic with direct fast-path return (0 `measureProperty` tuple/closure allocations and `0` `decomposeFiniteBinary64` calls on normal range vs `3` calls on extreme-exponent dyadic fallback using zero-string `bitsOf`, verified in `AutoMoviePhysicsClothProperties.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bendingLength` is a stateless O(1) closed-form function where direct calculation beats caching, with no global cache, and `src/services/AutoMoviePhysicsClothProperties.test.ts` (`11/11`) verifies `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` against fresh `structuredClone` inputs.

- satisfied: false

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Trace a thickness edit to all derived sheet properties and compare with fresh preparation before and after undo, including all findings.

`@automovie/physics` owns resolving a complete flexible sheet `ISheet` material record (`id`, `thickness`, `warp`, `weft`, `shear`, `bending`, optional `damping`) from explicit caller inputs (`src/services/AutoMoviePhysicsClothProperties.ts#prepare`, delegating to `src/internal/cloth-properties/prepareClothProperties.ts`). Thickness derives from explicit `thickness`, else `density / bulkDensity`, else water-equivalent `density / 1000` with a `missing` warning; flexural rigidity derives from explicit `bending`, else `clothFlexuralRigidity(density, gravity, bendingLength)`, else `0` (limp sheet) with a `missing` warning; out-of-range explicit values report `range` errors alongside usable fallbacks without refusing. It serves arbitrary fabrics across length/mass/time rescalings with no subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClothProperties.test.ts` passed (`11/11`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareClothProperties.ts` (`11/11` passed in `src/services/AutoMoviePhysicsClothProperties.test.ts`): skips `bulkDensity` division when explicit `thickness > 0` (`bulkReads === 0`), skips `clothFlexuralRigidity` and `bendingLength`/`gravity` reads whenever explicit `bending` is given (`lengthReads === 0, gravityReads === 0`), skips `clothFlexuralRigidity` when `bendingLength === 0`, `gravity` is missing/invalid, or `density === 0`, and resolves all fields in one linear O(1) pass.
- Physical response: Reviewed and applied; closed-form material property resolution with 0 simulation starts.
- Coupling: Reviewed and inapplicable; single-fabric material record (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static material setup.
- Contact and convergence: Reviewed and applied in `prepareClothProperties.ts` (`11/11` passed): 0 solver rounds, collects all independent `range`/`missing` findings without refusing, and checks `< Infinity` on `density`, `thickness`, `bending`, and positive/finite bounds on `density / bulkDensity`.
- Approximation: Reviewed and applied; exact SI definitions (`thickness = density / bulkDensity`, Peirce's law via `clothFlexuralRigidity`), rescaling linearly in `sL` for thickness and `(sM * sL^2) / sT^2` for bending within `1e-12`.
- Total cost: Reviewed and applied in `prepareClothProperties.ts` (`11/11` passed): O(1) arithmetic and single `ISheet` record allocation with full overflow guards, skipping unused `bulkDensity`/`bendingLength`/`gravity` getters (`0` reads when explicit vs positive reads when derived, verified in `AutoMoviePhysicsClothProperties.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` resolves each `ISheet` field once per call, delegating bending-length conversion directly to `clothFlexuralRigidity` at most once and collecting all findings in one `createFindingReport` without duplicate work or global caches. Callers reuse the returned immutable `ISheet` across all cloth panels sharing that fabric (`dynamics/cloth.md#fabric`), and `src/services/AutoMoviePhysicsClothProperties.test.ts` (`11/11`) verifies `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` against fresh `structuredClone` inputs.

- satisfied: false
