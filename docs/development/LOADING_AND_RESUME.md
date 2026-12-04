# Loading and resume — decisions

How the app behaves when it comes back from the background, when the desk reappears and while values arrive. The technical detail is in [CONNECTIVITY.md](../reference/CONNECTIVITY.md) and in the [mixers README](../../src/mixers/README.md); this file keeps the why.

---

## Coming back to the app does not reload the screen

**What happened.** At a real show with an X18, every time the phone locked or the app lost focus, the screen faded out and was drawn again on return, and "Loading" showed up. Two causes:

- While the app is paused, whatever the desk sends is ignored, so the last answer kept its time from before the pause. On return, after more than 5 s away, the desk looked down: "Reconnecting…", controls disabled.
- Resume cleared everything on screen to read it again, as if it were the first load.

**What it does now.**

- On resume, the 5 s count from the moment the app comes back. If the desk was already offline before the pause, it stays offline until it answers.
- Resume and reconnect use `cacheRefetch({ keepValues: true })`: what is on screen keeps its value and is read again in full, with retries, without showing a load.
- There is no threshold on the time away: "under 10 minutes, quiet; over, full" was tried, but on screen both looked the same.
- Discarded: checking that the desk answering is the same one. With the full read, even another desk on the same IP corrects itself as it answers; the check would only decide whether to show the load, and it needed changes to how both drivers read `/status` and `/xinfo`.

## What clears the screen and what does not

| Action | Screen |
|--------|--------|
| Loading a Scene, or a cue that fires one | Cleared and read from scratch |
| Loading a Snippet, or a cue without a Scene | Keeps what is there and reads quietly |
| Resume, reconnect | Keeps what is there and reads quietly |
| Bulk changes from the app (rename, color, reset) | Cleared and read again (not reviewed yet: the app has just written those values, they could be read quietly) |

A Scene is an invasive change; a Snippet is not.

## No loading toast

**What there was.** A draggable "Loading" toast in the middle of the screen, with a progress ring.

**Why it went.** On the first connection to an X32 every new screen is a load, so the toast showed up all the time. Someone new to the app may think it will always be like that, and a sign in the middle reads as "wait, what you see is incomplete". The app is in fact already usable.

**What stayed.** The logo animation plus a small progress ring at the bottom right corner of the logo, for every load.

**Steps in between.** First the toast was kept only for full loads (the first load on connect, a Scene) and the logo ring for the rest. After trying it that way, it was removed altogether.

**If it ever comes back.** mixers still tells a full load from a partial one: `loadingFull` / `isLoadingFull`, armed by `loadingFullArm()` on connect and after a `cacheRefetch()` that clears. The toast showed with `isLoading && isLoadingFull` and the logo ring with `isLoading && !isLoadingFull`. The ring is in `console/gui/components/layout/header/loadingRing.jsx`, ready to reuse.

**Pending.** Making the controls read only while loading: interesting, but a huge change and, without the toast, no longer urgent.

## The ring reaches 100 % too early

That is expected. The percentage is "of what I saw waiting, how much arrived", not "how much of the screen is left":

- Parts of the screen only appear once another value arrives (an FX's parameters depend on its type), so one batch can reach 100 % before the next one is asked for.
- It is computed from the cache, not from what React has already drawn.
- An address that runs out of retries stops counting.
