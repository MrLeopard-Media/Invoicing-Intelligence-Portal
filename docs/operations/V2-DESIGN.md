# Interlink V2 design review

V2 changes how finance teams see and review inter-company invoices. It keeps the existing access model, calculations, routes and database schema. The design follows a light ledger with fine rules, blue ink and aligned currency amounts.

## Review findings

- The old login illustration gave no example of a service or invoice.
- Repeated workspace headings and notices pushed checks down the screen.
- The dark shortcuts panel drew more attention than exceptions.
- Amounts under company names made row comparisons difficult.
- Long tables and controls needed dedicated layouts on small screens.

## Changes

| Pass    | Implementation                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spacing | Use consistent panel padding, compact navigation and a single summary row.                                                                                               |
| Color   | Use light surfaces and Interlink blue for actions and mapped checks. Reserve amber for exceptions and pair every status color with text.                                 |
| Icons   | Keep Lucide line icons, flatten the layered mark and remove decorative metric icons.                                                                                     |
| Copy    | Replace generic sign-in slogans with a specific review task. Keep sample reset and data warnings next to the controls.                                                   |
| Type    | Keep the locally served DM Sans and Manrope families, sentence case labels and tabular amounts.                                                                          |
| Layout  | Share the review desk between the signed-in portal and public sample. Stack company details on phones.                                                                   |
| Details | Connect sellers and buyers, align dates and amounts, and show keyboard focus.                                                                                            |
| Visuals | Draw a pending-check chart from visible records and show a fictional mapped service on sign-in. Both visuals use HTML and SVG. No external image generation is involved. |
| Motion  | Animate the active menu indicator, chart entrance and invoice route. Honor reduced motion.                                                                               |

## Appearance and navigation

Interlink starts with the device’s light or dark preference. The sun and moon controls save an override in this browser and update other open tabs on the same origin. Printed reports use the light palette.

On desktop, collapse the sidebar to make room for wider tables. On phones, the bottom bar switches sections and the magnifying glass opens the quick menu. Press **Command K** on macOS or **Ctrl K** on Windows or Linux. Type to narrow the results, use the arrow keys to select, Enter to navigate and Escape to dismiss. The menu respects the existing administrator and member roles. The sample keeps its actions inside the sample workspace.

## Checking the numbers

The signed-in desk summarizes the latest 25 accessible checks at most. The standalone sample summarizes its in-memory session. Both show the seven most recent rows and link to history. The filters apply to the displayed rows. Pending excludes decisions, and Exceptions shows only flagged pending checks. The summary stays unchanged when filtering. A pending record is flagged if stale, blocked or unmapped. The chart reports counts, so different currencies are never added together.

## Local review

Run `npm run demo` and open [the local sign-in page](http://127.0.0.1:3100/login). Choose **Open sample workspace** to test signed-in screens against temporary local records. The [standalone sample](http://127.0.0.1:3100/demo) resets on refresh.

1. Confirm the three opening checks include two mapped checks and one exception.
2. In the standalone sample, try a mapped pair, enter 1234.57 EUR, select both mapped services and split equally. Expect 617.29 and 617.28.
3. Record a decision. Confirm the fourth check appears in history and the pending count returns to three.
4. In the local signed-in workspace, search for Aster, inspect a company, switch service direction and open the admin panel.
5. At phone width, confirm the directory shows registration, jurisdiction, status and revision without page-level horizontal scrolling.

Design review used [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
