<div align="center">
  <img src="https://magicalmixingconsole.com/icon.png" width="128" alt="Magical Mixing Console icon">
</div>

# Magical Mixing Console

**Free** and **open source** app for **Behringer X Air**, **Midas M Air**, **Behringer X32** and **Midas M32** digital mixers.

**Download** from the [releases](https://github.com/matiasbarrios/magical-mixing-console/releases) page. New in 3.1: fine mode on level sliders and a choice of what Copy to copies, see the [release notes](docs/release-notes/3.1.0.md). X32 and M32 support came in 3.0, see the [X32 and M32 support notes](docs/release-notes/x32.md).

<img src="main.webp" width="390" alt="Main screen">

If looking for a Node.js library for communicating with X Air devices only, check out [magical-mixers](https://github.com/matiasbarrios/magical-mixers).

This software is provided **as-is**, without warranty or support. It communicates with your mixer over the local network; no usage data is collected.

**Trademarks:** Behringer, Midas, X Air, M Air, X32 and M32 are trademarks of their respective owners. This project is not affiliated with or endorsed by Music Tribe or Behringer.

Feel free to fork it, build crazy versions, add support to other brands/models, or whatever. If distributing, use your own name/logo for avoiding clashes.

Built with ❤️ by Matías Barrios in Piriápolis, Uruguay 🇺🇾. Aguante la música ✨

## Quick start

### Install dependencies

```bash
git clone https://github.com/matiasbarrios/magical-mixing-console.git
cd magical-mixing-console
npm install
```

Install the UDP socket Capacitor plugin:

```bash
git clone https://github.com/matiasbarrios/capacitor-udp-socket.git plugins/capacitor-udp-socket
cd plugins/capacitor-udp-socket
npm install
npm run build
cd ../..
```

### Run a virtual device

If you don't have a real one, start a virtual X18 or X32:

```bash
cd src/virtual-devices
npm run x18   # or: npm run x32
cd ../..
```

The connect page can also start one for you: X32 demo and X18 demo show up after a few seconds without finding a desk.

### Desktop version

In dev mode. This needs the [tinyjs](https://tinyjs.app) CLI 0.71.1 or newer:

```bash
npm run tinyjs-dev
```

The app should open showing the following screen:

![Magical Mixing Console start screen](start_screen.png)

### Mobile version

Before building for mobile:

1. Set `appId` and `appName` in [`capacitor.config.json`](../../capacitor.config.json) if you fork and publish your own build (defaults use `com.opensource.magicalmixing.console` / `Open-Sourced Magical Mixing Console` so they do not collide with the commercial app).
2. Run `npm run cap-make`.
3. Add native projects: `npx cap add android` and/or `npx cap add ios`.
4. Configure signing in Android Studio / Xcode for your own store accounts.

In dev mode:

```bash
npm run cap-dev
npm run cap-android
npm run cap-ios
```

## Documentation

Full index: **[docs/README.md](docs/README.md)**

| Document | Purpose |
|----------|---------|
| [docs/development/DEVELOPMENT.md](docs/development/DEVELOPMENT.md) | Clone, plugins, npm scripts, iOS/Android dev notes |
| [docs/development/DEBUGGING_NETWORK.md](docs/development/DEBUGGING_NETWORK.md) | Wireshark filters for OSC/UDP |
| [docs/reference/ARCHITECTURE.md](docs/reference/ARCHITECTURE.md) | Layers and where to change code |
| [docs/reference/GLOSSARY.md](docs/reference/GLOSSARY.md) | Mixer domain model |
| [docs/reference/CONNECTIVITY.md](docs/reference/CONNECTIVITY.md) | Device search, sockets, platform UDP |
| [docs/gui/GUI.md](docs/gui/GUI.md) | GUI conventions |
| [docs/gui/LIST_PATTERN.md](docs/gui/LIST_PATTERN.md) | List UI patterns |
| [docs/TESTING.md](docs/TESTING.md) | Automated tests |
| [docs/development/ADDING_A_MIXER.md](docs/development/ADDING_A_MIXER.md) | Adding a new mixer family |

## Contributing

Questions and architecture help → [Discussions](https://github.com/matiasbarrios/magical-mixing-console/discussions). Bugs and scoped work → [Issues](https://github.com/matiasbarrios/magical-mixing-console/issues/new/choose).

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for setup, layer guide, tests, and PR notes.

## License

Apache License 2.0 — see [LICENSE](LICENSE).
