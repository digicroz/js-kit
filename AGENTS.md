# Rules for contributors

These apply to everyone who changes this repo, people and AI agents alike. Many projects depend on this package, so a small mistake here spreads widely.

## Before you say it is done

Run `npm run verify`. It runs everything CI runs: formatting, lint, types, tests with coverage, build and export checks. Report failures as they are; never describe unverified work as verified.

## Never weaken a check to make it pass

Fix the code instead. Do not:

- lower a coverage threshold, or remove or loosen a lint rule or compiler option
- delete, skip or loosen a failing test
- bypass the git hooks with `--no-verify`

If a check is wrong, change it in its own commit and explain why. An `oxlint-disable` comment must name one rule and give a reason: `// oxlint-disable-next-line typescript/no-explicit-any -- reason`.

## Code

- No runtime dependencies. Dev dependencies need a clear reason.
- No `any`, `!` or `@ts-ignore` in `src`. Take `unknown` and check it at runtime.
- Treat every input as untrusted: handle `NaN`, empty values, very long strings and `__proto__` keys.
- Code must run in Node, browsers, workers and React Native. Check that a Node global exists before using it.
- Regexes must run in linear time. Call any function that uses one in `src/verification/regex.test.ts`.

## Tests

- A bug fix starts with a test that fails without the fix.
- New functions need example tests next to the code and, where a general rule exists, a property test in `src/verification`. See `TESTING.md`.
- Types and runtime values must agree. Cover both in `src/verification/types.test.ts`.

## Compatibility

- Removing or renaming an export, narrowing a type, or throwing where the code used to return is a breaking change. Say so in the pull request.
- A new module needs `src/<name>/index.ts`, a line in `src/index.ts`, and entries in `exports` and `typesVersions` in `package.json`.
