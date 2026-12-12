# Stacks and where tokens go

The user picks the stack (run `scripts/detect-stack.mjs` for the ordered list). Record it in DESIGN.md as `stack: <id>`. Then put the tokens where that stack reads them.

| id | Stack | Tokens live in | Components |
|----|-------|----------------|------------|
| shadcn-tailwind | shadcn/ui + Tailwind | CSS variables in `globals.css`/`index.css` (`--primary`, `--background`, `--radius`…) mapped in the Tailwind theme | shadcn components in `components/ui` |
| tailwind | Tailwind only | `theme.extend` in tailwind config (v3) or `@theme` in CSS (v4): colors.accent, fontFamily, borderRadius, spacing | Small local components that use only theme classes |
| mantine | Mantine | `createTheme({ primaryColor, colors, fontFamily, headings, radius, spacing })` | Mantine components |
| chakra | Chakra UI | `createSystem`/`extendTheme` tokens and semantic tokens | Chakra components and recipes |
| mui | MUI | `createTheme({ palette, typography, shape, spacing, components })` | MUI components with theme overrides, not `sx` hex values |
| antd | Ant Design | `ConfigProvider theme={{ token: { colorPrimary, fontFamily, borderRadius } }}` | antd components |
| radix-themes | Radix Themes | `<Theme accentColor grayColor radius scaling>` plus CSS variable overrides | Radix Themes components |
| nuxt-ui | Nuxt UI | `app.config.ts` `ui.colors` and CSS variables | Nuxt UI components |
| vuetify | Vuetify | `createVuetify({ theme: { themes } })` | Vuetify components |
| shadcn-svelte | shadcn-svelte + Tailwind | CSS variables as shadcn | shadcn-svelte components |
| css-vars | Plain CSS / CSS Modules | `:root { --color-accent; --font-body; --space-1… }` in one tokens file | Components use only `var(--…)` |
| nativewind | React Native + NativeWind | `tailwind.config.js` theme | RN primitives with className |
| tamagui | React Native + Tamagui | `createTamagui({ tokens, themes })` | Tamagui components |
| flutter-m3 | Flutter Material 3 | `ThemeData(colorScheme: ColorScheme.fromSeed(...), textTheme)` | Material widgets via Theme.of |

Rules for every stack:
- Components read tokens only. A raw hex value in a component is a lint finding (S8).
- One accent token. Status colours (success, warning, error) are separate semantic tokens and only used for status.
- Fonts load once, in the root layout or app entry.
- For mobile stacks the Check step uses the web build if there is one (Expo web, Flutter web). If not, check from code and say so.
