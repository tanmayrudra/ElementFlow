# CompoForge — Progress Notes

A running record of what the application can do today, what is in progress, and what is still open. Update this file when a feature lands.

Last updated: after commit `c40a42c` (pushed to `origin/main`).

## Snapshot

| Area | State |
| --- | --- |
| Stack | Next.js 16 (Turbopack), React 19, TypeScript strict, Tailwind 4, Zustand, Zod 4, dnd-kit, Vitest |
| Branch | `main`, in sync with `origin/main` |
| Tests | 43 test files, 469 tests, all passing (last full run) |
| Checks | `pnpm typecheck`, `pnpm lint` clean (last run) |
| Persistence | Editor documents and dashboard data are stored locally (browser storage and `.data/workspace.json`). No server database yet. |
| AI | Anthropic provider when `ANTHROPIC_API_KEY` is set; otherwise an offline demo provider |

## Routes

| Route | Status |
| --- | --- |
| `/` | Landing page |
| `/login`, `/register` | UI only, nothing is sent |
| `/dashboard` | Stat cards, project status breakdown, export targets, quick actions, recent projects and activity (sample data) |
| `/projects`, `/projects/new`, `/projects/[projectId]` | Sample data; the new-project form validates but does not save |
| `/components` | "Create with AI", plus fixture and browser-saved components |
| `/editor/[componentId]` | Visual editor. Edits autosave. |
| `/editor/[componentId]/preview` | Preview of the saved component |
| `/editor/[componentId]/export` | Exports `component.css` and related files |
| `/editor/[componentId]/history` | Version history page for the component |
| `/assets` | Image assets |
| `/plan` | Plan and element access |
| `/profile` | Profile page |
| `/templates`, `/settings` | Empty states |
| `/api/health`, `/api/ai/status`, `/api/ai/generate`, `/api/ai/modify` | Health check, active AI provider, generate and modify (validated patches) |

## Visual editor

### Canvas and structure
- Drag components from the left panel into the design.
- Drop between siblings, or inside a container.
- Move elements with Alt+Arrow keys or by dragging them in the Layers panel.
- Inline text editing directly on the canvas.
- Undo and redo (Ctrl+Z, Ctrl+Y), duplicate (Ctrl+D), delete, Escape.

### Layers panel
- Drag to reorder and drop inside containers.
- Right-click menu on each row (same menu as the canvas).
- Ctrl+C and Ctrl+V copy and paste the selected element.

### Right-click menu (canvas and layers)
- Copy, Paste after, Paste inside.
- Copy style and Paste style.
- Duplicate, Move up, Move down, Delete.

### Inspector: style sections
- **Layout:** display, flex and grid controls, Position section, fluid width option for containers, default 1170px max width for containers, flexible card width, and full-width new flex elements.
- **Typography:** font family presets and a custom font option, font size with − and + steppers, icon-based text alignment, and typography controls.
- **Colours:** background colour, gradient (linear or radial, angle, two colours), text colour, border, outline, accent and caret colours.
- **Background image:** available on sections.
- **Spacing:** margin and padding as one block each, with four side inputs (Top, Right, Bottom, Left). New sections default to 15px.
- **Transform:** numeric controls for Move X/Y/Z, Rotate X/Y/Z, Scale, Scale X/Y, Skew X/Y and Perspective, plus an "Other functions" text box. Available on every element.
- **Effects and motion:** modern effects and animation options on elements other than section, container and flex.
- **Custom CSS:** a per-element field. Declarations are validated, and unsafe values (such as `url(...)`, `expression(...)`, or unbalanced brackets) are refused.
- **Icons:** icon grid picker for icon props, with a "None" option for optional icons. Buttons can show an icon at the start or end.
- Image and divider elements hide typography and text colour fields, since they do not use them.

### Copy and paste style
- Copy style from one element and paste it on another, from the right-click menu.

### Preview and export
- The Preview page shows the saved component.
- Export builds `component.css` from the document. Values with unclosed brackets are skipped, so export does not fail.

## Components

- Sample components include hero section, signup card, accordion, and a 3-column layout option in the demo AI.
- Card is a Pro component (kept as Pro).
- Image assets and plan-based element access have been added (see commit history).

## AI builder

- "Create with AI" on `/components` creates a document from a prompt.
- "Ask AI" in the editor applies validated patches as undoable steps.
- Demo mode produces simple edits offline (for example, N-column rows). Requests it cannot handle show a clear error.
- See [AI_BUILDER.md](./AI_BUILDER.md) for configuration and limits.

## Dashboard

- Project status breakdown, export targets, and quick actions added.
- Sample data only, via `features/projects/services/projects.service.ts`.

## Recent commits (newest first)

| Commit | Summary |
| --- | --- |
| `c40a42c` | Editor style tools: custom CSS, gradients, copy and paste style, margin and padding blocks, image field hiding, layer copy and paste, bracket validation |
| `35835db` | Dashboard widgets: project status, export targets, quick actions |
| `a09ca05` | Icon grid picker and full transform controls |
| `5f4e17b` | Preview page for the saved component |
| `f621a55` | Remove default card styling |
| `2ce5e90` | Transform controls shown for every element |
| `12791e4` | Icon-based alignment and font size steppers |
| `00ee929` | Inline text editing on the canvas |
| `93b541e` | Colour controls for borders, outlines, accents and carets |
| `89a9195` | Font family presets, typography icons and text style controls |
| `95e1206` | Fluid width option for containers |
| `c323ead` | New sections default to 15px margin and padding |
| `4aa51d1` | Position section in the inspector |
| `26b8c97` | Modernised inspector style sections |
| `d13f67c` | Effects and motion styles for elements |
| `aa02f7a` | New flex elements get full width and a minimum height |
| `c5751cd` | Background image option for sections |
| `aa65ee3` | N-column rows in the demo AI, with real edit errors |
| `6216261` | Containers default to 1170px; cards are flexible |
| `14bd30a` | Optional button icon with start or end position |
| `2b54c70` | Drop between siblings instead of only at the end |
| `137f60d` | Right-click menu with copy and paste on the canvas |

## Known limits

- Custom CSS applies at every breakpoint. It does not support hover or focus states.
- On the canvas, inline styles can override a tablet or mobile style for the same property, so the canvas and the export can differ in that case.
- Transform controls were not re-checked in the browser after the full expansion.
- Auth, sign-in, and project creation are placeholders. Nothing is sent to a server.
- Documents are stored only in the browser (and `.data/workspace.json` locally). Server persistence is planned for a later phase.
- shadcn/ui is not used; the `components/ui` primitives are hand-written.

## Known data issue

- One saved paragraph in the local workspace has a box shadow missing its closing bracket (`rgba(0,0,0,0.5`). It is kept as stored, and export skips that value. To fix it, re-enter the value as `0 10px 10px rgba(0,0,0,0.5)`.
- `.data/workspace.json` was repaired once (its `documents` field was converted from an object to an array). A backup is at `.data/workspace.backup-before-repair.json`. Both are local and git-ignored.

## Open items

- **Layer drag enhancements (waiting for a decision):** possible additions are a drag handle, a drop line in the panel, auto-expanding collapsed containers on hover, multi-select, moving across breakpoints, and single-step undo for a drag.
- **Git remote:** GitHub reports the repository has moved to `https://github.com/tanmayrudra/ElementFlow.git`. Pushes still work through the old address, but `origin` should be updated.
- Verify the expanded transform panel in the browser.
- Server-side persistence and real authentication (later phases).

## How to keep this file current

1. When a feature lands, add it under the matching section above.
2. Add the commit to "Recent commits" and drop the oldest entry if the list gets long.
3. Update the "Snapshot" test and check numbers after a full run (`pnpm test`, `pnpm typecheck`, `pnpm lint`).
4. Move finished items out of "Open items" and note any new known limits.
