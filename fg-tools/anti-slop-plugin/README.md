# anti-slop plugin (Mugunthan's fg-design marketplace)

This folder is a local Claude Code marketplace holding one plugin, `anti-slop`. See `plugins/anti-slop/README.md` for what it does.

## Install on your Mac (one command)

Put this folder at `~/code/anti-slop-plugin` (unzip `anti-slop-plugin.zip` there), then run:

```
claude plugin marketplace add ~/code/anti-slop-plugin && claude plugin install anti-slop@fg-design
```

Start a new Claude Code session afterwards. Check it with `/plugin` (it should list anti-slop with 3 skills and 1 hook).

The first time you run a screenshot check, Claude will ask before installing Playwright and Chromium into the plugin's data folder (about 150 MB).

## Layout
```
.claude-plugin/marketplace.json     marketplace "fg-design"
plugins/anti-slop/
  .claude-plugin/plugin.json        manifest
  hooks/hooks.json                  UserPromptSubmit -> scripts/suggest.mjs
  scripts/suggest.mjs               the suggestion hook
  scripts/detect-stack.mjs          stack picker (installed first)
  scripts/slop-lint.mjs             static slop lint
  scripts/shot.mjs                  Playwright screenshots + in-page checks
  skills/anti-slop/                 /anti-slop full flow, rules, scorecard, templates
  skills/audit/                     /anti-slop:audit
  skills/design/                    /anti-slop:design
  tests/                            hook and lint tests (node tests/run-hook-tests.mjs)
example/billbuddy/                  before/after sample page, PRODUCT.md, DESIGN.md, lint reports
```

## Tests
```
node plugins/anti-slop/tests/run-hook-tests.mjs   # 24 checks
node plugins/anti-slop/tests/run-lint-test.mjs    # before 30, after 0
claude plugin validate ./plugins/anti-slop
```

It doesn't depend on the reel skill catalog hook, so the two can be merged later.
