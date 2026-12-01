# BLUTASK design system — Phase 02

The shell uses a navy navigation surface, white working surfaces and a light neutral canvas. Emphasis comes from hierarchy, typography, borders and restrained teal accents rather than decorative graphics. Components are JavaScript/JSX and use Tailwind CSS 4 utilities and `@theme` in [`apps/web/src/styles.css`](../apps/web/src/styles.css). No custom font download or styling dependency was added.

## Brand and palette

| Token / purpose | Color |
|---|---|
| `navy`: Deep Navy, sidebar and headings | `#071528` |
| `primary`: Primary Teal, primary controls and links | `#015265` |
| `accent`: Accent Teal, decorative status accent | `#0D9488` |
| `canvas`: App Background | `#F7F9FC` |
| `surface`: Surface | `#FFFFFF` |
| `line` / `line-strong`: Dividers / form edges | `#DCE4ED` / `#8E9EAF` |
| `muted`: Secondary text on light surfaces | `#4A5D72` |
| `sidebar-text` / `sidebar-muted`: Foreground on navy | `#D2DDEA` / `#9EB0C5` |
| `teal-bright` / `teal-soft`: Dark focus indicator / light accent surface | `#58D9CC` / `#E9F6F4` |
| `info` / `info-soft` | `#214F83` / `#EDF5FF` |
| `success` / `success-soft` | `#17614F` / `#E7F7EE` |
| `warning` / `warning-soft` | `#764808` / `#FFF5DC` |
| `danger` / `danger-soft` | `#9B2940` / `#FFF0F2` |

`public/blutask-logo.png` is the supplied 2172×724 opaque logo, unchanged. Use the full lockup on white, including a white plate when displayed on navy. The collapsed sidebar and favicon use a 64×64 crop and resize of the original monogram (`public/blutask-mark.png`), not a new mark or transparent/recolored artwork. Favicon is declared as PNG in `index.html`. Any redesigned, recolored or transparent asset requires explicit approval. Decorative image instances have empty alt text; standalone logo instances have descriptive alt text. Keep the original proportions and do not stretch the lockup.

## Scale and interaction

| Foundation | Rules |
|---|---|
| Typography | System sans. 12px labels/captions, 14px control and secondary text, 16px default body/lead, 18–24px section headings, 28–40px responsive page title. Weights 400, 500, 600, 700. Uppercase section eyebrows use `0.12em` tracking. |
| Spacing | Tailwind base step 4px; shell content side gutters 16px, 28px, and 36px as the viewport grows. Use 16–32px section gaps and reserve larger spacing for layout rather than controls. |
| Shape and shadow | `control` 8px, `panel` 12px, full rounding only for badges/avatar. Panel shadow `0 1px 2px #0715280B`; menus/dialog use `0 14px 32px #07152824`. Borders provide the main surface separation. |
| Layout | Workspace max 86rem, sign-in container max 34rem. Sidebar 16rem expanded and 4.75rem collapsed. Breakpoints `sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem; use `lg` for desktop navigation, `xl` for the horizontal dashboard shortcuts. |
| Focus and disabled | 2px visible outline with 3px offset; Primary Teal on light surfaces, bright teal on navy. Use native `disabled` for unavailable buttons and fields. Disabled/semantic states have text cues; never rely on color alone. |

## Component inventory

| Source | Components and intended behavior |
|---|---|
| `ui/controls.jsx` | **Button** (primary, secondary, quiet, native disabled); **Input**, **Textarea**, **Select** (associated labels, hints and errors); **Badge** (neutral plus four semantic tones); **Avatar** (initials, supplied image or neutral Lucide icon; parent action owns its label). |
| `ui/navigation.jsx` | **Dropdown** (native disclosure, ordinary links/actions, dismiss on Escape or focus leaving); **Dialog** (native modal, labeled title, controlled dismissal); **Tooltip** (pointer/keyboard focus helper for collapsed links; the link retains a separate accessible name); **Tabs** (roving tab stop and arrows/Home/End); **Breadcrumbs** (navigation landmark and current page); **PageHeader** (single page heading, optional eyebrow/description/actions). |
| `ui/feedback.jsx` | **EmptyState** (context and optional action), **LoadingState** (status label with **Skeleton** shapes), **ErrorState** (alert with optional retry). |
| `shell/Brand.jsx` | Full and compact usage on a light surface or a white plate in dark layouts. |

`/about` demonstrates static empty/loading/error examples without fetching. Representative focus, modal and component interactions were tested in Chromium; this is not a full accessibility conformance audit. See the [Phase 02 report](BLUTASK_PHASE_02_REPORT.md) for results and screenshots.
