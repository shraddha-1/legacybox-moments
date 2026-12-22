# Legacybox moments

A small React app for a Product Designer work sample. Legacybox's AI watches each digitized family tape and suggests **moments** (highlights). This app is about how a family meets those suggestions, trusts them the right amount, and fixes them when they are wrong.

The deliverable is one component, [`<SuggestionCard />`](src/components/SuggestionCard.tsx), plus a small demo around it. The person it is designed for is Maureen, 78, on an iPad in landscape (iPad Pro 11", 1194×834). It is also checked at 834×1194 and on a phone (393×852).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest + Testing Library + vitest-axe
npm run lint
npm run build
```

Pages:

| Route | What |
| --- | --- |
| `/` | Library: the 12 tapes as photo tiles with length and one status line each. A tape where the family turned suggestions off also shows a **Search for moments** button on its own tile |
| `/tape/:id` | Player, title, year line, summary (only if allowed) and the moments list. Choose a moment to open it in the player (Keep / Edit / Hide). Try tapes 1, 2, 4 and 5 |
| `/family` | Who can watch |
| `/states` | **Start here.** All five card states side by side, live, each with its own sandbox |

Tapes to look at: **1** mixed confidence plus a year from the label · **2** nothing confident ("We weren't sure…") · **4** AI still working · **5** nothing found.

### Device preview (review tool, not product)

Bottom-right, labelled "Preview": iPad landscape, iPad portrait, iPhone, Full width. The app runs in an `<iframe>` at the real device size, scaled with `transform: scale()` to fit your window inside a plain rounded device outline (no fake browser bar), so its responsive layout reacts exactly as on the device. The choice lives in the URL (`?device=ipad-landscape|ipad-portrait|iphone|full`), so you can send a link. The default is iPad landscape on windows wider than 1300px, otherwise full width. On a real touch device with a small screen the switcher is not shown at all. Inside the iframe (`?frame=1`) it is hidden so it never nests. Switching device reloads the page; your changes are kept in `localStorage`.

## Publish on GitHub Pages

A workflow ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) lints, tests, builds and deploys on every push to `main`. One-time setup: in the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**. The site is then at `https://<user>.github.io/<repo>/`.

How it works on a project subpath: the workflow sets `BASE_PATH=/<repo>/`, which Vite uses as `base` (the router, photos and logo follow `import.meta.env.BASE_URL`). Pages has no server routing, so the build also emits a `404.html` that redirects a deep link such as `/tape/1` to the app and `index.html` restores the path. To preview a Pages build locally: `BASE_PATH=/legacybox-moments/ npm run build`.

## The five states

| State | Shows | Actions |
| --- | --- | --- |
| `suggested` | thumbnail with length, title, time in tape, ✦ **Suggested** | Keep, Edit, Hide |
| `lowConfidence` | same, but ✦ **Maybe** | Keep, Edit, Hide |
| `confirmed` | person icon + **Kept by Kate** (no sparkle: it is now the family's, not the AI's) | Edit, Hide |
| `changed` | the new title, person icon + **Edited by Kate** | Edit, Hide, Undo edit |
| `hidden` | one quiet row: **Hidden: Opening presents** | Show again |

The card has three layouts (`variant`): `row` (all actions, used on `/states`), `compact` (a list item with only Hide; its title opens the moment) and `detail` (the moment open in the player: big title and Keep / Edit / Hide). The state is a prop; the card never guesses. Family choices always win over the AI: hidden > edited > kept > the AI's own level (see [`useMoments.ts`](src/state/useMoments.ts)). The original video, and the original suggestion, are never changed: edits are a layer on top, which is why "Undo edit" can bring the original back.

**Rename tape**: the family can rename a tape inline (Enter saves, Escape cancels, an empty name shows a written error). The new name is a layer on top, like moment edits: the original label is shown underneath ("Tape label: XMAS 94") and never changes, the year is still read from it, and the AI never names tapes. A toast offers Undo.

Other behaviour: Edit is an inline form in the card (not a modal) with Name, start and end, validated for "end after start" and "inside the tape". Hide and Edit show a toast with Undo for about 6 seconds. Words are plain and warm; no "AI detected" and no percentages are ever shown.

## What the AI is allowed to show

All in [`src/lib/thresholds.ts`](src/lib/thresholds.ts), with the reasoning in comments. The principle: **being wrong about a memory is worse than saying nothing.**

| Confidence | Moment shows as |
| --- | --- |
| ≥ 0.85 | ✦ Suggested |
| 0.70 – 0.84 | ✦ Maybe |
| < 0.70 | not shown at all |

- **Summary**: only at ≥ 0.85.
- **Year**: a year in the tape label wins ("XMAS 94" → "1994, from your tape label"). Otherwise an exact year at ≥ 0.85, "Around 2003" at ≥ 0.70, nothing below. "MOM & DAD 25TH" is *not* read as a year: "25TH" is an anniversary, not a date.
- **Moments exist but none pass 0.70**: "We weren't sure what's on this tape, so we didn't suggest anything." with **Describe it** and **Add a moment**. (A tape with no moments at all says "We didn't find anything to suggest", and a tape still being processed says "We're still looking".)
- The loader ([`src/data/library.ts`](src/data/library.ts)) strips the `really` field (the reviewers' answer key) before anything else sees the data. It is never read or displayed.

## Accessibility

What is built in, and how it was checked.

**Built in**
- Every state has a word *and* an icon. Colour never carries meaning alone. Accent teal is used only for ✦, "Maybe" and links.
- Contrast (computed, WCAG): ink on page 17.5:1, muted text on page 6.8:1 (on soft grey 6.2:1), accent on page 7.2:1, white on ink 18.2:1. Player and thumbnail overlays use a dark scrim, and badges have their own dark background.
- Touch: every button and link target is at least 44×44px. Body text is 16px or more; card titles are 18px.
- Keyboard: everything is reachable with Tab in reading order; Enter and Space activate. Focus ring is 2px ink with an offset (white on dark surfaces). Focus never falls to `<body>`: after **Hide** it moves to **Show again**, after **Show again** back to **Hide**, after **Keep** to **Edit**, after **Save/Cancel** to **Edit**, after **Undo** in the toast back to the card's button. Escape cancels the edit form.
- Screen reader: each card is an `<article aria-labelledby>` its title. AI items have visually hidden "Suggested:" or "Possibly:" before the title. Buttons are named for the moment ("Hide Opening presents") while the visible text stays "Hide". One shared polite live region ([`useAnnouncer`](src/hooks/useAnnouncer.tsx)) says things like "Opening presents hidden. Undo available." Form errors are written in text and linked with `aria-describedby`; focus goes to the first problem.
- The toast never takes focus. It is last in tab order so Undo is reachable by keyboard, and its timer pauses while it is hovered or focused.
- Reduced motion: state changes use a ≤160ms fade only under `motion-safe:`. With `prefers-reduced-motion: reduce` they are instant.

**Checks done**
- Automated: `npm test` runs vitest-axe on all five states (no violations), plus tests for each state's wording, Hide → Show again focus order, keyboard-only Tab/Space, toast Undo focus, inline-edit validation, the threshold edges (0.69, 0.70, 0.84, 0.85) and label-year parsing. jsdom can't compute colour contrast, so that axe rule is off in tests and contrast is checked from the numbers above.
- Keyboard walkthrough in a real Chrome (driven over the DevTools protocol): Tab to "Hide Opening presents" → Enter → focus lands on "Show again" → Enter → focus is back on "Hide".
- **Still to do by a human**: a VoiceOver pass on a real iPad (Safari), and a reduced-motion pass (macOS: System Settings → Accessibility → Display → Reduce motion). I have not run these, so this README doesn't claim them. Suggested script: rotor to Articles; check each card is announced as "Suggested: <title>"; Hide a moment and confirm "…hidden. Undo available." is spoken without focus jumping; trigger an edit error and confirm the message is read when the field is focused.

## Notes on choices

- **Hidden moments leave the list** and are counted as "1 hidden · Show", as in the mockup. "Show" brings them back as the card's `hidden` row with **Show again**. Because the card itself is gone after Hide, focus moves to "Show" (or, in the player, to the next moment); after the toast's Undo it returns to the restored moment's Hide button. Inside the card on `/states`, focus goes straight to "Show again".
- **Family page** is a short list of who can watch (names and relationship only). "Card states" is a quiet link at the bottom of the sidebar, for reviewers.
- Thumbnails and the player are placeholders: one consistent set of muted nature photos from Lorem Picsum (credits in `public/placeholders/CREDITS.md`) and a fake clock. Each tape and moment keeps its own picture; there is no footage.
- The mockups' `reference/legacybox-prototype.html` was not in the repo (the folder was empty), so the look is matched from the screenshots and the colour tokens in the brief.
- Icons are inlined Material Symbols Rounded paths. `auto_awesome` and `smartphone` are missing from the installed `@material-symbols/svg-400`, so those two use the Material Icons paths. In that set `tablet` is already landscape, so the landscape button is not rotated.
- Tailwind v4 (`@tailwindcss/vite`); layout switches by viewport width (sidebar ≥768px, side-by-side player and moments ≥1024px, full-width stacked buttons below 640px) and by container width inside the card.

## What I'd do next

- Run the VoiceOver and reduced-motion passes above, and watch Maureen (or someone like her) try Hide, Undo and Edit.
- Replace placeholders with real footage; make moments playable from their thumbnails, and seek the player when a moment is chosen.
- Let "Keep" be undone, and show who did what when several family members edit (today it is always the person who ordered the tapes).
- Decide with the team what "Make private" means across the family, and add the Family page.
- Learn from hides: a moment many people hide is a signal for the model, and "Stop suggesting highlights" is a signal for the product.
- Persist to a server instead of `localStorage`, and sync across devices.
