# Testing

Test each production module's own logic in milliseconds under the [testing checklist](../contracts/development/testing.md). Use independent settings, brief, screenplay or study expectations. Verify scripted outcomes across seeds and stable state hashes across repeated runs.

Test a rule or table on its own input domain.

Test geometry operators on made inputs under [construction](../3d-modeling/crafting/construction.md#tests). Reuse installed validators for authored data.

## Motion checks

A production law takes the bounded checks [motion verification](../motion/laws/verification.md) lists: evaluate the resolved plan at the times it names and assert each bound on the result, across the bodies the [relational goals](../contracts/development/behaviors.md#relational-goals) item requires.

Use a stored or synthetic prepared body as the input to motion unit tests.

The installed vocabulary tests each action's mechanics. Test the production's choices and coordination, then inspect them in the catalog case.

## What a test is not

Exercise real code without monkey-patching globals or internals or replaying recorded fixtures. Verify visible results in catalog stills and record media inspection and user observations in the acceptance record.

## Files and runs

Write each case as an exported `test_*` function under `test/features/`, assert with `TestValidator` from `@nestia/e2e`, and keep helpers in `test/helpers/` or unexported. Each exported test function answers the testing checklist.

Run the suite, or a selection of it, with the test command. An empty suite, an invalid or unmatched selection, or an import or test failure leaves the run unsuccessful; report the executed cases and totals.

## Finishing a change

Read compile errors from the lint command, the single running checker. Finish source work with the lint, Evidence and test commands. Verify preserved and changed behavior in its actual consumer. Use affected stills and user observations where needed.
