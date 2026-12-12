# Anti-slop rules

Shared base for every project. These say what NOT to do. The project's DESIGN.md says what to do.
IDs match the slop lint (`scripts/slop-lint.mjs`). A rule can be broken when PRODUCT.md gives a real reason; write that reason into DESIGN.md.

## Look (S, L, T)

| ID | Tell | Why it reads as AI | Do instead |
|----|------|--------------------|-----------|
| S1 | Purple, violet or indigo gradient (hero, buttons, backgrounds) | It is the default of most generators and templates | Solid surfaces. One accent picked from the brand. Gradients only if the brand owns one |
| S2 | Emoji standing in for icons (🚀 ⚡ ✨ in features, buttons, headings) | Cheap and inconsistent across devices | One icon set at one stroke width and size, or no icon |
| S3 | Glowing shadows, pulsing or bouncing buttons | Decoration pretending to be energy | Flat or one soft shadow level. Motion only to show state change |
| S4 | Gradient text in headings | Same template look, poor contrast | Solid text colour; weight and size for emphasis |
| S5 | Glass blur everywhere | Trend effect that hurts readability | At most one surface, only over real imagery |
| S6 | Hero + 3 identical feature cards + testimonials + CTA | The single most common generated layout | Build sections from the content: one strong feature with proof, a comparison, a step flow, a real screenshot |
| S7 | More than one accent colour family | No hierarchy; everything shouts | One accent; neutrals for the rest; semantic colours only for status |
| S8 | Many raw hex values in components | No system, drift between screens | Tokens in theme/CSS variables; components read tokens |
| S9 | Cards inside cards, borders inside borders | Boxy nesting with no reason | Use spacing and a divider instead of a second box |
| S10 | An icon tile on every heading | Visual noise that adds no meaning | Icons only where they help scanning |
| S11 | Everything centred | Hard to read past two lines | Left-align body text; centre only short headlines when it helps |
| L1 | Bubbly extra-large radius on everything | Default look | One radius value from DESIGN.md |
| L2 | Heavy shadow on every card | Default look, muddy depth | One elevation level, used for things that float |
| T1 | More than two font families, or one default font with no thought | No voice | One or two named families with a type scale |
| T2 | Gray text on coloured backgrounds | Fails contrast, looks washed out | Use a tone of the background or white/black that passes 4.5:1 |

## Copy (C)

| ID | Tell | Do instead |
|----|------|-----------|
| C1 | Stock phrases: revolutionize, seamless, unlock the power, supercharge, game-changer, cutting-edge, next-level, elevate, effortless, world-class | Say what it does, for whom, in plain words. "Send invoices on WhatsApp in 2 taps" |
| C2 | Lorem ipsum, John Doe, Acme, "Your Company" | Real content, or a visible TODO for the user |
| C3 | Made-up numbers ("10,000+ happy customers", "10x faster", "99.9%") | Only numbers the user confirms. Otherwise remove |
| C4 | Generic CTAs repeated ("Get Started", "Learn More") | A label that says the action: "Create your first invoice" |
| C5 | Made-up testimonials with stock avatars | Real quotes with permission, or no testimonial section |
| C6 | Headline that says nothing ("The future of X is here") | Headline states the outcome; subline states how |

## Access (A)

| ID | Rule |
|----|------|
| A1 | Text passes contrast: 4.5:1 normal, 3:1 large (24px+, or 18.66px+ bold) |
| A2 | Every meaningful image has alt text; decorative ones have `alt=""` |
| A3 | Body text at least 16px on mobile; nothing under 12px |
| A4 | Tap targets at least 44×44 px on mobile |
| A5 | No horizontal scroll at 375px |
| A6 | Visible focus states on every interactive element |
| A7 | Colour is never the only signal (add text or an icon) |

## Before you ship (the short list)

- No purple-blue gradient
- No emoji standing in for icons
- Every number is real
- Readable at 375px wide
- Text passes contrast
- One clear next step on the screen
