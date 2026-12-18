# EcivreS — Global Porcelain & Ink Design System Audit (Phase 1)

**Branch:** `feat/porcelain-ink-design-system` (branched from `develop` @ `6ad5b332`)  
**Remote:** `origin` (`git@github-personal:Jagadesh-RV/Ecivres.git`)  
**Preserved Untracked:** `backups/`

---

## 1. Repository Styling & Architecture Findings

| App / Package | Styling Stack | Current Theme State | Gaps Found |
| :--- | :--- | :--- | :--- |
| **`apps/web`** | Next.js 16, React 19, Tailwind CSS v4 (`@tailwindcss/postcss`), `@base-ui/react`, `lucide-react`, `next-themes` (installed, unused) | Static warm-light palette (`#F6F3EC`, `#141416`, `#E14D2A`) hardcoded across layouts, headers, sidebars, cards, modals, and 45 pages; dark rails hardcoded in Provider/Admin headers | No active Light/Dark/System switcher, unused `shadcn` `oklch` `.dark` block, hardcoded hex values across ~220 files, role colors mix `rose-600`, `#E14D2A`, and `teal-*` without semantic/role token separation |
| **`apps/mobile`** | Bare React Native `0.87.0`, React 19, React Navigation v7, `zustand` | Static light palette in `apps/mobile/src/theme/colors.ts`; hardcoded header hexes in `CustomerNavigator`, `ProviderNavigator`, `AdminTabNavigator` | No persisted Light/Dark/System preference engine, `App.tsx` only passes `useColorScheme()` to `StatusBar`, no dynamic role palette resolver |
| **`apps/api`** | NestJS 11 (`@nestjs/platform-express`), Prisma ORM 7 (`PostgreSQL 15`) | 123 NestJS module files, 124 Prisma models, RBAC (`Role`, `Permission`, `RolePermission`, `UserRole`) + `OrganizationMember` roles | UI design system must map faithfully to all real roles without altering authorization logic |
| **`packages/*`** | `@ecivres/config`, `api-client`, `sdk-ts`, `types`, `validation`, `eslint-config` | No shared design-token package currently exists | Ideal location (`packages/design-tokens` or `@ecivres/config`) for framework-agnostic Porcelain & Ink tokens shared by Web & Mobile |

---

## 2. Role-to-Application-Surface Inventory

Discovered from `apps/api/prisma/schema.prisma`, `seed.ts`, `seed-staging.ts`, `RolesGuard`, `TenantBoundaryGuard`, `action-catalog.service.ts`, `enterprise-org.service.ts`, `organization.service.ts`, `apps/web/src/app/`, and `apps/mobile/src/navigation/`:

| Actual Backend / Domain Role(s) | Where Defined in Codebase | Application Surfaces | Porcelain & Ink Role Palette |
| :--- | :--- | :--- | :--- |
| **`CUSTOMER`** | `seed.ts`, `@Roles('CUSTOMER')`, `auth:customer` | `/customer/*`, `/login/customer`, `CustomerNavigator`, `CustomerTabNavigator` | **Mineral Teal** (`#527C7A` light / `#8FBAB4` dark) |
| **`PROVIDER`** | `seed.ts`, `@Roles('PROVIDER')`, `auth:provider` | `/provider/*`, `/login/provider`, `ProviderNavigator`, `ProviderTabNavigator` | **Sage & Moss** (`#647D63` light / `#A2BD98` dark) |
| **`ADMIN`**, `PLATFORM_ADMIN` | `seed.ts`, `@Roles('ADMIN')`, `governance-compliance-dtos.ts`, `auth:admin` | `/admin/*` (`users`, `providers`, `categories`, `coupons`, `reviews`, `analytics`, `settings`), `/login/admin`, `AdminTabNavigator` | **Slate Indigo** (`#606B8C` light / `#A4AED2` dark) |
| **`SUPER_ADMIN`** | `TenantBoundaryGuard`, `TenantSanitizationInterceptor`, `governance-compliance.spec.ts` | `SuperAdminDashboardView`, global cross-tenant governance, `/admin/audit`, `/admin/settings` security controls | **Muted Bronze** (`#96764D` light / `#C7A77B` dark) |
| **Operations & Support** (`SUPPORT_LEAD`, `MARKETPLACE_MANAGER`, `DEPARTMENT_MANAGER`, `MODERATOR`) | `action-catalog.service.ts`, `approval-workflow.service.ts`, `governance-compliance.spec.ts`, `incident-governance.service.ts` | `/admin/disputes`, `/admin/dispatch`, `/admin/reviews`, `/customer/support`, `/provider/support`, `OperationsCenterConsole`, `IncidentCommandCenterWidget` | **Dusty Plum** (`#806A7B` light / `#C2A9BB` dark) |
| **Enterprise & Finance** (`OWNER`, `BILLING`, `FINANCE_ADMIN`, `MEMBER`, `MANAGER`, `EMPLOYEE`) | `seed-staging.ts`, `enterprise-org.service.ts`, `organization.service.ts`, `action-catalog.service.ts` | `OrganizationAdminDashboardView`, `CorporateExpenseReportsView`, `/admin/transactions`, `TransactionHistoryTable` | **Porcelain Brass** (`#A1845C` light / `#C7A97E` dark — derived directly from global Antique Brass `#A1845C`) |

---

## 3. Hardcoded Color & Token Consolidation Plan

1. **Centralized Semantic Tokens (`packages/config` / `packages/design-tokens`):**
   Define canonical **Porcelain & Ink** palettes (Brand: Ink `#252B2C`, Antique Brass `#A1845C`, Porcelain `#EAE4D9`, Stone `#777E7B`; Light Canvas `#F8F7F4` / `#FFFFFF` / `#EEECE6`; Dark Canvas `#141819` / `#1C2223` / `#252D2E` / `#F1F0EA`), all semantic statuses (Light + Dark), and all 6 role palettes with strict separation between **role accents** and **semantic booking/health statuses**.
2. **Light / Dark / System Theme Engine:**
   - Pre-hydration zero-flash script + `ThemeProvider` context in Web (`ecivres:appearance` persisted independently of auth state) resolving `data-theme="light" | "dark"` + `.dark` class + `data-role="..."`.
   - Reactive Zustand/AsyncStorage theme store (`useThemeStore` + `Appearance` listener) in Bare React Native `apps/mobile` so settings changes update all screens and navigators immediately.
3. **Web Implementation:**
   Refactor `globals.css` around CSS custom properties (`--bg-canvas`, `--bg-surface`, `--bg-surface-secondary`, `--bg-surface-elevated`, `--text-primary`, `--text-secondary`, `--text-muted`, `--border-default`, `--border-strong`, `--role-accent`, `--role-accent-strong`, `--role-accent-soft`, `--role-accent-surface`, `--role-accent-deep`, `--status-*`), update UI kit primitives (`Button`, `Card`, `Badge`, `Input`, `PageHeader`, `ConfirmModal`), headers/sidebars/theme switchers, settings pages, public landing, auth pages, customer/provider/admin/super-admin/operations portals, and eliminate leftover static light/dark-incompatible hex literals.
4. **Mobile Implementation:**
   Refactor `apps/mobile/src/theme/`, add theme appearance controls in Settings & headers, make all navigators and screens dynamically consume resolved Porcelain & Ink theme + role accent tokens, and validate via TypeScript, production Next.js build, and Jest tests.
