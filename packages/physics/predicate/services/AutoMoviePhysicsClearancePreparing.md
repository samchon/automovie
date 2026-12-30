# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns preparing pose-independent collision data (enclosing balls, mesh/terrain BVH trees, convex separation cores, and per-link faults) for rigid link solids (`src/services/AutoMoviePhysicsClearancePreparing.ts#prepare`, delegating to `prepareClearance.ts` -> `prepareClearanceSelections(false)`). Every output (`links`, `faults`, `balls`, `trees`, `cores`, ordered `errors`) traces directly to caller `props.links`, normalizing invalid `parent` indices to `-1`, mending or omitting broken meshes/terrains, and preserving valid solids beside faulty ones across boxes, spheres, capsules, cylinders, hulls, meshes, and terrains without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClearancePreparing.test.ts` passed with `@automovie/geometry` (`15/15`). The reported outcomes apply only to earlier implementations.

Previously, `readSurfaceDistance.test.ts` rejected faces at scales 2⁻⁵⁴⁰ and 2⁻⁶⁰⁰ m. Testing the raw cross product after rotation could discard a real face when its area rounded to zero. `placeSurfaceCorners` now checks the original indexed positions with Geometry’s adaptive `hasTriangleArea` before packing each valid face. It keeps turned coordinates separate from the translation. `encloseLink` includes the original translation in its bounds. No pose repeats the area test. The selection prepared each tiny triangle alone and beside a larger distant face. Both link orders retained its projected witness and proved the overlap. The selection included the preparation service’s invalid inputs, reuse and restoration controls.

[prepare](../../src/services/AutoMoviePhysicsClearancePreparing.ts) reaches [prepareClearance](../../src/internal/clearance/prepareClearance.ts). One-shot links using the same immutable list must preserve their own carrier faults. Shared geometry and per-link diagnostics need a fresh comparison through both pose and time consumers. The [public cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) and affected consumers have no same-revision run or independent review for this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

When one immutable singleton wrapper is used on many links, the one-shot loop still fetches its first element per link. Physics should reuse the completed row by wrapper as well as by solid, with a new carrier check at every position. Keep repaired rows out of the lookup.

- Requested work: Reviewed and applied (`15/15` passed with `@automovie/geometry`): passes `retain = false` to skip all 4 cross-call retention `Map`s and ball copies while lazily creating `<= 1` request-local deduplication `Map` only when `stated.length > 1 || stated[link].solids.length > 1` (`oneShotMaps <= 1` guarded at `N = 8, 16`), shares `EMPTY_PREPARED` for empty `solids: []`, builds BVH trees only for meshes and non-planar terrains, and builds convex cores only for analytic/hull/cylinder solids.
- Physical response: Reviewed and applied; pose-independent shape preparation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; constructs the per-link enclosing balls and per-mesh/terrain BVH trees used by broadphase and narrowphase queries.
- Continuous clearance: Reviewed and inapplicable; pose-independent preparation consumed by continuous proofs.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds; reports negative sizes, empty hulls, broken/open/miswound meshes, partial terrain coverage, and invalid parents in declared order.
- Approximation: Reviewed and applied; `cylinderSpread` includes the outward rounding of the circumscribed radius, planar terrains skip triangulation (`trees = null`), and enclosing balls rescale linearly (`scale = 3.5`, within `1e-11`).
- Total cost: Reviewed and applied in `prepareClearanceSelections.ts` with `@automovie/geometry` (`15/15` passed): linear in link count and unique mesh/terrain triangles paid once before any pose reads, passing the `oneShotMaps <= 1` allocation gate at `N = 8, 16` (one O(1) local dedup map on multi-solid requests is strictly cheaper than rebuilding duplicate BVHs/cores) and releasing it on return with zero cross-call retention.

Previously, `readSurfaceDistance.test.ts` lost a unit edge when the mesh quaternion (0.5, 0.5, 0.5, 0.5) turned a face at x = 2⁵⁴ m. Checking the original area alone left two packed corners equal. `placeSurfaceCorners` now evaluates the turn on Geometry’s dyadic grid in blocks of at most 256 vertices. It skips the turn and its scratch for identity rotation. The checks after the repairs recovered the projected point (0.25, 0, 0.25) m and the −0.0625 m gap for both link orders at 0 and ±2⁵⁴ m. Rotations whose final coordinates still need rounding are checked only for the quaternions named on this page. The total cost of turning a mesh is unmeasured.

An earlier review found that rounding a turned mesh before projection lost contact even at x = 1 m. Preserve original face indices and the solid turn through projection. A complete check of both rotations and their cost is pending.

Previously, the independent checks found that rounding a rotated box or hull before the final link turn erased contact. Keep the source coordinates, rotation and translation together through preparation and bound all omitted rounding in the enclosing ball.

`placeSurfaceCorners` carries one original triangle index per turned face. `encloseLink` includes the tree rounding error and Geometry’s `turnError` around each compound support. An earlier check found a rotated point outside its compound link ball after translation cancelled its rounded coordinates. The repaired `readLinkDistance.test.ts` enclosed the exact residual and retained the −2⁻⁵⁸ m hit in both orders. `readSurfaceDistance.test.ts` preserved contact through both turns at 1, 2⁵⁰ and 2⁵⁴ m. Identity trees retained zero source indices. Turned 8- and 16-face trees retained 32 and 64 bytes of indices. The public suites passed the preparation, validation and restoration controls.

Geometry adds the `turnError` and the low part of each prepared core's translation to the error of an uncertified gap. `searchCores.test.ts` compared turned and offset capsules, boxes and hulls with the exact gap. It passed. The two cyclic rotations in `readSurfaceDistance.test.ts` took the same mesh face to the X and Y planes. Fresh preparation built one tree per request. Both operand orders retained the interval around 0.5 m and the signed residual on each of 8 and 16 requests. The full Physics suite and total allocation counts remain unverified.

The earlier ground control lost the solid turn error after preparation. The face and rim bounds both omitted the lower capsule end. Physics must carry the prepared error to both decisions.

`IClearanceCorners` passes the stored displacement bound to `readGroundDistance`. The bound on signed distance also covers a change of nearest feature at a rim. `projectGroundFace` uses the original corners when the plane interval straddles zero or a cutoff and accepts the projection only on the finite face. The public preparation tests passed. The final ground and surface run passed all 83 tests, including a −2161727821137838 × 2⁻¹⁰⁶ m gap and its strict equality cutoff. At 8 and 16 poses the clear cases read the original array zero times and the ambiguous comparisons once per pose.

An earlier review showed that a rounded turned triangle in a prepared tree displaced a touching segment. `placeSurfaceCorners.ts` retains the input arrays and turn. After the single rounding of each exact coordinate, twice the largest coordinate error bounds the length of the three errors. `buildSurfaceTree.ts` expands each coordinate outward and permutes the original triangle indices with its leaves. `readSurfaceDistance.test.ts` matched the origin control for one, two and three supports at a local abscissa of 2^54 m. The new preparation needs independent review.

Previously, `readSurfaceDistance.test.ts` checked the prepared turns at 0 and 2^54 m. All three hull sizes gave coincident witnesses on x = 0.48 m, y = 0.96 m, with z on the shared portion of the edge. A zero requested gap still reported the open mesh as untested. For finite ground, `originalMeshCorners.ts` uses the leaf permutation to recover the original vertices after screening the stored heights. The complete and screened extractions returned identical witnesses at 8 and 16 faces. Independent review of this preparation is pending.

The new finite-face control in `readSurfaceDistance.test.ts` also feeds one-shot preparation into the public opening proof. At 8 and 16 faces it compares a full scan with the screened vertices, then uses the same source geometry in the fresh proof for the 0.5, 0.25 and 0.5 m requests. The test requires the foot at z = 2 m in either order and matching interval answers across preparation routes. These additional assertions are unrun.

In `prepareClearanceSelections.ts` a repeated compound list reused each core but repeated the enclosure and allocated three new rows per link. Physics can reuse a valid row while retaining the current link's parent and findings. Broken and temporary lists must bypass this shortcut.

The one-shot path now records the first complete compound row by immutable list identity in the existing shape table. For L occurrences of the same valid list of C solids, `prepareClearanceSelections.ts` encloses C solids once, then copies four numbers per repeat. It formerly visited LC solids for enclosure. A repeated link still checks its own parent first. A failed shape never supplies a reusable list. The map holds at most one entry per distinct valid solid and one index per completed compound list. The repeated-solid allocation cases in `AutoMoviePhysicsClearancePreparing.test.ts` and the fresh opening comparisons need execution on these changes.

[The one-shot builder](../../src/internal/clearance/prepareClearanceSelections.ts) now records a complete singleton row under both the immutable list and the solid. For N links sharing that wrapper this reduces its indexed element reads from N to one. For N different wrappers the identity lookup still costs N probes and up to N extra entries in the same request-local map. All N carrier checks and four ball values per link remain. [The public preparation cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) cover invalid parents, broken shapes, unit changes and one-shot map counts. The repeated-wrapper and fresh-versus-restored proof costs are unmeasured here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` builds bounding balls, BVH trees, and convex separation cores once from pose-independent shapes so downstream `Clearance`, `ClearanceReading`, and `ClearanceProof` reuse them across poses and intervals with zero rebuilds. Duplicate valid solid object references within one request are deduplicated via one request-local `Map` without retaining cross-call state or global caches, and `src/services/AutoMoviePhysicsClearancePreparing.test.ts` (`15/15`) verifies `restores the original hierarchy after replacing one immutable selection` comparing against fresh `prepare(alone(structuredClone(changed)))` across edit and restore.

The one-shot table dies on return. The three immutable rows for solids, trees and cores can be shared while each link retains its own parent, ball slot and fault. Repeated invalid lists still report every source in link order. The shared-list work counts and the independent comparison with retained selections remain unverified.

The one-shot table stores only successful geometry. The [carrier check](../../src/internal/clearance/prepareClearanceSelections.ts) runs before looking up the row, so a repaired parent stays local to its link. A row with a broken solid cannot suppress the next link’s diagnostic. The table dies after this collection. The [ground preparation cases](../../src/internal/clearance/prepareClearanceGrounds.test.ts) compare replacement and repair with a fresh collection. Their outcomes on this change are unknown.

- satisfied: false

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepareSelections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns creating a request-scoped selection preparer (`prepareClearanceSelections(true)`) that prepares successive link selections from an immutable solid collection, sharing valid solid trees, convex cores, and link bounding balls by reference until the caller drops the function while excluding `temporary` solids and broken shapes from retention so one-pose shapes never accumulate and broken shapes emit ordered diagnostics every time. It serves arbitrary immutable solid collections without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClearancePreparing.test.ts` passed with `@automovie/geometry` (`15/15`).

[prepareSelections](../../src/services/AutoMoviePhysicsClearancePreparing.ts) reaches [prepareClearanceSelections](../../src/internal/clearance/prepareClearanceSelections.ts). An unchanged wrapper is insufficient when the caller marks one of its solids temporary. Recheck eviction, temporary inputs and restoration through the changing-shape reader. The [public cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) and affected consumers have no same-revision run or independent review for this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The selection factory allocated four retention maps before receiving a collection. Empty or entirely temporary collections have no reusable entries. Allocate each table only on its first valid insertion. Retain independently valid members of a mixed row and skip each temporary one.

- Requested work: Reviewed and applied in `prepareClearanceSelections.ts` (`15/15` passed): caches valid solid `(tree, core)` in `retainedKnown` (cap `1024`), singleton lists in `singleLists` (`1024`) and `singleAliases` (`256`), and multi-solid lists in `multiLists` (`256`) with true LRU recency promotion via `recall`, shares `EMPTY_PREPARED` for empty lists, skips rebuilds (`0` transform reads) on repeated selections, and recomputes broken and `temporary` solids fresh.
- Physical response: Reviewed and applied; pose-independent shape preparation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; shares exact BVH trees and bounding balls consumed by broadphase/narrowphase readers.
- Continuous clearance: Reviewed and inapplicable; pose-independent preparation.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds; preserves bit-identical output and fault ordering (`second` deep-equals fresh `prepare(links)`).
- Approximation: Reviewed and applied; shares identical conservative cylinder prism and bounding-ball enclosures as `prepare`.
- Total cost: Reviewed and applied (`15/15` passed with `@automovie/geometry`): `O(L)` lookup plus `balls.set` on repeated selections (0 rebuilds), strictly beating fresh `prepare` (`O(L * S + triangles)`), with capacity-bounded true-LRU maps (`<= 1024` shapes, `<= 1536` list entries, eviction and recency promotion verified) released when the closure drops.

`prepareClearanceSelections` uses the same `placeSurfaceCorners` before storing a tree for reuse. Reusing the collapsed face from the earlier rotation failure would repeat the incorrect clearance. The checks after the repairs exercised preparation and restoration. The selection covered repeated lists and shape edits. The later counts below cover rebuilt trees and retained arrays. The cost of the turn itself across selections is unmeasured.

The same split rotation changes the sign of a gap when the selected shape is a turned hull. Recheck selection, edit and undo against fresh preparations with the original vertices retained.

Previously, `readSurfaceDistance.test.ts` checked five selections of two turned meshes with 8 and 16 faces. `prepareClearanceSelections` built two trees against five cold trees, with no further position reads during repeated preparation of the first mesh. Two hull rotations likewise retained two original point arrays against five cold arrays. That saved three 192-byte coordinate buffers across the five selections. Both runs compared the selected bodies and signed readings against fresh calls after the edit and undo. The full public preparation suite passed.

Previously, 33 selected cases passed. In `readSurfaceDistance.test.ts`, alternating two rotated meshes over 8 and 16 selections retained two distinct trees in each run. Rebuilding from the same inputs allocated 8 and 16 distinct trees and read the rotations 4 and 8 times as often. Every later selection read neither rotation during preparation. The full Physics suite and total allocation counts remain unverified.

The one-point hull control exposed a difference between a mesh with retained source indices and an unturned mesh. Physics must carry the same source point and transforms through either selection.

The selected and fresh preparations feed identical original points into `placeMeshPoint`. `readSurfaceDistance.test.ts` passed both the translated hull cases and the two rotated meshes across 8 and 16 selections. The two retained trees replace 8 and 16 fresh trees and the two retained hull arrays occupy 384 bytes versus 960 bytes across five fresh preparations. The public selection, eviction and undo tests passed. These counts cover retained geometry and preparation work, excluding unrelated allocations in the test harness.

The rotated mesh failure found also affected retained trees. The selection cache now shares the original indices and turn with the tree. `readSurfaceDistance.test.ts` reused the same tree after the eighth face moved into its first leaf. Both orders stayed blocked over [0, 1] s. At 8 and 16 faces the existing selection, edit and undo checks still matched fresh reads. The combined change awaits independent verification.

Previously, `readSurfaceDistance.test.ts` and `AutoMoviePhysicsClearancePreparing.test.ts` passed. The retained selection reused the same tree and kept source index 21 in its first four faces. With that permutation, both orders blocked the whole one-second opening. The repeated segment queries allocated one original face per retained workspace versus 8 or 16 for fresh workspaces, and a distant query filled no slots. The shared selection and all affected consumers still need independent verification.

The extended turned-ground case in `readSurfaceDistance.test.ts` holds the selection fixed while changing and restoring the requested gap. It checks tree identity and zero original position reads during each repeated selection, then compares the consumer's ordered opening answers to fresh proofs. This separates preparation work from the source reads needed at a close pose. The new comparison awaits execution.

In the retained path `prepareClearanceSelections.ts` now keeps the bounded solid map separate from the one-shot row indices. An immutable compound list hits `multiLists` before its elements are visited. A changed parent is checked even when the list hits. A temporary solid bypasses the list and its own shape entry. For K identical valid selections within capacity, one enclosure and K copies of four coordinates suffice per distinct list. K fresh calls enclose the list K times. `AutoMoviePhysicsClearancePreparing.test.ts` covers replacement, eviction and restoration. The changed branch and its proof consumers await the joint run.

[The selection factory](../../src/internal/clearance/prepareClearanceSelections.ts) now constructs zero retention maps for an empty collection or for exclusively temporary solids. The eager control allocated four. A first reusable singleton can require three tables and a compound wrapper adds the fourth. List lookup still checks temporary membership first. A valid member of a mixed row can be reused independently, but the temporary row cannot enter the list cache. No trees are traversed for collisions during selection. The [public cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) exercise temporary replacement, eviction and restoration. The revised counts and downstream proof results remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareSelections` prepares each valid solid's BVH tree and convex core once and each valid link list's bounding ball once within the returned closure's lifetime (`first.value.trees[0][0] === second.value.trees[1][1]`, `first.value.cores[0][1] === second.value.cores[1][0]`, `0` rebuild reads), copying `ball.slice()` on store so output buffers stay independent and promoting hot keys via LRU `recall`. Broken shapes and `temporary` solids are never retained, zero global caches exist, dropping the returned function releases all 4 bounded maps, and `src/services/AutoMoviePhysicsClearancePreparing.test.ts` (`15/15`) verifies `restores the original hierarchy after replacing one immutable selection` matching fresh `prepare(alone(structuredClone(changed)))` and preserving the retained tree reference on restore.

The retained keys never contain one-shot row numbers. `prepareClearanceReader.ts` and `prepareClearanceGrounds.ts` can share the resulting immutable list while keeping transforms and answers per link. Replacement creates a different list. A failed selection cannot replace the previous valid entry. The revised handoff to both consumers remains unverified.

The retained keys are immutable list and solid identities. The [selection builder](../../src/internal/clearance/prepareClearanceSelections.ts) keeps at most 1024 individual solids, 1024 singleton lists, 256 singleton aliases and 256 compound lists. Each selection rebuilds link-local parent findings in input order. The [changing-shape resolver](../../src/internal/clearance/prepareChangingShapes.ts) owns its own factory, so a proof cannot supply an old pose’s findings to another proof. An evicted selection must match a fresh rebuild.

- satisfied: false

# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns concatenating independently prepared `IPrepared` collections into one combined `IPrepared` collection (`src/services/AutoMoviePhysicsClearancePreparing.ts#join`, delegating to `src/internal/clearance/joinClearances.ts`). Every element (`links`, `faults`, `balls`, `trees`, `cores`) traces directly to `props.parts`, offsetting non-negative `link.parent` indices by each part's link offset while keeping world-carried links (`parent < 0`), `trees`, `cores`, and `faults` by reference, serving empty, single-part, multi-part, and repeated-part combinations without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsClearancePreparing.test.ts` passed with `@automovie/geometry` (`15/15`).

[join](../../src/services/AutoMoviePhysicsClearancePreparing.ts) reaches [joinClearances](../../src/internal/clearance/joinClearances.ts). Joining reindexes non-root parents and copies the fault rows with their links. Verify the shared tree and core rows after replacement and restoration through a proof using the new indices. The [public cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) and affected consumers have no same-revision run or independent review for this batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

Joining one populated part with empty parts still copied every row and the entire ball buffer. A parent in the first part was also copied when its index stayed unchanged. Physics can reuse the only populated input or the unchanged link records when several parts contribute.

- Requested work: Reviewed and applied (`15/15` passed); returns `parts[0]!` directly when `parts.length === 1` (0 allocations), pre-sizes output arrays once after summing link counts, copies `balls` in bulk via `Float64Array.prototype.set`, keeps `parent < 0` link records and all `trees`/`cores` by reference, and performs `0` solid transform reads (`AutoMoviePhysicsClearancePreparing.test.ts` at `N = 8, 16`).
- Physical response: Reviewed and inapplicable; structural concatenation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and applied; preserves every part's prepared bounding balls and BVH trees intact.
- Continuous clearance: Reviewed and inapplicable; pose-independent composition.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and inapplicable; exact bit-identical concatenation (`assert.deepEqual` vs combined `prepare` across `[]`, `[machine]`, `[person, machine]`, `[machine, person, post, machine]`).
- Total cost: Reviewed and applied (`15/15` passed with `@automovie/geometry`): `O(totalLinks)` time and 1 `Float64Array(4 * totalLinks)` plus 4 pre-sized arrays (0 allocations for 1 part), strictly beating combined `prepare` which rebuilds all shapes.

[joinClearances](../../src/internal/clearance/joinClearances.ts) counts populated parts while computing total length. With one populated part and any empty neighbours, it now returns that preparation directly. This avoids four link arrays, one 4N-double buffer and N row copies. With several populated parts it copies each ball row once and allocates a new link only for a shifted non-root parent. Part order, fault slots and root parents are unchanged. [Public join cases](../../src/services/AutoMoviePhysicsClearancePreparing.test.ts) compare joined and freshly prepared bodies before replacement and after undo. Empty neighbours and shifted proof consumers remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`join` reuses every part's already-prepared `trees`, `cores`, `faults`, `balls`, and world-carried `link` entries without recomputing any solid geometry (`0` solid transform reads vs fresh `prepare`), and returns `parts[0]!` untouched for single-part inputs. No global cache is used, and `AutoMoviePhysicsClearancePreparing.test.ts` (`joining an edited part and restoring it agrees with fresh combined preparation`, passed in the `49/49` clearance/wind run) verifies edit and restore parity against fresh combined `prepare(structuredClone([...left, ...replacement]))`.

No link-local form changes with a new index. [Joined rows](../../src/internal/clearance/joinClearances.ts) retain the trees, cores and solid identities of their source parts. The [proof grounds](../../src/internal/clearance/prepareClearanceGrounds.ts) read the joined parents for the new collection before common-motion cancellation. No prior pair index is reused. Compare witnesses and findings after replacing and restoring a part at a nonzero offset.

- satisfied: false
