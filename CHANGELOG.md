# Changelog

All notable changes to `fancy-cli` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Pre-1.0:** breaking changes land in MINOR releases. Read the entry, not the
> version number.

## [Unreleased]

### Changed

- The npm description calls the package `fancy-cli`, its real name. **Consumer action:** none.

## [0.9.2] - 2027-01-01

### Fixed

- `diff` no longer runs out of memory comparing large equal files or a small
  edit surrounded by unchanged text. Common ends and unshared lines need no
  alignment table; packed table storage is capped at 8 MiB, with an exact
  linear-memory fallback for larger alignments. Patch text and deletion-first
  ties are unchanged, including in the fallback. Large changed regions can
  still take time; no input is refused or replaced with a coarser patch.
  **Consumer action:** none. No runtime dependency was added.

### Security

- Patch the Vite development dependency tree for GHSA-p4f5-76q4-ffq7; dev-server only; the published package is unchanged.

### Changed

- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- **Docs:** `AGENTS.md` added: the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. `CONTRIBUTING.md` added for the contributor notes, with `CLAUDE.md` as a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.
- CI: re-pin org third-party allowlist to 2614224

## [0.9.1] - 2026-11-15

### Fixed

- **`add` no longer reports files it just wrote as "Skipped existing file(s)".** The registry inlines shared `lib/` files (`cn.ts`, `use-id.ts`, ...) into every item that needs them, so adding several components, or one with registry dependencies, listed each shared file as skipped and told you to pass `--overwrite`, on a project where nothing existed before the run. Adding react-fancy's media Channel components to an empty project reported 96 such files. A file this run already wrote is now not revisited, and a file that genuinely existed beforehand is counted once rather than once per item that carries it. Nothing to do: what lands on disk is unchanged, only the summary is right.

### Changed

- Rebranded the display name to Fancy Dev Kit (for SaaSy Agents). Package names, the npm scope, `fancy-cli`, the `fancy-ui` MCP server id and plugin name, and every URL are unchanged, so nothing to do.
- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.

## [0.9.0] - 2026-11-02

### Fixed

- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it — and this package puts breaking changes in MINOR releases and tells you in the README to read the entry before taking one. The instruction existed for the author, who has the file, and not for the consumer, who is the only one being instructed. Nothing for you to do; the file simply arrives from this release on.

### Security

- **The package manager is now found on `PATH` and run by absolute path.** On Windows, `add` and `add node` could run a `npm` / `pnpm` / `yarn` / `bun` program from the project directory instead of the installed one, and a lockfile in the project chose which name was looked up. Relative `PATH` entries and directories inside the project, including `node_modules/.bin`, are no longer searched, and the same applies to the programs a manager's own shim runs. If the manager isn't found, the command says so by name and exits non-zero. **Nothing for you to do, unless your package manager exists only inside the project directory:** then install it somewhere else on `PATH`.
- **Registry `dependencies` no longer reach a command line unchecked.** On Windows they were passed through `cmd.exe` unquoted. They must now be bare npm package names; anything else, including a version range, path or URL, is refused before any process starts, and is not printed as a command under `--no-install`. Exits non-zero with the vendored files left in place, and the hint gives the install command for the valid names. **Nothing for you to do** on the hosted registry beyond running that command if you see the error. If you run your own registry and list versions in `dependencies`, list bare names instead.
- Update Vitest to 4.1.12 for security fixes; dev toolchain only, nothing to do.

- `source-map-js` is pinned forward to `^1.2.2` via `overrides`. Versions up to
  1.2.1 allow an event-loop denial of service through indexed source-map section
  offsets, and it arrives here transitively through the build toolchain.
  **Nothing for a consumer to do, and no runtime change**: an npm package does
  not ship a lockfile, so this governs builds OF this repo, not anything
  installed FROM it. Recorded rather than left silent because the override it
  sits beside — `shell-quote` `^1.9.0`, added for an earlier advisory — was
  carried with no note of why, and had drifted back inside the vulnerable range
  before anyone looked.
- **Dev toolchain only — no runtime change, nothing for consumers to do.** The
  lockfile now resolves `vite` 8.3.5 (was 8.2.2), whose bundled
  `launch-editor` fixes GHSA-587h-7wmj-h5pm (HIGH, `fs.existsSync()` check
  bypassable on Windows), GHSA-698v-4r3x-3vcv (`escapeCmdArgs()` omits `%`
  escaping on Windows) and GHSA-r825-w8mm-5pxw (editor CLI flag
  misinterpretation). `vite` is only reached through the test/dev toolchain
  and the published package does not ship our lockfile, so the exposure was
  this repo's own dev server.

## [0.8.3] — 2026-09-13

### Fixed

- **The README no longer tells you to pin `npx fancy-cli@0.1.0`.** It was the
  "pin a version for reproducibility" example, and 0.1.0 has no `add node`, no
  update check, and prints `undefined` beside a first-party node. The example
  now pins 0.8.2 and says why that is the floor.
- **The README's command reference uses `npx fancy-cli@latest …`.** 0.6.0 moved
  every install string to `@latest` because npx caches by package name and
  otherwise keeps running whatever copy it fetched first; the `init`, `list`,
  `search` and `diff` examples here were missed.

Documentation only: **nothing to do.** The CLI's behaviour is unchanged.

## [0.8.2] — 2026-09-13

### Fixed

- **`add node` no longer tells you a first-party node comes from a package.**
  It printed the manifest's `name` beside the kind, and every first-party
  manifest set that to `particle-academy/fancy-flow-nodes` — a package that
  never existed. So every first-party install read as if the node came from a
  package, and an agent following it ran `composer require` into a 404.

  The line now names the registry the node was actually fetched from:

  ```
  @particle-academy/ui_effect from ui.particle.academy verified
  ```

  A community node's package is still shown beside it
  (`@acme/fancy-flow-salesforce, from ui.particle.academy`). A first-party
  node's `name` is ignored outright rather than trusted to be absent, because
  a registry or mirror can still be serving the old field. A manifest with no
  `name` (optional since `@particle-academy/fancy-flow` 0.70.1) no longer
  prints `undefined`.

  **What to do:** nothing. Run `npx fancy-cli@latest` to get it — 0.8.1 and
  older print `undefined` beside a first-party kind once the registry stops
  serving the invented name. That line is cosmetic; what gets copied is
  unchanged.

## [0.8.1] — 2026-08-09

### Fixed

- **`fancy-cli --version` reported 0.7.0 while 0.8.0 was published.** The version
  was a hand-maintained literal in `src/index.ts`, so `--version` and the help
  header both lied — and a bug report would have carried the wrong version.

  It is now injected from `package.json` at build time, so there is one source of
  truth and nothing left to drift.

  Worth stating plainly: this had drifted **twice** (0.1.0 against a published
  0.1.1, now 0.7.0 against 0.8.0), and a test added after the first drift was
  sitting red and catching this one. A guard nobody acts on is a slower version
  of no guard, so the literal is gone rather than corrected. The test now asserts
  the *mechanism* — no version literal in source, and the build injecting
  `pkg.version` — which cannot be satisfied by editing a number.

### Added

- Six cases to the `satisfiesRange` table, matching `fancy-flow` and
  `fancy-flow-php`. Two pin places where this convention **deliberately differs
  from standard semver**: `1.2.3-beta.1` satisfies `^1.2` here and not under
  npm's `semver`, and `^0.0.1` admits `0.0.2` where standard semver pins it
  exactly. All three implementations were verified to agree on every case,
  including these.

## [0.8.0] — 2026-08-07

### Changed

- **BREAKING — Node 18 is no longer supported.** `engines.node` moves from `>=18` to `>=22`.

  **What you must do:** on Node 22 or newer, nothing. Note npm only *warns* on an `engines` mismatch while **pnpm fails the install**, so this surfaces differently depending on your package manager. Node 18 is end-of-life and 20 is maintenance-only.

### Why

These are the kit 0.5 platform floors, applied across every package at once so a consumer never has to resolve a mix. **No API changed, nothing was removed, nothing was renamed** — only what the package requires.

## [0.7.0] - 2026-07-31

### Fixed

- **Vendored PHP landed where PSR-4 could not autoload it.** `add node` rewrites
  a node's namespace to your project's root — `App\Flow\Nodes\GitPrOpen` — but
  wrote the file to `app/Flow/Nodes/git-pr-open/php/`, kebab-cased and one
  segment too deep. Composer could not find the class, so the node installed
  cleanly, looked correct in the file list, and did not exist at run time.

  **If you vendored a node before this, re-run `add node` with `--overwrite`** —
  or move the directory yourself to the PascalCase name and drop the `php/`
  level. Reported by the Moic Suite integration, who patched it by hand per node.

  The path and the namespace are now derived from the same rule, and a test
  asserts they agree rather than describing that they should.

### Added

- **`add node` prints how to REGISTER the node.** Copying a node is not
  installing it: until the host registers the kind there is no palette entry, and
  a graph naming the kind fails at run time. Nothing said so, and the generic
  "wire the capabilities" line the CLI already printed is the step *after* this
  one. The steps differ per backend, so they print per backend —
  `composer dump-autoload` + `php artisan flow:discover` on PHP, importing the
  runnable kind and calling `registerNodeKind` on TS.

## [0.6.1] - 2026-07-30

### Fixed

- **0.6.0 still printed the un-updated install command in its own output.** The
  0.6.0 sweep matched only strings beginning `npx fancy-cli add`, so the ones the
  CLI prints itself — bare `fancy-cli add …` — were missed. Caught by running the
  published 0.6.0 and reading what it actually said:

  ```
  8 node(s). ✓ = verified. Install with fancy-cli add node <kind>
  ```

  `list nodes`, `diff` and the fancy-dependency vendor route now print
  `npx fancy-cli@latest add …`.

  **Usage lines are deliberately left bare** (`Usage: fancy-cli add <name...>`).
  Those show the command's shape, and an `npx pkg@latest` prefix inside a usage
  string reads as part of the syntax rather than as the way to run it.

- Restored an em-dash in a `nodes.ts` doc comment that had been written out as
  the literal text `2014` (its codepoint). Pre-existing — identical in the prior
  commit — fixed in passing.

## [0.6.0] - 2026-07-30

### Added

- **The CLI now tells you when it is out of date.** `npx` caches by package
  name, so plain `npx fancy-cli …` happily reuses a copy from months ago — and
  every install string the docs, the MCP tools and the plugins published said
  exactly that rather than `npx fancy-cli@latest …`. A developer could sit on a
  months-old CLI indefinitely with nothing to indicate it.

  The check runs **after** the command, only on success, writes one line to
  stderr, times out at 1.5s, and swallows every failure — offline, proxied or
  blocked registries stay silent. `FANCY_CLI_NO_UPDATE_CHECK=1` turns it off.

- **`schemaVersion` is enforced.** It has been on the manifest type since the
  first release and was **never read**. An older CLI meeting a node that uses a
  newer manifest field did not fail — it installed the parts it recognised and
  dropped the rest in silence, surfacing later as "the node is in my palette but
  it doesn't run", with nothing pointing at the cause. A manifest declaring a
  schema above `SUPPORTED_SCHEMA_VERSION` is now a hard error naming the fix.

  **No node is affected today** — all eight published nodes declare
  `schemaVersion: 1`, and a manifest omitting it is treated as v1, so nothing
  that installs now stops installing.

### Fixed

- An undetectable host runtime no longer swallows other problems.
  `checkNodeCompat` returned a fresh array in that branch, discarding anything
  found earlier — so "I can't tell your runtime" would have hidden "this CLI is
  too old to install this node", the more fundamental of the two.

### Changed

- Every published install string now reads `npx fancy-cli@latest add …` — 27
  of them across the CLI, both editor plugins, the showcase docs, the MCP tools
  and the registry sources. **Node *content* never needed a CLI update** (`add
  node` reads the live registry), but CLI *features* always did, and the command
  we told people to run was the one that could silently skip them.

## [0.5.0] — 2026-07-26

### Added

- **`add node` prints the Fancy packages a node needs, and how to get each one.**

  A node is copied into your project, not installed, so nothing resolves its
  imports for it. Until now the first sign that `llm_screen` needed
  fancy-screens was a module-not-found at build time, naming a package you never
  chose.

  ```
  Fancy packages this node uses — not installed for you; pick a route
    needed  fancy-screens — renders the generated schema
        npm      npm install @particle-academy/fancy-screens
        vendor   fancy-cli add fancy-screens
  ```

  Routes are filtered by what the project can actually do: `composer require`
  only appears on a PHP host, while an npm-only package is offered **everywhere**
  — the node's UI comes down whichever backend you pick, because the editor is
  React even in a Laravel app. Vendoring is always offered.

  Reads `fancyDependencies` from the node manifest (fancy-flow 0.33.0+). **No
  version is ever printed**, by contract — a range shown here gets pasted into a
  manifest, and the pin the validator refuses arrives by the back door.

  **Nothing to do.** Nodes without the field print nothing, as before.

## [0.4.0] — 2026-07-26

### Changed

- **BREAKING: `add node` copies a node's SOURCE instead of installing packages.**
  A node is now vendored, exactly like a component: the files land in your
  project where you can read, edit and diff them, rather than in `node_modules`
  and `vendor` as two packages that have to be kept in step.

  ```
  components/fancy/flow-nodes/<node>/ui/…   the React kind — palette + config panel
  components/fancy/flow-nodes/<node>/js/…   the TypeScript executor  (--backend=js)
  app/Flow/Nodes/<node>/php/…               the PHP executor         (--backend=php)
  ```

  Both destinations are configurable in `fancy.json` via `dirs.flowNodes` and
  `dirs.flowNodesPhp`. `--overwrite` replaces files already on disk; without it
  they are reported as skipped, so a re-run never silently discards your edits.

  **What you must DO:** `add node` now needs a `fancy.json` (run
  `npx fancy-cli init`) because it has to know where to write. Nothing else —
  the registry served no nodes before this, so nothing was installed the old
  way. npm installs still happen for a node's own *dependencies*: the libraries
  its source imports, never the node itself.

## [0.3.0] — 2026-07-26

### Added

- **`add node --backend=php|js`**, and detection when you omit it.

  ```bash
  npx fancy-cli add node @particle-academy/ui_effect                 # detected
  npx fancy-cli add node @particle-academy/ui_effect --backend=php   # explicit
  ```

  A `composer.json` means PHP executes here and wins the detection: an Inertia
  app has both manifests, and in that pairing PHP is running the workflow while
  npm is only carrying the editor. `laravel` / `composer` and `node` / `npm` /
  `ts` are accepted spellings, and `none` / `ui-only` take the surface alone —
  for a project that authors graphs but never runs them. A typo is an **error**,
  not a quiet fall back to detection: passing the flag means you did not want
  the guess.

### Fixed

- **A node's UI now arrives whichever backend runs it.** `add node` installed a
  package per runtime the project executes on, treating `ts` and `php` as
  interchangeable. But a node is a UI *and* a backend, and the UI is
  React on every host — a Laravel app still renders the editor in a browser. So
  a PHP project could install a node it was able to execute and unable to see:
  no palette entry, no config panel, and nothing saying why.

  The surface is copied whenever a node publishes one, and the backend choice
  decides only what runs the graph. A node with no backend for your choice is
  still refused (`--force` overrides).

## [0.2.1] — 2026-07-20

### Fixed

- Type errors under `noUncheckedIndexedAccess` in the edit-distance and version
  comparison helpers. 0.2.0 published with a **failing lint job** — the tests,
  the build, and an end-to-end run against a stub registry all passed, because
  `tsup` does not typecheck and only `tsc --noEmit` does. Runtime behaviour was
  correct in 0.2.0; this is types only.

## [0.2.0] — 2026-07-20

### Added

- **Workflow node commands** — `add node`, `list nodes`, `search nodes`.

  A component is vendored as source. A **node** is a kind definition plus an
  executor for *each runtime you execute on*, so it installs as packages, per
  runtime, after a compatibility check.

  ```bash
  npx fancy-cli search nodes "route with an llm"
  npx fancy-cli add node @acme/salesforce_upsert
  ```

  `add node` checks the node against the runtimes **your** project executes on —
  read from `@particle-academy/fancy-flow` in `package.json` and
  `particle-academy/fancy-flow-php` in `composer.json` — and **refuses** a node
  that doesn't implement one, or that needs an engine newer than yours.

  That refusal is the point of the command. Without it the node installs
  cleanly, appears in the palette, and fails at run time, which looks like it
  worked. Requested by the MOIC Suite consumer, who runs the editor in TS and
  executes in PHP and hit exactly this.

  On success it prints what must be wired before the node can run: required
  capabilities, whether it pauses for a human (needs a resume path; can't be
  embedded in an unattended workflow), and whether it's unsafe to replay
  (durable runs retry).

  PHP dependencies are printed for you to run, never executed — a PHP project's
  dependency resolution isn't something a JS CLI should trigger on your behalf.
  They print *before* the npm install so a failing install can't swallow them.

- `search nodes` matches category as well as kind/title/description, because the
  useful query is often a concept rather than a name.

### Fixed

- **`--no-install` now actually disables installing.** Node's `parseArgs` does
  not negate `--no-install` into `install: false` — it records a separate
  `no-install` key and leaves the default `true`. **Every `--no-install` since
  this CLI shipped ran the package manager anyway**, including for
  `add <component>`, which is the opposite of what the flag advertises.

  **What to do:** nothing, unless you were relying on the broken behaviour by
  passing `--no-install` and expecting an install. Found by running the built
  binary rather than by a test, and now pinned by one against the exported
  resolution rather than a copy of it.

- A node's manifest is resolved through the registry index's `url` rather than a
  path built from the kind id. A kind contains a slash (`@acme/route_llm`), so
  building a path meant percent-encoding a path separator, and `%2F` is handled
  inconsistently by static hosts, CDNs, and proxies. Going through the index
  also makes "did you mean" possible — a 404 on a constructed path knows nothing
  about what does exist.

- Unknown node ids suggest near matches by **edit distance**, not substring. The
  dominant reason to land there is a typo, and `route_lm` is not a substring of
  `route_llm` in either direction.

- **`--version` reported the wrong version.** The string is hardcoded in
  `src/index.ts` (deliberately — the bundled binary does no runtime `fs` read of
  `package.json`) and was left at `0.1.0` when 0.1.1 shipped. The comment says
  "kept in sync with package.json by the build"; nothing was enforcing that.

### Notes

`satisfiesRange` here is a third implementation of the same small semver subset
(fancy-flow and fancy-flow-php have the others), so a zero-dependency vendoring
CLI doesn't have to pull in a workflow engine. All three are pinned by an
identical case table in each repo's tests — change one, change all three.

[Unreleased]: https://github.com/Particle-Academy/fancy-ui-cli/compare/v0.2.1...HEAD
[0.2.1]: https://github.com/Particle-Academy/fancy-ui-cli/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/Particle-Academy/fancy-ui-cli/compare/v0.1.1...v0.2.0
