# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.reconstructMetaballs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:82` hands the work to `reconstructMetaballs`. Unproven. Some files of the chain cite works, but the origin of numbers such as `16` at `src/internal/metaball-fitting/parseMetaballArtifact.ts:33`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`, `16` at `src/internal/metaball-fitting/admitMetaballPolicy.ts:16`, `128` at `src/internal/metaball-fitting/admitMetaballPolicy.ts:17` was not traced to them across 19 files and 862 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:82` hands the work to `reconstructMetaballs`. Unproven. The chain (19 files and 862 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:82` hands the work to `reconstructMetaballs`. A search of its chain (19 files and 862 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:82` hands the work to `reconstructMetaballs`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/metaball-fitting/reconstructMetaballs.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.compareMetaballs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:97` hands the work to `compareMetaballs`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 20 files and 1640 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:97` hands the work to `compareMetaballs`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:97` hands the work to `compareMetaballs`. A search of its chain (20 files and 1640 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:97` hands the work to `compareMetaballs`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/metaball-fitting/compareMetaballs.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.applyAnalyticPublication

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:111` hands the work to `applyRecoveryAnalyticPublication`. No file of its chain cites a work, yet it fixes numbers such as `40` at `src/internal/artifact-reconstruction/applyRecoveryAnalyticPublication.ts:21`, `64` at `src/internal/artifact-reconstruction/applyRecoveryAnalyticPublication.ts:21`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:111` hands the work to `applyRecoveryAnalyticPublication`. `src/internal/artifact-reconstruction/checkRecoveryCurveOverride.ts:25`: a `NaN` `dataUpperEstimateMm` is accepted (repair: require a finite bound).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:111` hands the work to `applyRecoveryAnalyticPublication`. A search of its chain (2 files and 143 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:111` hands the work to `applyRecoveryAnalyticPublication`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/artifact-reconstruction/applyRecoveryAnalyticPublication.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.assembleFieldComplex

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:125` hands the work to `assembleRecoveryFieldComplex`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/atlas-compilation/assembleRecoveryFieldComplex.ts:331`, `1022` at `src/internal/operation-settings/RECOVERY_METRE_TOLERANCE.ts:5`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33` was not traced to them across 19 files and 1750 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:125` hands the work to `assembleRecoveryFieldComplex`. Its chain reaches parts that accept broken input: `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width); `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/restrictRecoveryEventCurve.ts:15`: a `NaN` bound passes and yields a piece of `NaN` width (repair: require finite ordered bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:125` hands the work to `assembleRecoveryFieldComplex`. A search of its chain (19 files and 1750 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:125` hands the work to `assembleRecoveryFieldComplex`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/assembleRecoveryFieldComplex.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.compileAtlas

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:139` hands the work to `compileRecoveryAtlas`. No file of its chain (2 files and 97 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:139` hands the work to `compileRecoveryAtlas`. Unproven. The chain (2 files and 97 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:139` hands the work to `compileRecoveryAtlas`. A search of its chain (2 files and 97 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:139` hands the work to `compileRecoveryAtlas`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.compileEventDomain

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:157` hands the work to `compileRecoveryEventDomain`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/atlas-compilation/compileRecoveryEventDomain.ts:290`, `4` at `src/internal/atlas-compilation/compileRecoveryEventDomain.ts:291`, `4` at `src/internal/atlas-compilation/compileRecoveryEventDomain.ts:341`, `4` at `src/internal/atlas-compilation/compileRecoveryEventDomain.ts:343` was not traced to them across 16 files and 1041 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:157` hands the work to `compileRecoveryEventDomain`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width); `src/internal/event-curves/restrictRecoveryEventCurve.ts:15`: a `NaN` bound passes and yields a piece of `NaN` width (repair: require finite ordered bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:157` hands the work to `compileRecoveryEventDomain`. A search of its chain (16 files and 1041 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:157` hands the work to `compileRecoveryEventDomain`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/compileRecoveryEventDomain.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.compileNativeNamedChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:173` hands the work to `compileRecoveryNativeNamedChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/atlas-compilation/compileRecoveryNativeNamedChart.ts:206`, `4` at `src/internal/atlas-compilation/compileRecoveryNativeNamedChart.ts:206`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`, `4` at `src/internal/atlas-compilation/compileRecoveryEventDomain.ts:290` was not traced to them across 17 files and 1301 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:173` hands the work to `compileRecoveryNativeNamedChart`. Its chain reaches parts that accept broken input: `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width); `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/restrictRecoveryEventCurve.ts:15`: a `NaN` bound passes and yields a piece of `NaN` width (repair: require finite ordered bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:173` hands the work to `compileRecoveryNativeNamedChart`. A search of its chain (17 files and 1301 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:173` hands the work to `compileRecoveryNativeNamedChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/compileRecoveryNativeNamedChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.prepareAnnularChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:187` hands the work to `prepareRecoveryAnnularCompilation`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:187` hands the work to `prepareRecoveryAnnularCompilation`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:187` hands the work to `prepareRecoveryAnnularCompilation`. A search of its chain (9 files and 403 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:187` hands the work to `prepareRecoveryAnnularCompilation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/prepareRecoveryAnnularCompilation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.realizeAnalyticDomains

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:201` hands the work to `realizeRecoveryAnalyticDomains`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/atlas-compilation/realizeRecoveryAnalyticDomains.ts:215`, `4` at `src/internal/atlas-compilation/realizeRecoveryAnalyticDomains.ts:347`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:201` hands the work to `realizeRecoveryAnalyticDomains`. Unproven. The chain (6 files and 456 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:201` hands the work to `realizeRecoveryAnalyticDomains`. A search of its chain (6 files and 456 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:201` hands the work to `realizeRecoveryAnalyticDomains`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/realizeRecoveryAnalyticDomains.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.realizeTensorFamilies

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:214` hands the work to `realizeRecoveryTensorFamilies`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts:89`, `4` at `src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts:92`, `4` at `src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts:92`, `4` at `src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts:103`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:214` hands the work to `realizeRecoveryTensorFamilies`. A family that fails a check keeps the contour walls and is reported with its reason in `diagnostics` (`checkRecoveryTensorFamily.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:214` hands the work to `realizeRecoveryTensorFamilies`. A search of its chain (5 files and 280 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:214` hands the work to `realizeRecoveryTensorFamilies`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-compilation/realizeRecoveryTensorFamilies.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.reconstructModel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:227` hands the work to `reconstructRecoveryModel`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:227` hands the work to `reconstructRecoveryModel`. Its chain reaches parts that accept broken input: `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:227` hands the work to `reconstructRecoveryModel`. A search of its chain (35 files and 3004 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:227` hands the work to `reconstructRecoveryModel`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/artifact-reconstruction/reconstructRecoveryModel.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.describeDomains

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:240` hands the work to `describeRecoveryDomains`. No file of its chain (2 files and 388 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:240` hands the work to `describeRecoveryDomains`. Its body lists unattributed triangle ranges and unassigned boundaries with a diagnostic, and leaves `attempted` and `admitted` null where undecided.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:240` hands the work to `describeRecoveryDomains`. A search of its chain (2 files and 388 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:240` hands the work to `describeRecoveryDomains`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/artifact-reconstruction/describeRecoveryDomains.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.describeNamedDomains

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:252` hands the work to `describeRecoveryNamedDomains`. No file of its chain (1 files and 170 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:252` hands the work to `describeRecoveryNamedDomains`. Unproven. The chain (1 files and 170 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:252` hands the work to `describeRecoveryNamedDomains`. A search of its chain (1 files and 170 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:252` hands the work to `describeRecoveryNamedDomains`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/artifact-reconstruction/describeRecoveryNamedDomains.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryReconstruction.ts#AutoMovieRecoveryReconstruction.reconstructRecovery

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:265` hands the work to `reconstructRecovery`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/atlas-compilation/realizeRecoveryAnalyticDomains.ts:215`, `4` at `src/internal/atlas-compilation/realizeRecoveryAnalyticDomains.ts:347`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`, `4` at `src/internal/atlas-compilation/realizeRecoveryTensorFamilies.ts:89`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:265` hands the work to `reconstructRecovery`. Unproven. The chain (22 files and 1824 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:265` hands the work to `reconstructRecovery`. A search of its chain (22 files and 1824 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryReconstruction.ts:265` hands the work to `reconstructRecovery`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/artifact-reconstruction/reconstructRecovery.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
