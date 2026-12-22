# Contribution guidelines

## Public content

- Create fictional examples and test fixtures from scratch. Never reuse personal material, even after anonymization.
- Keep private conversations, requests, internal instructions, work reports, approval records, credentials, personal data, local paths, private links, performance experiments, comparative research and analyses of other projects' code outside the public repository.
- Preserve author credits, licenses, copyright notices, sources, dependency information and compatibility guidance. Obtain explicit approval from the project owner before publishing optional comparisons or evaluations of other projects.
- Keep README and changelog entries focused on usage, features, changes and attribution. Preserve essential technical specifications and regression tests.
- Apply these rules to code, comments, tests, documentation, images, build artifacts, commit messages, branch names, pull requests, issues and GitHub Actions logs.

## Review and release

- Immediately before each commit, inspect the staged diff and any binary or generated files. Immediately before each push, review every outgoing commit, its message, the branch name and the full outgoing diff. Check proposed posts and workflow output for private information before publication.
- Stop publication if unsuitable material is found. Move it to private storage and review the cleaned changes again. For existing exposures, check history, branches, tags, pull requests, artifacts and logs even after the current file is fixed.
- Exclude unnecessary files, source maps, temporary builds, logs, caches and unused images. Keep all files required for installation and execution, including required release builds.
- Preserve existing features, user settings, installation and automatic update compatibility. Remove completed branches only after checking for unmerged changes and open pull requests.

## Project guidance

- Check the target branch and HEAD. Read `manifest.json` and `readme.md` for the current workflow. The reference manual under `userguides/` primarily covers the upstream workflow. Keep unrelated upstream documentation intact.
- Preserve Original mode, existing memory content, character and alternate-universe boundaries, source ranges, special Outlets and activation settings, including recent Scene rotation. Numeric metadata alone does not verify legacy ranges.
- Evaluate model quality separately from storage, rotation and message hiding. Valid JSON alone cannot establish event completion or summary accuracy.
- Keep fixes focused. Document trade-offs for broader alternatives. Review affected functions, imports and exports for unintended changes. Reuse existing functions and styles where possible.
- Follow established terminology in `locales/` and translate new keys in the applicable locales. Exclude `en*.json` from localization edits. Review changelog and manifest edits only when in scope.
- Verify the host checkout and extension under test. Build and test runtime changes before release and identify untested environments. Documentation-only changes require neither a version bump nor a bundle rebuild.

## Data ownership

- Use an independent namespace for extension settings, chat metadata, browser storage, files, commands, events and UI. Respect the host's shared interfaces and other extensions' ownership of their data.
- Copy legacy data only when the destination is absent. Verify the saved copy by reading it back before treating migration as complete. Preserve legacy data except verified identical duplicates in extension_settings. For a shared upstream identifier, cleanup also requires a complete installed-extension inventory confirming upstream is absent. Never remove other user data or remove user data on uninstall.
- Test installation, migration, updates and coexistence with the upstream extension when applicable. Keep credits, licensing and the provenance of modified code intact.
