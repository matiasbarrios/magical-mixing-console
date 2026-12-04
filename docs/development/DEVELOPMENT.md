# Development — first setup and day to day

How to clone the repo, install dependencies and run the app on each platform.

---

## Requirements

- **Node.js 24**
- **git**
- **npm** (comes with Node)

Extra tools depending on what you will work on:

| Target | Tools |
|--------|-------|
| Desktop | tinyjs CLI ([Desktop](#desktop)) |
| iOS | macOS, Xcode 27 or later ([Swift Package Manager](#ios--swift-package-manager)) |
| Android | Android Studio 2026.1.4 or later |

---

## First clone

```bash
git clone https://github.com/matiasbarrios/magical-mixing-console.git
cd magical-mixing-console
npm install
```

`npm install` is enough for desktop. The tinyjs build does not include Capacitor: it loads `src/console/gui/platform/adapter.tinyjs.js`, and the mobile build redirects that import to `adapter.capacitor.js`.

The Capacitor UDP plugin **is not versioned in this repo**. It is only needed for iOS and Android. Clone it and build it, then run `npm install` at the root. In `package.json` it is a `file:plugins/...` dependency. It has to stay in `dependencies`: `cap sync` only looks at that list and `devDependencies`. If it ends up in `optionalDependencies`, the sync removes it from the native project and UDP stops working. If the folder does not exist, `npm install` still finishes.

### capacitor-udp-socket

```bash
git clone https://github.com/matiasbarrios/capacitor-udp-socket.git plugins/capacitor-udp-socket
cd plugins/capacitor-udp-socket
npm install
npm run build
cd ../..
```

If `plugins/capacitor-udp-socket` exists but is broken, delete it and clone it again.

After updating a plugin, run `npm run build` inside its folder again and, if you work on mobile, `npm run cap-dev` or `cap-make` as needed.

`cap sync` rewrites the Capacitor dependency in the plugin's `Package.swift` to point at `node_modules/@capacitor/ios`. In the plugin's repo that line must keep the GitHub URL: do not commit the rewritten version.

---

## Useful npm scripts

From the repo root:

| Command | Use |
|---------|-----|
| `npm run tinyjs-dev` | Desktop app in development mode |
| `npm run cap-dev` | Web bundle + `cap sync` for mobile development |
| `npm run cap-make` | Production bundle + `cap sync` (before a mobile release) |
| `npm run cap-android` | Opens the project in Android Studio |
| `npm run cap-ios` | Opens the project in Xcode |
| `npm run cap-assets` | Regenerates Capacitor icons and splash |
| `npm run lint` | ESLint on `./src` |
| `npm test` | Unit tests (Vitest) — see [TESTING.md](../TESTING.md) |
| `npm run test:integration` | mixers integration against the virtual X18 — see [TESTING.md](../TESTING.md) |

Desktop packaging: `build-linux` and `build-windows` build the installer on that machine (formerly `tinyjs-build`). `build-mac` builds and notarizes both DMGs on the Mac and leaves them in `out/macos-arm64/` and `out/macos-x86_64/`.

---

## Desktop

tinyjs does not cross-compile: each system produces its own build. The project requires CLI 0.71.1 or later (`minTinyjsVersion` in `tinyjs.json`): from there on the runtime ships `UDPSocket({ broadcast: true })`. 0.71.0 has it too, but a Windows build made with that version never opens its window.

| Command | Use |
|---------|-----|
| `npm run tinyjs-dev` | App in development mode (dev server on port 3002, backend logs in the terminal) |
| `npm run tinyjs-build` | Production build in `dist/` |

### Debugging

- **DevTools:** `F12` in the `tinyjs-dev` window (always on in dev).
- **Backend log:** printed in the `tinyjs-dev` terminal (the backend's `console.log`).
- **Page ↔ backend bridge traffic:** `TINYJS_DEBUG=1` traces every message (`NAVQ`, `CALL`, `RET`, `EVAL`…). In PowerShell: `$env:TINYJS_DEBUG='1'; npm run tinyjs-dev`.
- **CDP on Windows:** `$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9222'` before `tinyjs-dev` exposes the WebView2 at `http://127.0.0.1:9222/json`, to inspect it from `edge://inspect` or a script.

### Building on Windows

1. Install Node 24 and git.
2. Install the tinyjs CLI from PowerShell and open a new terminal so it picks up the `PATH`:

   ```powershell
   irm https://tinyjs.app/install.ps1 | iex
   tinyjs update
   tinyjs --version
   ```

3. Clone the repo and run `npm install`. The Capacitor plugins are not needed for this build.
4. Try development mode first, which shows the backend logs (the final `.exe` has no console):

   ```powershell
   npm run tinyjs-dev
   ```

   Searching for desks has to find the mixer. If a send fails, the log says `UDP send error` once and the socket stays on the same local port.

5. Build:

   ```powershell
   npm run tinyjs-build
   .\dist\magical-mixing-console.exe
   ```

   `dist/` is a portable folder: `magical-mixing-console.exe` and `launcher.exe` must stay together. To take it to another PC, zip the whole folder. It needs the WebView2 runtime, which ships with Windows 11.

6. Build the installer. It needs [Inno Setup](https://jrsoftware.org/isinfo.php) 6.3 or later, once per machine:

   ```powershell
   winget install JRSoftware.InnoSetup
   npm run build-windows
   ```

   It produces `dist/magical-mixing-console-<version>-windows-x64-setup.exe`. The script is `installer/windows/magical-mixing-console.iss`. It fails if the versions in `package.json` and `tinyjs.json` differ, or if the build is missing. If Inno Setup is in a non-standard path, set `ISCC` to the path of `ISCC.exe`.

   The installer:
   - Installs per user, without administrator rights, in `%LocalAppData%\Programs\Magical Mixing Console`.
   - Creates the Start menu shortcut (and an optional desktop one), the "Add or remove programs" entry and the uninstaller.
   - If WebView2 is missing, downloads Microsoft's bootstrapper and installs it for the user. If it cannot, it says so and offers to open the download page.
   - If it finds the Electron version (`%LocalAppData%\magical-mixing-console\Update.exe`), uninstalls it with Squirrel before copying the files. Electron's data in `%APPDATA%\Magical Mixing Console` is left alone: the app copies it to its own folder on first launch.
   - On uninstall, removes cache and logs (`%LocalAppData%\com.magicalmixing.console`), but not settings or vaults (`%APPDATA%\com.magicalmixing.console`).
   - Leaves a log in `%TEMP%\Setup Log <date>.txt`.

If Windows asks for network permission for the app, allow it for private networks. If search finds no desks and the logs show no errors, check the firewall.

### Building on Linux

Any Debian or Ubuntu with a desktop works. The build compiles nothing native: it uses tinyjs's prebuilt binaries, which need glibc 2.35 or later (Ubuntu 22.04, Debian 12, Mint 21 and later), whatever distro the build runs on.

1. Install Node 24, git and the WebKitGTK runtime:

   ```bash
   sudo apt install libwebkit2gtk-4.1-0
   ```

2. Install the tinyjs CLI and open a new terminal:

   ```bash
   curl -fsSL https://tinyjs.app/install | sh
   tinyjs update
   tinyjs --version
   ```

3. Clone the repo and run `npm install`. The Capacitor plugins are not needed for this build.
4. Try development mode (`npm run tinyjs-dev`). Desk search uses the same socket as on the Mac.
5. Build the app and the `.deb`:

   ```bash
   npm run tinyjs-build
   ./dist/magical-mixing-console
   npm run build-linux
   sudo apt install ./dist/magical-mixing-console-<version>-linux-amd64.deb
   ```

   `dist/` is a portable folder: `magical-mixing-console`, `launcher` and `icon.png`. The `.deb` is built by `installer/linux/build.js` with `dpkg-deb`:
   - Same package name as the Electron `.deb` (`magical-mixing-console`): installing it replaces that version and removes its files. Electron's data (`~/.config/Magical Mixing Console`) is migrated on first launch.
   - Installs into `/usr/lib/magical-mixing-console/`, with `magical-mixing-console` on the `PATH`, the applications menu entry and the icon.
   - Declares the libraries tinyjs's binaries use (WebKitGTK 4.1, GTK 3, AppIndicator, PipeWire, libXtst, libffi); `apt` installs any that are missing.
   - On first launch the app writes its own `~/.local/share/applications/com.magicalmixing.console.desktop`. It has the same name as the package's, so it shadows it and the app does not show up twice in the menu. Uninstalling with `apt` leaves that file, because it belongs to the user.

---

## Code layers

Do not import the GUI from `mixers`. Folder summary:

| Layer | Path |
|-------|------|
| UI | `src/console/gui/` |
| tinyjs / Capacitor (platform) | `src/console/tinyjs/`, `src/console/capacitor/` |
| React hooks | `src/mixers-react/` |
| OSC drivers | `src/mixers/` |
| Virtual mixers (dev) | `src/virtual-devices/` |

Details: [ARCHITECTURE.md](../reference/ARCHITECTURE.md); domain terms: [GLOSSARY.md](../reference/GLOSSARY.md).

### npm packages (workspaces)

The root declares `"workspaces": ["src/*"]`. These folders **are** the npm packages the app imports:

| Folder | npm name | Role |
|--------|----------|------|
| `src/mixers/` | `@magical-mixing/mixers` | OSC drivers, desk search, protocol |
| `src/mixers-react/` | `@magical-mixing/mixers-react` | React hooks over mixers |
| `src/console/` | `@magical-mixing/console` | App (GUI + tinyjs/capacitor) |
| `src/virtual-devices/` | `@magical-mixing/virtual-devices` | Simulated X18, XR12 and X32 for development |

After `npm install`, `node_modules/@magical-mixing/mixers` is a **symlink** to `src/mixers` (not a copy from the registry). **If you edit `src/mixers/`, the app uses the changes right away**, without `npm update`.

The app imports `@magical-mixing/mixers` / `mixers-react` in code; it does not import `src/mixers/...` paths directly.

The version in `src/mixers/package.json` (`1.0.0` today) is the **npm package's**, separate from the app's version in the root `package.json`.

### Three separate outputs (none updates the others)

| Where | What it is | How it is updated |
|-------|------------|-------------------|
| **This monorepo** | `magical-mixing-console` → folder `src/mixers/` | `git push` of the console repo |
| **Public GitHub** | [matiasbarrios/magical-mixers](https://github.com/matiasbarrios/magical-mixers) | `git push` to **that** repo |
| **npm** | `@magical-mixing/mixers` (scoped, from `src/mixers/package.json`) | `npm publish` in `src/mixers` |

If you edit mixers here and only push the console, **GitHub magical-mixers and npm stay behind**. That is why your latest changes do not show up in [github.com/matiasbarrios/magical-mixers](https://github.com/matiasbarrios/magical-mixers).

The public GitHub repo has **a different history and layout** (code under `src/`, examples with `core/`, package documented as `magical-mixers`). In the monorepo the code lives at the root of `src/mixers/` (`drivers/`, `devices/`, …) and the package is called `@magical-mixing/mixers`. They are the same library evolving, but **they are not linked through git**.

---

## iOS — Swift Package Manager

The iOS project uses Swift Package Manager, not CocoaPods. `cap sync` generates `ios/App/CapApp-SPM/Package.swift` with Capacitor and the plugins. Xcode resolves the packages when it opens the project.

After `npm run cap-dev` or `cap-make`, open Xcode with `npm run cap-ios`. The first build takes longer because it compiles Capacitor from source.

### Distribution fails (Archive → App Store)

If the upload fails in odd ways, try removing a Homebrew `rsync` that shadows Xcode's:

```bash
brew uninstall rsync
```

---

## Android — logs in Android Studio

A useful Logcat filter:

```
package:mine level:info
```

---

## Network debugging (OSC / UDP)

Wireshark filters for the lab and X Air traffic: [DEBUGGING_NETWORK.md](./DEBUGGING_NETWORK.md). Socket architecture: [CONNECTIVITY.md](../reference/CONNECTIVITY.md).

---

## Related docs

| Doc | Content |
|-----|---------|
| [DEBUGGING_NETWORK.md](./DEBUGGING_NETWORK.md) | Wireshark |
| [HOTKEYS.md](./HOTKEYS.md) | Configurable keyboard shortcuts (implementation guide) |
| [LOADING_AND_RESUME.md](./LOADING_AND_RESUME.md) | Coming back from the background without reloading, what clears the screen, why there is no loading toast |
| [ADDING_A_MIXER.md](./ADDING_A_MIXER.md) | Adding support for a new mixer family |
| [GUI.md](../gui/GUI.md) | UI conventions |
| [LAYOUT.md](../gui/LAYOUT.md) | Shells, header trail, entity views (tabs, layout modes) |
| [LIST_PATTERN.md](../gui/LIST_PATTERN.md) | List patterns in the GUI |
