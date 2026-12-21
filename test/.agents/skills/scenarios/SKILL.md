---
name: scenarios
description: Proves behavior across real process, installation, browser and file boundaries.
---

# Host scenarios

A scenario proves what an in-memory unit test cannot: that behavior survives a real boundary such as a separate process, an installed package, a browser, a file format or a native importer.

## Cross the boundary as a user does

Reach the code through its published entry points, a separate process or the installed packages, never through workspace internals. Give the far side only what a real caller would have. Keep reference data on the near side. For example, a child process that regenerates a person receives only the public proposals, while the original mesh stays in the parent for comparison.

## Check an installation

Cover what only packing and installation can break:

- Resolve packages from the production's `package.json`, not from the test file's workspace.
- Load a package through both `import` and `require`, and require one shared instance.
- Exercise each published subpath, and read packaged assets and guides from the installed package folder. A file missing from the package's `files` still resolves in the workspace.
- Compare the packed file list with the built tree. Remove one required entry from an in-memory copy of the list and require the check to name it.

## Judge from independent evidence

Derive expected bytes and values as [unit tests](../../../../.agents/skills/development/testing/unit.md#expectations) derive expectations, such as encoding the expected wire format directly from its specification. Read results through the boundary's own outputs: files, exit status, JSON reports, decoded media or pixels.

Assert the observable contract, including refusals and partial results, rather than an internal intermediate the boundary does not publish.

For a [declaration](../../../../.agents/skills/project/SKILL.md#compiler-ownership) exercised through an installed SDK, check the intended action, shape or spatial relation on the compiled result. Choose an input variation that would expose a mistaken unit, frame or contact. Successful loading alone verifies only packaging.

## Leave nothing behind

Release every process, server, browser and temporary path the scenario created in `finally`, so a failing assertion still cleans up. Stop only processes the scenario itself started.
