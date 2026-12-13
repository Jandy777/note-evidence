# Maintenance

## Weekly triage
- Check open issues, pull requests, repository security reports and failed CI.
  Move reproducible bugs to a testable scope; ask for synthetic inputs, not notes.
- Reproduce ordinary bugs locally and attach a regression test to each behavior
  fix. Handle security reports privately; use the repository advisory intake.
- Treat contributor-supplied code and links as untrusted. Do not run external
  samples with secrets, proprietary notes or access to connected apps.
- Keep the README, changelog and roadmap aligned with tested behavior. Record
  feedback and measurable independent use as separate signals. npm downloads,
  stars and forks do not identify active users.

## Release checklist
1. Start from a clean Git tree; run `npm test`, `npm run smoke:package` and
   `node scripts/build-demo.mjs` into a new directory.
2. Verify the two local demo quote paths with synthetic notes. If the companion
   changed, run its pinned SDK tests and check dependency lock/advisories.
3. Check GitHub's hosted Linux and Windows jobs before promoting a candidate.
   Confirm the intended tag, exact files in the package and the MIT license.
4. Keep the core package dependency-free. Public GitHub release, Pages update,
   npm publication and any Registry entry have separate release gates.
5. Write what changed, what was tested and known limitations. Verify each
   approved public surface after release and roll back the demo by restoring
   the previous static build if necessary.
