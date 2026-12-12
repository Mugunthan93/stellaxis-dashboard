# DESIGN.md

<!-- The locked design system for this project, written by the anti-slop plugin.
     Claude reads this before any UI work here. Change it on purpose, not by drift. -->

stack: <stack id from stacks.md>
locked: <YYYY-MM-DD>

## Feel
<three words from PRODUCT.md and what they mean visually>

## Type
- Display: <family, weights>
- Text: <family, weights>
- Scale (px): <e.g. 14 / 16 / 20 / 28 / 40>
- Line height: <body 1.5, headings 1.15>

## Colour
- Accent: <hex> — only for: primary action, focus ring, key data
- Accent text on accent: <hex> (contrast <ratio>)
- Neutrals: <50…900 hexes or token names>
- Background / surface / border: <hexes>
- Success / warning / error: <hexes> — status only

## Space and layout
- Base unit: <4 or 8 px>; scale: <4, 8, 12, 16, 24, 32, 48, 64>
- Page max width: <px>; section spacing: <px>
- Grid: <columns, gutters>; mobile first at 375

## Shape and depth
- Radius: <one value>
- Shadow: <none | one level: value>
- Borders: <1px neutral-200 etc.>

## Motion
- Durations: <120–200ms>; easing: <ease-out>
- Allowed for: state changes, reveal of new content. Not for decoration.

## Components (this project)
| Need | Component (stack) | Notes |
|------|-------------------|-------|
| Primary button | <…> | accent fill, one per screen |
| Secondary button | <…> | outline or ghost |

## Icons and imagery
- Icon set: <lucide | heroicons | phosphor>, stroke <1.5>, size <20>
- No emoji as icons
- Photos: <real product shots / none>

## Voice
- <how copy sounds>
- Example: "<line in this voice>"

## Exceptions to the slop rules
<rule id — reason from PRODUCT.md, or "none">
