# DESIGN.md

stack: tailwind
locked: 2026-12-12

## Feel
Calm, quick, trustworthy: light surfaces, one deep green accent, plain type, no effects.

## Type
- Display and text: IBM Plex Sans (600 for headings, 400/500 for text), system-ui fallback
- Scale (px): 14 / 16 / 20 / 28 / 40
- Line height: body 1.5, headings 1.15

## Colour
- Accent: #0B6E4F (brand-600) — only for: primary action, focus ring, key figures
- Accent text on accent: #FFFFFF (contrast 6.3:1)
- Neutrals: Tailwind stone 50–900
- Background #FAFAF9 / surface #FFFFFF / border stone-200
- Success / warning / error: green-700 / amber-700 / red-700 — status only

## Space and layout
- Base unit 4px; scale 4, 8, 12, 16, 24, 32, 48, 64
- Page max width 1120px; section spacing 64px desktop, 48px mobile
- Mobile first at 375; two columns from md

## Shape and depth
- Radius: 8px (rounded-lg) everywhere
- Shadow: none; surfaces separated by 1px stone-200 borders
- Borders: 1px stone-200

## Motion
- 150ms ease-out, hover and focus only

## Components (this project)
| Need | Component | Notes |
|------|-----------|-------|
| Primary button | `Button variant="primary"` | brand-600 fill, one per screen |
| Secondary button | `Button variant="secondary"` | stone border, text stone-800 |
| Feature row | `Feature` | icon + title + one line, list not cards |
| Bill preview | `BillPreview` | real-looking bill, stands in for a screenshot until TODO is filled |

## Icons and imagery
- Icon set: lucide-react, stroke 1.75, size 20, colour stone-700
- No emoji as icons
- Photos: real phone screenshot of a bill (TODO)

## Voice
- Short, plain, shop-counter words. Hindi-English mix is fine where the customer uses it.
- Example: "Make a GST bill in 30 seconds. Send it on WhatsApp."

## Exceptions to the slop rules
none
