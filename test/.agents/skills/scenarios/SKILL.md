---
name: scenarios
description: Proves behavior across real process, installation, browser and file boundaries.
---

# Host scenarios

Reach the code under test through its published entry points, a separate process or the installed packages, never through workspace internals. Give the far side only what a real caller would have, and keep reference data on the near side. Read results through the boundary's own outputs: files, exit status, JSON reports, decoded media or pixels.

Cover what only packing and installation can break:

- Resolve packages from the production's `package.json`, not from the test file's workspace.
- Load a package through both `import` and `require`, and require one shared instance.
- Exercise each published subpath, and read packaged assets and guides from the installed folder. A file missing from the package's `files` still resolves in the workspace.
- Remove one required entry from an in-memory copy of the packed file list and require the check to name it.

Release every process, server, browser and temporary path the scenario created in `finally`. Stop only processes the scenario itself started.
