# Adding a mixer family

How to add support for a new family of digital mixers, written from doing it. The worked
example is the Behringer X32 and Midas M32 family.

This is a guide, not a recipe. The parts that are hard to get right are not the code.

---

## What a driver owes the app

The app never asks a driver what kind of desk it is. It reads one tree of features,
published in [`src/mixers/definition.json`](../../src/mixers/definition.json), and that
tree is the same for every family. Three different things live in it, and conflating them
is the first mistake available:

| | What it is | Who answers |
|---|---|---|
| **Shape** | The branches of the tree. `bus.equalizer.parametric.q` either exists or it does not | Every driver, always |
| **Capability** | Whether this desk has the thing. `has(...) → false` | The driver, per bus |
| **Value** | What it holds right now, or an empty list, or nothing yet | The desk |

The app reaches into features by destructuring. A branch a driver leaves out is not a
missing capability, it is a crash on connect. So **the shape is not optional**: a driver
answers the whole tree even for concepts it has not implemented, with `has: false` where it
has nothing. That is what makes it safe to ship a family one concept at a time.

The other half of the same contract: the GUI has to survive a desk that answers `has:
false`, an empty list, or `undefined`. If the desk does not have it, do not demand it.

---

## The order of work

The question that comes up first is whether to start with the new concepts or with the
changes to existing ones. Neither:

> **Shape changes to shared code go first.
> Value differences travel with the concept they belong to.**

A **shape change** is renaming a bus type, or adding a parameter that every bus of a type
now has. It touches `mixers`, `mixers-react` and the GUI at once, and doing it late means
redoing work. It gets a stage of its own.

A **value difference** is this desk having 32 channels instead of 16, or a different number
of equalizer bands per bus type. That does not get its own stage, because until the concept
works there is nothing to test it against.

Inside a stage the order is always **`mixers` → `mixers-react` → GUI**.

The corollary matters more than the rule: apart from cross-cutting refactors, **everything
needs a desk to run against**. That is why the driver skeleton and the virtual desk come
early rather than last. They are the step that unblocks every other step.

---

## The stages

One stage, one goal, one commit. A stage that produces an unreviewable diff splits.

| | Stage | What it produces |
|---|---|---|
| 0 | Branch and notes | `PLAN`, `DECISIONS`, `CONCEPT_INVENTORY`, `VERIFICATION` |
| 1 | Concept inventory | What the desk presents, mapped to `docs/reference/GLOSSARY.md` |
| 2 | Driver skeleton | `model.js`, `search.js`, `device/`, the stub tree |
| 3 | Virtual desk | Something to run against before hardware exists |
| 4…n | One concept per stage | Buses, inputs, processing, sends, … |
| last | The GUI's type maps | See [The four maps](#the-four-maps) |

Stage 1 is where the expensive decisions get made, and they are all of one kind: **is this
a concept we already have, a value difference, or something genuinely new?** Write each
answer down with its reason. You will revisit them, and the reason is what lets you.

Stage 2 is the one that pays for itself. The stub tree is generated from
`definition.json`, so the driver answers the whole shape from day one and every later stage
is a matter of laying real behaviour over the stub, branch by branch. A concept leaves the
stub when it is implemented, or when the desk turns out not to have it and the driver says
`has: false` on purpose. When the stub comes out empty, delete it and its generator.

---

## Grading what you know

It is easy to write code that *looks* right by copying from a driver for another family.
Keep a verification log, and grade every fact in it:

| Grade | Means |
|---|---|
| **V** | Read from a concrete source. Name the source |
| **D** | Derived from something verified, with a cross-check behind it |
| **A** | **Assumed.** Copied by analogy. Nobody confirmed it |
| **C** | To be confirmed against real hardware |

An **A** is not an error. It is a reasonable bet you have not paid for yet. But each one is
a possible debugging session later, so the length of the **A** list is the number worth
watching.

Record where each fact came from. "A protocol document", "an emulator", "a dump from a real
desk" and "our own driver for a sibling family" are not equally strong, and six months later
nobody remembers which one a line of code rested on.

> **A sibling driver is a source of hypotheses, never a source of facts.** Two families from
> one vendor often share a fader law or an enum order, and that is a good reason to look —
> never a reason to grade it **V**.

---

## The traps

These are the ones that cost real time. They are listed in the order they tend to bite.

### Circular validation

The virtual desk is built from the same understanding as the driver, so the two agree even
when both are wrong. It is useful for development and worthless as proof.

What breaks the circle is a desk somebody else wrote — a manufacturer's emulator, or the
real thing — and a verifier that asks it directly. Open a **raw socket alongside the
driver**, write through the driver, read back on the socket. If the driver has the wrong
address, the driver alone will happily agree with itself; the socket will not.

### Silence proves nothing. A short answer does

An emulator that does not answer an address is telling you *it* does not implement it. That
is not evidence about the desk. The X32 emulator left 216 of 2430 nodes unanswered.

> What the emulator answers **confirms** something exists.
> What it does not answer **confirms nothing**.

The useful inverse, which is how a whole stage got graded **V** without hardware: many
desks answer a query with a *node*, one line holding every value under it. A node that
answers with two values where its neighbour answers with five is not silence — it is the
desk enumerating what it has. That is absence, proved.

### A **D** needs a cross-check that can fail

The solo list on the X32 is one flat numbered sequence across every bus type. Getting the
group order wrong shifts every number after it. The cross-check used was "the groups sum to
80" — which is true for *every* ordering of the same groups. It confirmed nothing and the
order was wrong.

> A cross-check that cannot distinguish the right answer from the wrong one is not a
> cross-check.

### The ids are yours

Desks number things to suit themselves: equalizer bands from one, headamps padded to three
digits, sends numbered by destination. **None of that is the app's problem.** Ids in the
feature tree follow this project's conventions — zero-based, ours — and the driver converts
at the address boundary. Copying the desk's numbering inward leaks it into every screen.

### The four maps

The GUI does not branch on bus type to render parameters: it draws them generically from
`options` and `has()`. It is tempting to conclude that a new bus type costs nothing outside
the driver. It is not true.

Four maps are keyed by type, for **naming and navigation** rather than rendering:

| Where | What it does | If a type is missing |
|---|---|---|
| `busTypeAbbrev` in `pages/bus/view/name` | Short label | Falls back to the first two letters of the type name |
| `BUS_MENU_TYPE_LABELS` in `pages/bus/view/menu` | Section heading | No section, so the buses are unreachable from the menu |
| `BUS_TYPE_ORDER` in `helpers/busTypeOrder` | Sort order **and** chevron navigation | Sorts last, and is dropped from the chevrons entirely |
| `typeReadAs` in `components/language` | Label for an option with no name | Shows the raw type name |

Nothing crashes, which is the good part of the design and the reason this is easy to miss.
It just puts internal names on screen: a new type showed up as **"au 1"** and **"ma 1"**.

**The cost of a new type is the driver plus these four maps.**

### The vocabulary

Words from the desk's manual, or from somebody else's implementation, do not enter the repo
— not even in a comment. The vocabulary is the one in
[`docs/reference/GLOSSARY.md`](../reference/GLOSSARY.md).

Two things make this sharper than it sounds. The borrowed word usually already means
something else here. And where the model has a genus and species, **the genus never
contrasts with a species**: every type is a bus, so "fed by buses and mains" is not loose,
it is malformed. Enumerate the species instead — "fed by secondary buses and mains, never by
channels".

A label the user reads is a separate question from a type name. They do not have to match,
and sometimes should not: two families can spell one concept differently in the model and
still read the same on screen.

---

## Tests that earn their place

Three kinds paid for themselves repeatedly.

**A shape test over every driver**, comparing the published schema against what each driver
answers, in **both directions**. Missing branches are crashes. Extra branches are either a
concept that belongs in the contract or a driver talking to itself — a solo feature the
contract never declared, and that no part of the app had ever asked for, went unnoticed
until the check ran the second way.

**Leaf kinds, not just presence.** The schema says a thing is a list or a function or a
number. Answering a function where the app maps over a list is a crash with a different
stack trace, not a passing test.

**A grid sweep.** Sends are a sparse matrix: most pairs of buses are not a route at all, and
the app walks the whole grid. Every pair has to answer rather than throw.

And the habit that matters more than any of them: **prove a new test can fail**. Break the
thing it guards, watch it go red with a message that names the problem, put it back. A test
nobody has seen fail is a test nobody knows is wired up.

---

## In front of a borrowed desk

You will get one session with real hardware, probably short, probably not at a convenient
time. Prepare it in advance and write the commands down before you go.

1. **Probe first, always.** A handful of addresses that prove you can talk to it at all. If
   this fails you want to know in the first minute, not the last.
2. **Dump everything.** Walk every documented node and save the raw result. This is the
   artifact you will still be using months later; everything else can be derived from it.
3. **Before you leave**, work the list of **C** items from the verification log. They are
   the questions only this desk can answer, and the whole point of being there.
4. **Write down what you could not check.** Next time starts from that list.

For the X32, the read-only capture tool is in
[`src/virtual-devices/x32/capture`](../../src/virtual-devices/x32/capture/index.js).

---

## A checklist

Before calling a family done:

- [ ] Every driver answers the published schema, both directions, and the test proves it
- [ ] The verification log has no **A** left that a dump could have settled
- [ ] The **C** list is written down and reachable from the plan
- [ ] The four type maps know every type the driver declares
- [ ] The GUI survives `has: false`, empty lists and `undefined` on every new concept
- [ ] The virtual desk covers the implemented concepts, with its limits stated in the file
- [ ] No word from the desk's manual, or anyone else's implementation, is in the repo
- [ ] Nothing in `src/` is in a language other than English

---

## Related

- [`src/mixers/README.md`](../../src/mixers/README.md) — the layers and their order
- [`docs/reference/GLOSSARY.md`](../reference/GLOSSARY.md) — the vocabulary and the model
- [`DEBUGGING_NETWORK.md`](DEBUGGING_NETWORK.md) — watching the traffic
