# Testing

Test each module's own logic in milliseconds under the [testing checklist](../contracts/development/testing.md).

- Check scripted outcomes across seeds, and state hashes across repeated runs.
- Test a rule or table on its own input domain.
- Test geometry operators on made inputs under [construction](../3d-modeling/crafting/construction.md#tests).
- Check authored data with the installed validators.

## Motion checks

Test a production row or law under [motion verification](../motion/laws/verification.md). Give its unit tests a stored or synthetic prepared body.

The installed vocabulary tests each action's mechanics. Test only the production's choices and coordination, then inspect them in the catalog case.

## Real code

Exercise real code. Never monkey-patch globals or internals, and never replay recorded fixtures.

Judge visible results in catalog stills, not in tests. Record media inspection and user observations in the acceptance record.

## Files and runs

Write each case as an exported `test_*` function in a `test_*.ts` file under `test/features/`. Assert with `TestValidator` from `@nestia/e2e`. Keep helpers in other files, such as under `test/helpers/`.

Run `pnpm test`, or select files by name with `pnpm test --include <term>` or `--exclude <term>`. A run with no matched case fails, as does an import or test failure. Report the executed cases and totals.

## Finishing a change

Read compile errors from the lint command, the single running checker. Finish source work with the lint, Evidence and test commands.

Verify preserved and changed behavior in its actual consumer. Inspect the affected stills when a change alters a picture.
