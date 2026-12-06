# OPS Juniors Activity Game — Console / VR / Wallet Readiness Note

INTERNAL file. Not player-facing. The player-facing rule (Jay, 2026-12-06):
PlayStation / Xbox / VR Headset / Play Together buttons in the game show ONLY
the platform name + "Coming Soon". No explanations, status, or reasons in the
game. When a connection goes live, the "Coming Soon" label simply comes off.
(Build a Message and My Wallet are LIVE — see below — so they carry no label.)

Last updated: 2026-12-06. Build verified the same day:
- checks/run-checks.js — 29/30 (all activities, both age bands, certificate,
  layouts). The one non-pass is a Chrome file:// console notice about the
  web-manifest fetch (CORS on file:// origin "null"); reproduced with a bare
  test page containing only a manifest link — environmental, not an app error,
  and it does not occur when the game is served over HTTP(S).
- checks/run-readiness-checks.js — 53/53 (tiles, banned-language scan, WebXR,
  look-around, gamepad, courses/modules/tests, wallet vault, OP_RETURN,
  Goddess idle seat, feedback, 4 viewports, zero JS page errors).

## What is prepared now

### "Play It On" page (in game)
- Tiles: PlayStation — COMING SOON · Xbox — COMING SOON · VR Headset —
  COMING SOON · Play Together — COMING SOON · Build a Message — LIVE (opens
  the message builder). The Coming Soon state is a single badge element per
  tile; going live = remove the badge (and wire the tile's action).
- Controller status card (works today) and VR device check + look-around
  practice window live on the same page, below the tiles.

### Controller / gamepad (REAL, works today)
- Standard Gamepad API mapping (the mapping Xbox and PlayStation controllers
  present to a browser): D-pad (buttons 12–15) and left stick (axes 0/1) move
  a glowing focus ring through the on-screen buttons; A/Cross (button 0)
  activates; B/Circle (button 1) goes back home. `gamepadconnected` /
  `gamepaddisconnected` events drive an honest status line ("Controller
  connected: <name>" only when one is actually present).
- Controller-playable: ALL 10 activities, both age bands, plus all menus,
  courses, tests, and pages — every interactive element in the game is a real
  button. Two honest exceptions where a controller alone is not enough:
  typing (Token Designer token name, certificate name, enroll name, Goddess
  question box, feedback note, wallet/message fields) needs a keyboard or
  touch keyboard — a controller can focus those fields but not type in them.
- Why this matters for switch-on: when the console versions arrive, the input
  layer is already the consoles' own standard mapping.

### VR (structure ready, honestly labeled)
- WebXR detection: `navigator.xr` + `isSessionSupported('immersive-vr')`,
  exposed as `window.OPS_READINESS` ({gamepadAPI, xrInNavigator,
  xrImmersiveVR, lookAround, lowEndMode, touch}). The VR button labels itself
  from the actual result ("VR: Not Available on This Device" /
  "Enter VR — Coming Soon"). No session is ever requested and no fake VR
  exists: there is no WebXR scene yet.
- Fallback: a drag look-around window (touch/mouse drag; controller D-pad
  pans it while the VR check button is focused) exercises the scene slot the
  WebXR scene will occupy.
- Switch-on work remaining for VR: build the actual WebXR scene (e.g. a
  Three.js valley scene reusing the look-around layout), request the session
  from the VR button on supported headsets, and test on a real headset.

### Courses — modules & tests (LIVE, on-device)
- Structure (EPA/FEMA-style): Enroll (name optional, on-device) → module
  lessons (read, tap "Hand It In") → module test → result recorded.
- Modules, in order:
  1. Tutorial — How to Use This App: 4 lessons (Finding Your Way Around;
     Playing and Submitting Your Work; Checking Your Work; My Wallet and
     Build a Message). Test: 25 questions.
  2. The Chain Course (OPS JUNIORS' BLOCKCHAIN, Parts 1–5 / Movies 1, 3, 4,
     5, 8, 9): 5 lessons. Test: 25 questions.
  3. The Champion Course (OPS JUNIORS' MINDSET, Movies 10–18): 4 lessons.
     Test: 25 questions.
- Tests: multiple choice and true/false ONLY (no essays). 80% passes. The
  result page lists every missed question with the right answer ("check your
  work"), allows retakes, and records best score / pass / attempts.
- Ordering enforced: subject modules stay locked until the Tutorial test is
  passed; a module's test opens only after all its lessons are handed in.
- Progress (enrollment, lessons, test results) persists in localStorage key
  `opsjuniors.courses.v1` on the device only. Stars remain session-only.
- Parent gate note: the game previously had only a "For Parents" information
  page — no gate mechanic. A parent gate (grown-up multiplication check) was
  built for this pass and guards wallet creation, backup words, sending,
  message broadcast, and the Goddess Needs-a-Grown-up list. Course content
  itself is not gated (it is the children's learning material; the family's
  program terms live in the Dominion youth program agreement, per the
  For Parents page).

### My Wallet (LIVE, real)
- Built on the family's FinSwap Wallet code, copied verbatim into the game:
  the FSW crypto core (BIP39 wordlist + checksum, BIP32, BIP44 m/44'/0'/0'/0/0
  legacy, BIP84 m/84'/0'/0'/0/0 segwit, secp256k1 ECDSA with RFC6979,
  legacy + P2WPKH sighash, tx parse/serialize) and the QRGen QR encoder from
  ~/workspace/github-apps/finswap-wallet/index.html.
- Vault: same standard as FinSwap Wallet — the recovery phrase is stored ONLY
  in an AES-GCM vault (PBKDF2-SHA-256, 250,000 iterations, random 16-byte
  salt, fresh 12-byte IV per write, encrypted check token), localStorage key
  `opsjuniors.wallet.v1`. Password and keys live only in memory while
  unlocked; auto-lock after 5 minutes; backup words shown only after Parent
  Gate + password re-entry. Verified: vault record contains no phrase and no
  address in plain text; wrong password cannot unlock.
- Safety structure: wallet creation ONLY through the Parent Gate (the parent
  sets the password). Sending and Build-a-Message broadcast BOTH require the
  Parent Gate + wallet password. The game never transmits the phrase or any
  private key anywhere.
- Network calls the wallet makes (all to public APIs; the phrase/keys are
  never in any request):
  - GET https://mempool.space/api/address/{segwit|legacy} — balance read.
  - GET https://mempool.space/api/address/{address}/utxo — spendable coins.
  - GET https://mempool.space/api/v1/fees/recommended — live fee estimate.
  - POST https://mempool.space/api/tx — broadcast of the signed transaction.
- What a fresh empty wallet can and cannot do: it CAN receive Bitcoin at its
  addresses (segwit + legacy shown, with QR) and can build messages (payload
  + OP_RETURN script preview work with no balance). It CANNOT broadcast a
  send or a message until it holds a small Bitcoin balance, because the
  network fee is paid in Bitcoin — the app says exactly that, inside the
  parent-gated flow, at the moment it matters, and shows the live fee
  estimate before anything is signed.

### Build a Message (LIVE)
- Flow: write message (max 80 bytes, live byte count + OP_RETURN script hex
  preview) → Review → Parent Gate → wallet password → live fee/UTXO check →
  review box (message, fee estimate, balance) → Sign & Put It on the Chain →
  transaction built with a 0-value OP_RETURN output, signed on-device by the
  student's own wallet, broadcast via mempool.space → the REAL transaction ID
  from the network response is shown with a mempool.space link. Any failure
  (no funds, network rejection, offline) is stated plainly; no txid is ever
  fabricated. Verified in checks: OP_RETURN encoding byte-exact
  ("HELLO" → 6a0548454c4c4f) and preview updates live. A real broadcast was
  NOT performed during verification (the test wallet is empty by design).

### Goddess seat (LIVE, on-device)
- A small round floating head, bottom-left, 54px, does not cover game
  content; the back-to-top button stays bottom-right.
- Behavior: quiet by default. After 75 seconds with no input she pops up once
  with "Do you need any help from Goddess?" (speech bubble + gentle pulse),
  once per idle stretch, with a 3-minute cooldown between pop-ups, and she
  dismisses the moment any activity resumes. Tapping the head opens the Ask
  Goddess page at any time.
- She answers only from a built-in bank drawn from the public layer of this
  game and the OPS Juniors books' teachings (activities, courses/tests,
  certificate, stars, wallet public facts, controller help, install help,
  cast, books/movies). PG, age-right tone. Anything else — and anything
  parent/administrator-flavored — is saved on-device as a "Needs a Grown-up"
  item (localStorage `opsjuniors.goddess.v1`), viewable by a grown-up through
  the Parent Gate on her page. She never moves money, never touches the
  wallet, and never sends anything anywhere (there is no network call in her
  code path).

### Beta feedback (LIVE, on-device)
- Footer "Beta Feedback" opens the feedback page: note type (Working great /
  Something's not working / An idea) + text; saved to localStorage
  `opsjuniors.feedback.v1` and listed on the same page for review. Nothing is
  transmitted. The app is functionally complete on-device for beta: all
  activities, courses, wallet, message builder, Goddess seat, and feedback.

## Cross-device compatibility — verified matrix

Runtime feature detection + progressive enhancement throughout: Gamepad API,
WebXR, touch, hardwareConcurrency/deviceMemory/connection.saveData (low-power
devices automatically get the light-effects "litefx" treatment), and
prefers-reduced-motion are all detected, never assumed; every feature
degrades gracefully instead of excluding a device.

| Device class | Viewport tested | Result |
|---|---|---|
| Small phone (Galaxy S9 class) | 360 × 740 | No horizontal overflow; all pages usable (existing suite) |
| Phone (readiness suite) | 360 × 740 | No overflow on home + all new pages |
| Tablet | 768 × 1024 | No overflow |
| Laptop/desktop | 1280 × 800 | No overflow; all images load |
| Large / TV screen | 1920 × 1080 | No overflow; ≥1600px layout widens (max-width 1400, larger cards) |

Not directly testable in this environment: iPhone/Safari (WebKit). The game
uses no WebKit-incompatible features for its core (activities, courses,
tests, feedback all run on standard DOM/localStorage); the wallet's
WebCrypto (PBKDF2/AES-GCM) is supported in Safari 15+; WebXR is absent on iOS
Safari, where detection correctly reports VR unavailable and the look-around
fallback carries the experience — the designed graceful path.

## What each future connection requires (switch-on steps, in order)

Gating items first (Jay's own steps, internal knowledge only):
1. Georgia corporate status corrected — OPS reinstatement and Certificate of
   Existence on file.
2. SAM registration corrected/active for Omni-Present Solutions, Inc.

Then:
3. PlayStation: complete PlayStation Partners enrollment for OPS, sign Sony's
   agreements, build the game package for PlayStation in their toolchain,
   pass Sony certification. In the game: remove the tile's Coming Soon badge
   and point the tile at the live PlayStation build/listing.
4. Xbox: complete ID@Xbox / Microsoft Partner Center enrollment (needs Jay's
   Microsoft account), sign Microsoft's agreements, build with the Xbox
   toolchain (GDK), pass certification. In the game: same badge removal.
5. VR: build the WebXR scene into the existing scene slot, wire the VR
   button to requestSession on supported devices, test on real headsets.
   (No partner agreement gates the web WebXR build itself; store-distributed
   VR versions would follow each store's own program.)
6. Play Together: needs the family's shared backend/accounts layer (does not
   exist yet) plus, per platform, that platform's online-play approval.
   Until then the tile stays name + Coming Soon.

## Files
- index.html — the whole game (activities, courses, wallet, message builder,
  Goddess seat, feedback, readiness layer). Crypto core and QR encoder are
  marked sections copied verbatim from the FinSwap Wallet.
- CONSOLE-VR-READINESS.md — this note (internal).
- checks/run-checks.js — original activity/layout suite.
- checks/run-readiness-checks.js — readiness/courses/wallet/Goddess suite.
- Nothing is published or pushed anywhere by this build; the
  ops-juniors-activity-game GitHub repo does not exist yet (Jay creates it).
