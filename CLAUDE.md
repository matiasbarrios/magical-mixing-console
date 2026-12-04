# Project rules

## Architecture routing

Read `docs/reference/ARCHITECTURE.md` for full detail. Read `docs/reference/GLOSSARY.md` for mixer domain terms.

### Layers (top → bottom)

1. **`src/console/gui/`** — UI only. React, routes, styling, i18n.
2. **`src/console/tinyjs/`**, **`src/console/capacitor/`** — platform: UDP, storage, OS APIs.
3. **`src/mixers-react/`** — React hooks/contexts over the driver API.
4. **`src/mixers/`** — OSC drivers, device search, protocol (no React, no UI).
5. **`src/virtual-devices/`** — simulated X18 for local dev.

Dependencies flow downward only. Do not import GUI from mixers.

### Quick routing

| If the problem is… | Work in… |
|--------------------|----------|
| UI, navigation, layout, copy | `console/gui` |
| Hook missing but driver has the feature | `mixers-react` |
| Wrong/missing OSC or mixer value | `mixers/drivers/xair` |
| UDP, vault, settings on a platform | `tinyjs/` or `capacitor/` |
| Virtual desk dev | `virtual-devices` |
| Build/release | root `package.json`, `vite/`, `installer/` |

New desk parameter: **mixers → mixers-react → gui** (in that order).

When asked to change GUI only, do not touch lower layers unless the feature does not exist there yet.

## Comments

Default to no comment. Add one only when removing it would let someone make a wrong change.

Keep:
- Protocol or hardware facts the code cannot show: bank layouts, wire scales, numbering
  the desk imposes, where the manual and the protocol disagree.
- Traps: why the obvious refactor is wrong (ref instead of state, translate on the way
  out, ids offset per list).

Never write:
- What the name or the next line already says.
- History: what it used to do, a bug that was fixed, a stage of the work.
- Comparisons between mixer models or families.
- The reasoning behind a settled decision. That goes in `docs/development`, not in code.
- Screen design rationale: why a tab, a dialog or a layout is the way it is.

Keep the ones you write short: one or two lines, no prose around the fact.
