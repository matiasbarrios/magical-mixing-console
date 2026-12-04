# Magical Mixing Console — Glossary

This document describes the mixer domain model as Magical Mixing Console (MMC) understands it. It is meant for product and UI work, especially navigation.

Scope today: Behringer X Air / M Air family and the X32 / M32 family. Concepts are written in English, in camel case with an initial capital: Bus, Input, MuteGroup, PatchInIn.

---

## The big picture

A digital mixer takes Inputs, mixes them through Buses, optionally processes them, routes them to other Buses, and sends the result to Outputs.

---

## Core concepts

### Bus

A Bus is a mix path, the primary working unit in MMC. Almost all mixing happens at the Bus level: level, pan, mute, solo, EQ, gate, compressor, sends, inserts, etc.

Each Bus has a type.

| Type | Role | Mixer |
|------|------|-------|
| `channel` | Input channel, fed by its Source | Both |
| `line` | Line return, fed by its Source | X Air |
| `auxin` | Aux in return, fed by its Source | X32 |
| `effect` | Effect bus, where an Fx returns into the mix | Both |
| `secondary` | Aux / submix Bus | Both |
| `matrix` | Mix of secondary and main Buses, for extra outputs | X32 |
| `main` | Main mix | Both |
| `monitor` | Solo / monitor path | Both |

Not every Bus type supports every feature (gate and automix apply to `channel` Buses only; which Buses a Bus can send to depends on its type).

---

### Input

An Input is where sound really comes from: a connector or a stream that brings audio into the mixer (an XLR socket, a line in, a USB channel, a stage box socket, an expansion card channel).

- An Input reaches a Bus through that Bus's Source, directly on the X Air and through the Patchbay on the X32.

Input types include `preamp`, `aes50`, `card`, `line`, `auxin` and `usb`.

---

### Source

A Source is what feeds a Bus or an Output. It is a relation, not an entity: the Bus or the Output holds it. Among Buses, only those of type `channel`, `line` and `auxin` have one. This section is about the Bus side; the Output side is under Output.

What a Bus can choose depends on the mixer:

| Mixer | Source options |
|-------|----------------|
| X Air | Off, and the Inputs themselves (preamps, USB) |
| X32 | Off, the PatchInOut points (`In 1–32`, `Aux 1–6`, `USB L/R`), the outputs of FX 1–4 (`FX 1L…4R`) and the secondary Buses (`Bus 1–16`) |

---

### Patchbay

The Patchbay connects what enters the mixer and what leaves it to the mixer's internal points. The X32 has one, the X Air does not. Its points are named from the Patchbay's own point of view: what goes in to it and what comes out of it.

It has two sections.

In section — from Inputs to Buses:

| Point | What it is | X32 label |
|-------|------------|-----------|
| PatchInIn | Where an Input enters the Patchbay | Local In, AES50 A/B, Card, Aux In… |
| PatchInOut | What the Patchbay hands to a Bus's Source | `In 1–32`, `Aux 1–8` |

Out section — from Buses to Outputs:

| Point | What it is | X32 label |
|-------|------------|-----------|
| PatchOutIn | Where a signal enters the output section. Each one picks the signal it carries and where it taps it | `Out 1–16`, `P16 1–16`, `Aux 1–6` |
| PatchOutOut | Where an Output leaves the Patchbay | Local Out, AES50 A/B Out, Card Out… |

```
Input ─▶ PatchInIn ══ Patchbay ══ PatchInOut ─▶ Bus
Bus ─▶ PatchOutIn ══ Patchbay ══ PatchOutOut ─▶ Output
```

- The Patchbay is the only thing that decides which Input sits behind a PatchInOut. A Bus's Source never changes when the Patchbay does; the Input it resolves to does.
- On the way out the choice sits at the other end: a PatchOutIn picks a Bus, and the Patchbay decides which Outputs that PatchOutIn reaches. A PatchOutIn takes one signal, and the same Bus can feed several PatchOutIn.
- Each Input enters through exactly one PatchInIn, and each Output leaves through exactly one PatchOutOut.
- The Patchbay can also send an Input straight to an Output, without a Bus in between.

---

### Output

An Output is where audio really leaves the mixer: a connector or a stream.

Each Output has a type.

| Type | Meaning | Mixer |
|------|---------|-------|
| `main` | Main L/R out | X Air |
| `phones` | Headphone out | Both |
| `analog` | Aux outs | Both |
| `xlr` | XLR outs on the mixer's body | X32 |
| `usb` | USB outputs | X Air |
| `ultranet` | Personal monitor outputs | Both |
| `aes50` | Stage box outputs, over AES50 | X32 |
| `card` | Expansion card outputs | X32 |
| `aes` | AES/EBU digital out | X32 |
| `rec` | Two-track recording out | X32 |

- Each Output is fed by one signal, usually a Bus, and its Source says which.
- Without a Patchbay, an Output picks its signal itself. With one, the Patchbay decides what reaches it: a PatchOutIn, or an Input sent straight out. Then the Output's Source is read, not chosen.
- Some Outputs pick their signal themselves even on a mixer with a Patchbay (`aes` and `rec` on the X32).

---

### Card

The Card is the expansion card in the mixer's slot: a USB, Dante, ADAT, MADI or SoundGrid interface. Only the X32 has the slot.

- Its channels are Inputs and Outputs of type `card`. Those lists stay the same whether a card is in the slot or not.
- The Card says which one is in the slot and how many Card Inputs and Card Outputs it carries, counted from the first. A Card in a 16 in / 16 out mode leaves Card 17–32 carrying nothing.
- The mode is named from the computer's side: in "32 in / 8 out", 32 channels go to the computer (Card Outputs) and 8 come back (Card Inputs).

---

### Aes50

The AES50 ports connect the mixer to stage boxes and other mixers over a network cable. Only the X32 has them, A and B.

- Each port carries the channels each way: Inputs and Outputs of type `aes50`. Those lists stay the same whether anything is connected or not.
- Each port says whether anything is connected to it, and the name of every box in its chain.

---

### Fx

An Fx is one of the mixer's internal effect processors. Each Fx has a type (reverb, delay, etc.).

- An Fx returns its signal into Buses of type `effect`, and how many depends on the mixer. On the X Air each Fx returns into exactly one. On the X32, Fx 1–4 are stereo and each returns into two, its left and right halves (`1L` and `1R`); Fx 5–8 can only be inserted and return into none.
- Buses reach an Fx by sending to it, or by having it inserted.

---

### Dca

A Dca is a level group. It moves the level of the Buses assigned to it, without carrying any audio.

- A Bus can belong to several Dcas, and a Dca groups several Buses.

---

### MuteGroup

A MuteGroup mutes and unmutes the Buses assigned to it together. Unlike a Dca, it controls mute, not level.

- A Bus can belong to several MuteGroups, and a MuteGroup groups several Buses.

---

### Automix

An Automix group rides the level of the Buses assigned to it, for open microphones.

- Only Buses of type `channel` can be assigned, and each to one Automix group at most.

---

### Talkback

Talkback lets whoever runs the mixer speak from it to the stage, through a microphone at the desk. Only the X32 has it.

- It has two independent paths, A and B. Each one has its own talk switch, level and To: the Buses it reaches, among the `secondary` and `main` Buses.
- Each path decides whether its talk switch latches or only talks while held, and whether it dims the monitor while it talks, so the microphone does not feed back.
- Both paths share one microphone: the desk's own (`internal`) or one plugged into it (`external`).
- Talkback carries audio but is not a Bus. It does not send to an Fx, and no Bus sends to it.
- Through the Patchbay, talkback can also leave without a Bus: a PatchOutIn can pick it as its signal, or the Patchbay can send it straight to an Output.

---

### Show

A Show is the file the mixer works from: everything prepared for one event. Only the X32 has one, and it holds one Show at a time.

- A Show holds the `device` Scenes, the Snippets and the Cues.
- A Show limits what any of its Scenes may change when recalled.
- A Show knows where the operator stands at the mixer: the Cue, Scene or Snippet its GO fires next. MMC only reads it. It is not the one last loaded, which the mixer does not report.

---

### Scene

A Scene is a snapshot of the mixer's state. Its type says where it is stored:

| Type | Where it lives |
|------|----------------|
| `device` | On the mixer; in the Show, on the X32 |
| `app` | In a Vault, saved by MMC |

- A `device` Scene is saved and loaded by the mixer itself.
- An `app` Scene is captured from the mixer and written back to it by MMC.

---

### Snippet

A Snippet is a partial Scene: it changes only the parts of the mixer it names, and leaves the rest alone. Only the X32 has them.

- A Snippet belongs to the Show.

---

### Cue

A Cue is one step in the running order of a Show. Only the X32 has them.

- A Cue belongs to the Show, and its number puts it in order.
- A Cue points at one Scene, one Snippet, or both, which are recalled when the Cue is fired.

---

### Vault

A Vault is MMC's own storage, not part of the mixer. Its type says what it holds:

| Type | Holds |
|------|-------|
| `scene` | `app` Scenes |
| `preset-compressor` | Compressor presets |
| `preset-gate` | Gate presets |

---

## Send, To and From

A Send is the relation between two Buses: one Bus sends to another. Which Bus types a Bus can send to depends on its own type.

- To: the Sends of a Bus, where it sends.
- From: the inverse, the Buses that send into it. Dcas also appear here, because they control Buses that contribute to it.

---

## The chain

```
Input → PatchInIn → PatchInOut → Source → Bus → Send → Bus → PatchOutIn → PatchOutOut → Output
```

The Patch points only exist where there is a Patchbay; without one, the Source picks the Input directly and the Bus feeds the Output directly.

The Source, the Sends and the Output feed are one chain, reached today from three different screens.

---
