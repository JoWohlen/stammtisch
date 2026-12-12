# Stammtisch-Tracker

## Changelog

Update `app/lib/changelog.ts` in the same step as any change that users of the app can notice (new feature, changed behaviour or look, bug fix).

- **Version not committed yet** (the top entry isn't in `git show HEAD:app/lib/changelog.ts`): add the change to that entry. Raise its number if the change needs a bigger step than planned.
- **Top version already committed:** add a new entry above it. New features raise the middle number (1.7.0 → 1.8.0), pure fixes and small tweaks the last one (1.7.0 → 1.7.1).
- Write short German lines from the user's point of view, one per change, without technical terms. If a change replaces or removes something from the same uncommitted version, edit that line instead of adding one.
- Never give away easter eggs.
- No entry for refactoring, tooling, docs or new Stammtisch data.
