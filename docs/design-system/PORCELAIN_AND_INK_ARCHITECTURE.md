# EcivreS — Porcelain & Ink Design System Reference

**Brand Direction:** Minimal, Calm, Editorial & Architectural (`Porcelain & Ink`)  
**Supported Appearances:** `Light`, `Dark`, `System` (OS-reactive)  
**Shared Token Sources:**
- Canonical Workspace Contract: [`packages/config/src/design-tokens.ts`](../../packages/config/src/design-tokens.ts)
- Web Runtime Tokens & CSS Engine: [`apps/web/src/lib/theme-tokens.ts`](../../apps/web/src/lib/theme-tokens.ts), [`apps/web/src/app/globals.css`](../../apps/web/src/app/globals.css), [`apps/web/src/providers/theme-provider.tsx`](../../apps/web/src/providers/theme-provider.tsx)
- Mobile Runtime Tokens & Hook: [`apps/mobile/src/theme/tokens.ts`](../../apps/mobile/src/theme/tokens.ts), [`apps/mobile/src/stores/themeStore.ts`](../../apps/mobile/src/stores/themeStore.ts)

---

## 1. Brand & Surface Palettes

| Token | Light Mode | Dark Mode | Purpose |
| :--- | :--- | :--- | :--- |
| **Canvas (`background`)** | `#F8F7F4` | `#141819` | Primary page & app background |
| **Surface (`card`)** | `#FFFFFF` | `#1C2223` | Primary elevated cards, sidebars, forms |
| **Secondary Surface (`secondary`)** | `#EEECE6` | `#252D2E` | Well containers, muted sections, inactive pills |
| **Primary Text (`foreground`)** | `#252B2C` | `#F1F0EA` | Headings, body copy, high-contrast labels |
| **Muted Text (`muted-foreground`)** | `#777E7B` | `#949B98` | Subtitles, timestamps, metadata |
| **Brand Ink / Antique Brass / Porcelain / Stone** | `#252B2C` / `#A1845C` / `#EAE4D9` / `#777E7B` | `#F1F0EA` / `#C7A77B` / `#EAE4D9` / `#949B98` | Identity chrome & subtle borders |

---

## 2. Role-Aware Accent Palettes (`[data-role="..."]` / `useAppTheme`)

Resolved Theme = **Selected Appearance (`light` / `dark` / `system`) + Current Role + Shared Design Tokens**:

| Role Key | Matched Backend Roles / Routes | Light Accent / Soft / Deep | Dark Accent |
| :--- | :--- | :--- | :--- |
| `customer` | `CUSTOMER`, `/customer/*`, `/login/customer` | Mineral Teal (`#527C7A` / `#DCEAE7` / `#263D3C`) | `#8FBAB4` |
| `provider` | `PROVIDER`, `/provider/*`, `/login/provider` | Sage & Moss (`#647D63` / `#E0E9DC` / `#354735`) | `#A2BD98` |
| `admin` | `ADMIN`, `PLATFORM_ADMIN`, `/admin/*`, `/login/admin` | Slate Indigo (`#606B8C` / `#E1E5F0` / `#343D58`) | `#A4AED2` |
| `super_admin` | `SUPER_ADMIN`, `/admin/audit`, `/admin/settings` | Muted Bronze (`#96764D` / `#EEE5D7` / `#4B3C2B`) | `#C7A77B` |
| `operations` | `SUPPORT_LEAD`, `MARKETPLACE_MANAGER`, `MODERATOR`, `/admin/disputes`, `/admin/dispatch`, `/admin/reviews` | Dusty Plum (`#806A7B` / `#EAE1E8` / `#493B48`) | `#C2A9BB` |
| `enterprise` | `OWNER`, `BILLING`, `FINANCE_ADMIN`, `MANAGER`, `EMPLOYEE` | Porcelain Brass (`#A1845C` / `#EDE6D8` / `#4E3E29`) | `#C7A97E` |

---

## 3. Invariant Semantic Status Tokens

| Status | Light Mode | Dark Mode | Usage Rule |
| :--- | :--- | :--- | :--- |
| `Success` | `#21845B` | `#65C394` | Completed bookings, payouts, verified checks (never overridden by role accents) |
| `Warning` | `#A96F22` | `#E8B66D` | Pending approvals, retries, SLA notices |
| `Error` | `#C24F4F` | `#EF8585` | Validation errors, failed actions, cancellations |
| `Info` | `#477BA9` | `#83B4DF` | Informational callouts & live notes |
| `Online` / `Offline` | `#26865C` / `#858C8C` | `#65C394` / `#9AA3A2` | Live availability indicators accompanied by explicit text labels |
| `Emergency` | `#A93232` | `#F07878` | SOS / urgent safety escalations |

---

## 4. Theme Persistence & Anti-Flash Guarantees

- **Web (`apps/web`):** Pre-hydration `<script>` inside `<head>` reads `localStorage["ecivres:appearance"]`, detects OS preference via `matchMedia`, infers initial route role, and sets `data-theme`, `data-role`, `color-scheme`, and `.dark` before first paint to eliminate FOUC and hydration mismatches. `ThemeProvider` keeps theme state decoupled from `authStore` and lets users change Light / Dark / System anytime in Headers or Settings.
- **Mobile (`apps/mobile`):** `useThemeStore` persists `'ecivres:appearance'` in `AsyncStorage`, listens to `Appearance.addChangeListener`, and drives `<StatusBar>`, React Navigation headers, UI primitives (`Button`, `Card`, `Badge`, `ScreenContainer`, `TextInput`), and `ThemeModeSelector` reactively without app restart.
