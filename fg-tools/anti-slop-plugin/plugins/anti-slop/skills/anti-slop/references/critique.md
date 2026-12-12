# Critique scorecard

Score each line pass or fail, with one line of evidence (a screenshot observation or a report.json value). Desktop = the widest shot; mobile = 375.

| # | Check | Pass when | Evidence source |
|---|-------|-----------|-----------------|
| 1 | Follows DESIGN.md | Fonts, accent, radius and spacing match the locked tokens | Screenshot + code |
| 2 | One accent | One saturated hue on actions (`accentHueBuckets` has one bucket) | report.json |
| 3 | No purple-blue gradient | `purpleGradients` empty | report.json |
| 4 | No emoji as icons | `emojiIcons` empty | report.json |
| 5 | No generic 3-card grid | `threeCardGrids` is 0, or the 3 items are genuinely parallel and not the template | report.json + screenshot |
| 6 | Real copy | No `slopPhrases`, no placeholders, every number confirmed in PRODUCT.md | report.json + PRODUCT.md |
| 7 | Contrast | `lowContrastCount` 0 at both widths; gradient/image text checked by eye | report.json |
| 8 | Readable at 375 | No `horizontalOverflow`, body text 16px or more, nothing cramped | report.json + 375 screenshot |
| 9 | Tap targets | `tapTargetsSmall` empty at 375 | report.json |
| 10 | One clear next step | One primary CTA above the fold (`ctasAboveFold` has 1, at most 2 if the second is clearly secondary) | report.json + screenshot |
| 11 | Hierarchy | In a 3-second look at the screenshot you can tell what it is, who it is for, and what to do | Screenshot |
| 12 | Fonts | One or two families in `fonts` | report.json |

Report the score as "N/12 pass", then list each fail with its fix.
