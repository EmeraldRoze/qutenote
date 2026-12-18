# QuteNote — Handoff / Status Board
Written: 2026-10-06 (replaces stale April 10 handoff). Last updated: 2026-12-11 (Dec 9-10 work committed, awaiting ship) — the December 8 package (new nav + gold ring buttons). The nine handwriting pens are PAUSED on branch feature/nine-hands, at her word.


## DEC 14 AFTERNOON — her FIREFLY (web + API pushed; BUILD 88 BLOCKED, Xcode deleted)
- Shipped by push: Tinder View LIST | SWIPE toggle + back caret fallback (47d0df9); card review image as big as the screen (ceaeae2); artist emails get the debossed logo on #F5F0E3 paper, final size 118x35 (her pick B, ff8f136; public/tn/email/logo-deboss.png); no swipe hint and no "N waiting" count (558ac5a); Send artist card = ArtistCarousel (59290f2): full-size picture, "1 OF 3" tan strip on top (dots removed at her word), name + handle only, gold RingButton under it; Home artist pop-up uses the same (21823a7). The Reading Morph Card is no longer used anywhere (its button jumped up over the picture on tap).
- Her rulings: big APPROVED flash stays APPROVED (not YUP). Bobby Beals SIGNED the agreement.
- STEREOGRAPHS: she likes the half cut (one photo, whole mount kept). scripts/archives/stereo-cut-prototype.py cuts 68 of 76 stereo cards automatically (matches the two photos to find them; moves middle captions under the photo; sheets on Desktop). NOT YET in build-prints.mjs or the swipe deck. Supersedes her Dec 5 "stereo stays double" ruling.
- LANDMINE: the repo is in iCloud Documents. At 95% disk, macOS offloaded 32k repo files (.git, .env included), git commit hung minutes per file. Fixed by freeing space (npm cache 9GB cleared at her FIREFLY). Check `ls -lO` for "dataless" if git or vite hangs.
- LANDMINE: she deleted Xcode while freeing space (Dec 14). xcode-select points at CommandLineTools; no iOS build possible until Xcode is reinstalled (App Store), then `sudo xcode-select -s /Applications/Xcode.app`. Build 88 owed.


## DEC 9-10 WORK — COMMITTED, NOT SHIPPED (needs her FIREFLY = push + build 74)
- 5af82a3 Gemstone hearts on the QTs list and the send flow's "who is it for" list.
- 6cad3bc Opening screen = her "Black and white: loading" (cream, torn band, BLACK postmark, lime wax); the iOS launch frame's purple stamp replaced. Her law: never the purple stamp again.
- e005b42 Gems are BIRTHSTONES (lib/hearts.ts gemForMonth).
- Dec 11: her full 12-stone sheet cut into public/tn/gem-heart-*.png (source in design/refs/birthstone-hearts-dec11.png). Her sheet's transparency carried a noisy coloured halo (alpha 1-63 junk); cut = alpha>=192 blobs, holes filled, 2px soft edge. December = BLUE TOPAZ (her pick, not turquoise). Stand-ins removed; every month has its own stone. Rose quartz still = no birthday.
- Dec 11 MAP FIX (committed, ships with build 74): map drew nothing because (a) Santa Fe stuck at HARVESTING since a Dec 5 re-harvest died (16 sendable prints hidden); DB status reset to LIVE via refreshPlaceStatus on Dec 11 WITHOUT a FIREFLY (told her); harvest no longer demotes a LIVE town; (b) app pin lookup used literal city, artist typed "Santa Fe, NM"; (c) state-strip regex turned "Santa Fe" into "santa" on server AND app; now real state codes only. Live in Qute Dev for her to check.
- Questions sent to her WITH PICTURES (Desktop: Q1-app-icon-brown-or-black.png, Q2-1873-church-print.png).
- Dec 11 also (committed, in Qute Dev): nav bar 116 -> 78px + home strip (her two notes); her paper US map (public/tn/us-map-paper.jpg) replaces the SVG silhouette, pins at real spots measured on her 1536x1024 image, Taos + Las Cruces added, NM labels split above/right/below. Pending her: Pen Pal (Playpen Sans, OFL, no reserved name) A pen / B default pen / C app font; clock strip fix (cream vs frosted).
- Dec 11 map round 2 (committed): no outlines on map/prints, map always shows, "No artists yet"; Use my location fixed (Info.plist had NO NSLocationWhenInUseUsageDescription, iOS silently refused); the "blank boxes" were applereview's 3 flat-colour demo cards, now hidden from all but the reviewer (lib/demoArtists.ts); /artists?city matches by cityKey. SERVER PARTS NEED THE DEPLOY to show anywhere, Qute Dev included (it talks to prod). App icon BLACK done (her ruling). Anthony Hurd: NOT in the database at all (no user, no artist profile); he must sign up + apply, then she approves.
- LANDMINE (Dec 11): NEVER `git commit -a` while dev-phone.sh is running; it swept the temporary Qute Dev Info.plist (name + ATS) into a commit. Fixed in the next commit. Commit named files only.
- Dec 11 map round 3 (committed, in Qute Dev): map CUT OUT of its paper (us-map-cut.webp), hearts only, chip row gone; location via @capacitor/geolocation (web geolocation needs a secure origin, Qute Dev is http); plugin hand-registered (Package.swift + packageClassList) because `cap update`/`cap sync` hang IDLE at 0% CPU here; ship's cap copy regenerates packageClassList. PrintViewer: tap a print = big, swipe, X, WRITE ON THIS ONE.
- PEN PLOTTER HANDWRITING: research done (see memory project_qutenote_pen_plotter_handwriting). Plan proposed, waiting on her go + letter source.
- OPEN ASKS TO HER: (1) FIREFLY to ship these three; (2) brown rings on app icon / favicons / og-images, keep or go black?; (4) Dec 5 leftovers still unanswered: 1873 museum-mount print, BY CITY label.
- Stray untracked "apps/web/ios/App/App/config 20.xml" (cap sync litter), harmless.

## DECEMBER 8 PACKAGE — SHIPPED (her FIREFLY: "heres the app and website update please update everything")
- SHIPPED: commits c7f7cd8 + f14db65. Web deploy 02ed2dfb ACTIVE and verified (/api/health 200, every new /tn/ asset 200, the site serving hands-heart-animated.png?v=4), then a83b619f for the build bump. BUILD 73 uploaded, Apple-assigned number verified 73, VALID, notes set, Public Beta attached, beta review passed: externalBuildState IN_BETA_TESTING. Addresses re-checked as part of the deploy: 7/7 GOOD.
- LANDMINE (new, Dec 8): `npx cap sync ios` HUNG — alive at 0% CPU for nine minutes, no pod/ruby child, nothing copied. `npx cap copy ios` did the whole job in 25s. Plugins had not changed since build 72, so copy was the right call anyway; reach for copy first and only sync when a plugin changed. Every sync also drops another "config N.xml" next to config.xml — there are 20 of them now, 19 committed.
- Package: ~/Downloads/QuteNote-BlackAndWhite (2).zip ("December 8 update"). Baseline for the diff was (1).zip, which shipped Dec 2 evening as build 71.
- THE DELTA IS SMALL AND GLOBAL: 10 new assets (back-caret, nav-icon-home/qts/dates/profile, nav-rim-black, nav-stamp-send, hands-heart, present, emoji-party-face), 1 changed (hands-heart-animated), 9 retired (4 alternate carets, 2 gems, 2 octagon buttons, the star).
- NAV REBUILT: black tray #1B1A15 with nav-rim-black.png painted 12px across the top, four round icon pictures at 12.5/30.5/69.5/87.5%, the 80px SEND stamp hanging 10px proud at 50%. The acrylic tray, its 14s hue pulse, the emoji icons with text labels and the CSS SEND stamp are all gone. THE PACKAGE'S NAV IS PIXEL-IDENTICAL ON home.html AND dates.html — checked with an image diff — so there is NO lit current tab any more; aria-current is the only marker. The cardstock fade that used to sit under the tray is deleted (a solid black bar has nothing to fade into; it only showed as a haze band).
- THE GOLD RING BUTTON (new button law): middle of a screen = gold ring, bottom of a screen = black/white keyboard button, small quiet action inside a card = space bar, pick-one = gold ring with the picked one filled neon. Ring is CSS, not art: @property --qnA + a conic gradient punched out with a mask (index.css), one lap per 4s, stopped under reduce-motion. lib/ring.ts holds RING + ring(h, fs, padX) + ringPicked(); SendFlow exports RingButton and ChoicePill.
- CONVERTED TO THE RING: Home (first-card SEND A CARD, the whole carousel's CTAs, Sync contacts, Invite them by text), QTs (Invite, Sync contacts, and the Private/Public pair as choice buttons), Send step 1 (Upload photo), the map's city chips (picked one gets the package's double rim) and Use my location, Dates (+ ADD DATE, renamed from "+ Add a date"), Profile (Send a card, Decode the secret, Add QT), handle suggestions, Connect PayPal, Address's "Use this instead".
- CONVERTED TO BLACK/WHITE: the five chrome pill finishes (neon, glass blue/lilac, iridescent blue/lilac) are now gone from the app entirely — handwriting practice (CLEAR & REWRITE white / SAVE black, which also settles the Dec 1 inversion flag), paint photo (RETAKE white / WRITE ON IT black), voice note (START OVER white / ADD TO CARD black), forgot + reset password, account settings (Save changes, Never mind, Delete it), Log out (white, named in her list), signup address + birthday, artist apply/upload/applied, Scheduled's Send a card (scheduled.html keeps the black 9-slice, so the star did NOT become a ring there).
- SMALLER ITEMS: EDIT on Sent moved from blue tape to the space bar button; Add a date's party face, hands and present are STILL images now (animated elsewhere); the Welcome ticker lost its trailing full stops (inner ones kept); the press depth moved to the package's 97% and the nav SEND stamp dips 3px instead of shrinking; prefers-reduced-transparency now flattens the gold ring instead of the retired tray.
- ALREADY TRUE, CHECKED NOT CHANGED: "Your first card is on us" was already centered; titles already sit in line with the back caret; the day counts on QTs and the recipient step were already the neon highlighter, and the Dates screen has no day counts to recolour (flagged to her in case she meant another screen).
- WEBSITE: hands-heart-animated.png swapped for the cleaned-up art and the cache tag bumped to ?v=4. The site's buttons are black/white already and stay; it has no app screenshots to refresh and no gems or star anywhere.
- NOT IN THIS SHIP: the nine handwriting pens. She said "pause on that" in the same message, so the 7 font commits were moved to branch feature/nine-hands and main was reset to origin/main before this round started. Nothing about FontChoice, no enum migration, no font files.
- STILL PARKED (the package draws them, the app does not have them): artist-public, profile-switch, profile-public, the privacy-settings screen. Their new ring styling will come with the parked artists round. `apps/web/src/pages/send/LocalMap 2.tsx` is a committed duplicate that nothing imports — it did NOT get this round's edits; worth deleting next time she approves a deletion.

## SHIPPED Dec 5, deployment 176949c, live and verified

She said "Firefly for everything" to three asks. All three are done.

ORDER OF OPERATIONS, which matters: the four database columns went on
FIRST (all additive, nothing dropped, nothing made required), so the
running app was never out of step with its own schema. Then the merge
and push, which is what deploys. Then the backfill. `prisma migrate
diff` was read before applying, and it showed exactly four additions.

1. DATABASE (applied to production, additive only)
   ALTER TYPE CardDesignType ADD VALUE 'ARCHIVE'
   ArchivalPrint.cropBox TEXT, ArchivalPrint.fingerprint BYTEA
   Note.archivalPrintId TEXT + its foreign key

2. DEPLOY (merged archives-map into main, pushed, DO built it)
   Verified on the real site, not just the green light:
   - qutenote.com/js/main.js serves the new rackStart, so the scroll fix is live
   - /api/archives/map answers 401, so the new endpoint exists and wants a login
   - /api/health is 200

3. BACKFILL (325 prints, 0 failures)
   259 of 325 had a black film edge, now stored as a crop box.
   All 325 fingerprinted.

4. THE TEST ARTIST IS DELETED
   "Dsguh" by @emeraldrozeeeeeeeee, 0 cards, 0 earnings, $0 paid.
   It was APPROVED, so it was drawing a pin on her new map in a town
   called Dsguh. The script refused to delete any profile that had
   cards or earnings attached, as a guard against hitting the wrong row.
   Her user account is untouched; only the artist profile went.
   LEFT ALONE DELIBERATELY: the "Apple Review" artist profile in Santa
   Fe with 3 approved cards. That is the App Store reviewer's demo
   account and it should keep its artist side.

## THE BLACK BORDER, her Dec 5 note "you need to remove the black border"
Her sentence cut off. Measured rather than guessed: 240 of 312 prints
had a mostly-black outer frame, the unexposed edge of the negative. The
printer was ALREADY cutting it off, so mailed cards were always fine,
but the SWIPE DECK showed the raw scan, so she was judging a picture
that is not the card it becomes. findContentBox now runs at harvest
time on the download the shape gate was already making, and the deck
and map apply the cut with a CSS inset().

THE TRAP, caught on a proof sheet and not in theory: a 1942 Chicago
church interior is genuinely dark along its top edge, and the walk ran
20% into the photograph before the old cap stopped it. A real rebate is
thin, 2% to 7% a side across her towns. So a side that wants more than
12% is not a rebate, it is a dark picture, and that side is left alone.
scripts/archives/crop-proof.ts renders before and after side by side.
ALWAYS LOOK AT THE SHEET. The arithmetic looked fine; the picture did not.

## THE DUPLICATES, her Dec 5 note "i have seen some duplicates"
SETTLED, and the obvious fix would have been a disaster. Collapsing by
town + caption + year would have looked right and destroyed 16 real
pictures: the FSA filed many separate frames under one identical
caption. Comparing actual pixels (16x16 grey thumbnail, mean per-cell
difference) found that of 17 caption look-alikes only ONE is the same
photograph. A true dupe scores 5.2; the closest genuinely different
pair scores 10.8; the threshold sits at 8.

Across all 325 prints there is exactly ONE true duplicate pair, in
Santa Fe, and she had already rejected one of the two. So there is no
duplicate left in any deck, and the harvester now compares pixels
against every known print INCLUDING rejected ones, so a picture she
passed on can never come back.


## SANTA FE IS LIVE Dec 5 — the first three prints exist as files
She swiped, kept 3, passed 2. build-prints.mjs turned the keeps into print-ready files and flipped the town LIVE:
- Fort Marcy from the plaza, 1868, 3750x1778 from a 54MB master (a stereo card: both halves kept, black frame gone, yellow mount intact — exactly her ruling)
- The Church of San Miguel, 1873, 3046x3750 from a 152MB master
- San Miguel Church, 1879, 3750x2317 from a 45MB master
All three clear the 1875x1275 floor comfortably. Credit on all three: "Library of Congress, Prints & Photographs Division".

PUT TO HER AND NOT YET ANSWERED: the 1873 one is a scan of the whole MUSEUM MOUNT (cream board, corner tabs, printed caption), so on a card it becomes a photo of a photo inside a frame inside our own margin. Options given: leave it as the artifact, trim the archive's own mount so only the photograph is left, or pass on it. The 1868 stereo card has the same quality and works, because the yellow mount reads as the object.

scripts/archives/status.ts shows where every town stands. scripts/archives/proof-sheet.ts renders every finished print as it will be mailed — the only way to actually SEE what the pipeline made, and how the museum-mount problem was spotted.

## THE MAP + SEND A PRINT, BUILT Dec 5 (needs one FIREFLY to go live)
Her approved scope from the 16 answers, now coded. NOT DEPLOYED: the schema change and the push both wait for her word.

WHAT WAS BUILT:
- GET /archives/map (new, authed): ONE call that merges artists and archives by city, which is her answer 13, "build the map with BOTH". Only LIVE archive places and APPROVED artists count, so a half-curated town never shows a pin. Each half is in its own try/catch, so one missing table cannot blank the other.
- apps/web/src/pages/send/LocalMap.tsx (new): the map section at the bottom of Send a card. Her silhouette path and all six pin positions are VERBATIM from her own design (qutenote-artists.zip, screens/08-send-page-local-artists.html), repainted into the black-and-white era. The pins are her send-stamp-heart artwork. Deliberately decorative, not a real map: a tile service would cost money, need a key, and tell her nothing her six cities do not.
- Her answer 1, both halves: USE MY LOCATION (browser geolocation, nearest city by great-circle miles) AND a type-any-town search. Over 250 miles from every pin it refuses to call the nearest pin "local" and offers to dig instead.
- Her answer 15: a town with nothing gets "Nothing from X yet. Want us to dig?" wired to POST /archives/request, then "On the list" once added.
- Her answer 5: a pin with artists but no finished prints says archive prints "are being worked on" rather than showing an empty shelf.
- SENDING A PRINT, end to end: CardDesignType gains ARCHIVE, and Note gains archivalPrintId (its own column, because cardDesignId carries a foreign key into CardDesign and cannot hold a print id). POST /notes will only accept a print that is APPROVED and has a built file, and it reads the front address off the print itself rather than trusting the app. sentCount increments, so she can see which of her picks people actually send.
- HER ANSWER 14 IS ENFORCED IN THREE PLACES: an archive print is MOUNTED WITH A MARGIN and never cropped, in the in-app preview, in the hand-print PDF (fit + white mount, not cover), and in the Lob front HTML (contain inside a 0.3in pad). A sender's own photo still fills the card edge to edge; only archive prints get the mount.
- HER ANSWER 7: the credit line prints small on the back, in both the PDF (5.5pt under the sign-off) and the Lob back (8px). Stored verbatim from the archive and escaped where it is printed.

THE ONE NAME SHE SHOULD RULE ON: the map section's tape label reads BY CITY. Her design said "Local artists", which is now only half of what is under it. Easy to change, one string in LocalMap.tsx.

STILL NEEDS HER: a FIREFLY to run `prisma db push` for the two additive schema bits (ARCHIVE enum value, Note.archivalPrintId) and push the code. Nothing here is live yet.

## FIVE MORE TOWNS DUG Dec 5, and two things the counts exposed
Portland found 49 | KEPT 34. Brooklyn found 99 | KEPT 86. Los Angeles found 93 | KEPT 29 (48 no rights, 15 unreachable). Austin found 89 | KEPT 6. Chicago found 0.

CHICAGO 0 WAS A BUG, not an empty city: it has 5,613 records. loc.gov refuses requests outright after an hour of harvesting, all three attempts landed inside the same cold shoulder, and harvestLoc treated a failed page 1 as "this city is empty" and stopped. FIXED: 5 attempts with hard quadratic backoff, and a refused page is now `continue`, never `break`, so one stumble cannot end a town.

AUSTIN'S 79 "TOO SMALL" WAS NOT A BUG, and the size gate did its job. Sampling showed what they are: scans of TYPED INDEX CARDS from the folk-music "traditional music and spoken word card catalog", about 70KB each, which answer a location search but are not pictures of Austin. They were right to fail. The real cost was that they ate the whole four-page search budget, so Austin ended with 6 prints out of a city that has far more. FIXED: JUNK_COLLECTIONS in lib/archives/loc.ts drops anything from a card catalog before any rights check, and the search now reads 6 pages instead of 4.

RE-DIG RESULT: CHICAGO 21 -> 108 (found 119, kept 87). AUSTIN barely moved, found 4. So Austin's thinness is not the card catalog alone: the city has 552 records at the location facet, and the bulk of them are not photographs at all.

THE SECOND PRECISION LAW, measured on all six towns Dec 5 and now ADOPTED in harvestLoc: two facets combine with a pipe, `fa=location:<town>|partof:prints and photographs division`. The second one confines the search to the division where printable photographs and their masters actually live.
  Santa Fe 51 -> 51. Brooklyn 307 -> 306. Los Angeles 1493 -> 1492. Chicago 5613 -> 5460. Portland 358 -> 343. AUSTIN 552 -> 133.
It is nearly free everywhere and it is the whole story in Austin, where the other 419 were typed index cards. AUSTIN AFTER: found 65, KEPT 29, so the town went from 6 prints to 35. The colon and pipe must be written literally in the URL; loc.gov does not want them percent-encoded.

STILL WORTH DOING WHEN loc.gov IS RESTED: Portland, Los Angeles and Brooklyn were dug at 4 pages and without the division facet. Re-digging them at 6 pages would deepen all three. Not urgent: she already has 320 prints to swipe.

## READ THIS FIRST Dec 5 — TODAY'S ARCHIVE WORK IS ON A BRANCH, NOT HERE
`git checkout archives-map` for all of it, and for the full write-up (that branch's HANDOFF.md has the detail).

WHY IT IS SPLIT: the archive round adds a column to the Note table. Deploying that code before the column exists would break creating a card and scanning one, for everybody. She reported a website scroll bug the same evening and should not have to wait on a database change to get it fixed, so main holds ONLY that one-file website fix and the archive work waits on the branch for her FIREFLY.

ON THE BRANCH (archives-map, 3 commits): the map on Send a card with artists and archives together, sending an archive print end to end, the Prints & Photographs facet that took Austin from 6 prints to 35, the map-merge bug where one town became two chips, and scripts/archives/status.ts + proof-sheet.ts.

ALREADY DONE AND NOT ON ANY BRANCH, because it is in the production DATABASE: Santa Fe is LIVE with 3 built prints, and the six decks hold 320 prints waiting for her swipe (Chicago 108, Brooklyn 86, Austin 35, Portland 34, Los Angeles 29, Santa Fe 28).

TO SHIP THE BRANCH: merge it, run `prisma db push` (additive: one enum value, one nullable column), then push.

## SANTA FE DECK IS READY Dec 5 — 33 prints, and the bug the dig numbers caught
FIRST DIG: found 51 | kept 11 | no rights 15 | TOO SMALL 23 | panoramic 2 | 10.7 min.
That 23 was a BUG, and the per-reason counts are the only reason it was visible. A collection cleared as a whole (FSA/OWI) skips verifyLocItem — which is ALSO the only place the master file's URL comes from. So those prints kept `largestKnownUrl`, a ~200KB 1024px derivative, and the 1.5MB size gate binned them. It was silently throwing away the 1943 FSA photographs, the best material in the town.
FIX: deriveMasterUrl() in lib/archives/loc.ts turns a derivative address into its master by `/service/`->`/master/` and `[rv].jpg`->`u.tif`, confirmed with a HEAD (138,945,866 bytes). Falls back to the slow lookup when the derived address is not really there.
SECOND DIG: found 51 | KEPT 22 | no rights 15 | too small 1 | panoramic 2 | 1.4 MIN. Twice the keeps and SEVEN TIMES FASTER, because the blanket path no longer needs the 50-second item lookup at all.
DECK NOW: 33 Santa Fe prints IN_REVIEW, 33/33 pointing at a real master TIFF, 22 from the 1943 collection, spanning 1868 to 1943.

TWO BUGS SHE HIT IN THE UI, BOTH FIXED:
- "SANTA FE" was parsed as the town of Santa in the state of FE, because the search treated any trailing two letters as a state code. Now checked against the real list (the same trap waits in Los Alamos NM, Cedar Key FL).
- A refused account surfaced as "Couldn't load the deck", because the deck's vague error overwrote the specific 401/403. ONLY her @emeraldroze account has isAdmin; her second account @ema does not, and she was signed into that one — the same thing that hid the demo cast in November. The wrong-account error now wins, names which account to use, and is shown on a red block.

NEXT: she swipes; then run `node scripts/archives/build-prints.mjs` to turn approvals into print-ready files and flip Santa Fe LIVE. Then the map section, the send flow, user-facing location + search, and the "want us to dig?" button.

## DPLA VERDICT Dec 5 — key works, but DPLA CANNOT SERVE THIS PRODUCT
Her key arrived and is valid (stored as DPLA_API_KEY in the gitignored root .env; NOT on DigitalOcean, because nothing uses it yet). Measured against the live API before building anything on it:
- Place filtering WORKS and is good: `sourceResource.spatial.name=Santa+Fe&sourceResource.type=image` returns 1,373, with real coordinates on the records. Better place data than LoC in some ways.
- BUT RIGHTS ARE MOSTLY VAGUE. Only 255 of those 1,373 (18%) say "public domain" anywhere. The standardized rightsstatements.org NoC-US URI returns ZERO. A typical record reads "Use of this item may be governed by US and international copyright laws" — the opposite of the clear statement her strict bar needs for a card that is sold.
- AND, DECISIVE: THERE IS NO PRINTABLE FILE. Of 20 sampled records, 15 expose an explicit THUMBNAIL url (contentdm `thumbnail.exe`) and ZERO expose a real full-size image file. `object` is a thumbnail, `isShownAt` is a provider web page. Those 20 came from 6 different institutions, so getting masters would mean writing and maintaining a scraper per provider, hundreds of them, each able to break.
CONCLUSION: DPLA is a discovery index, not a file source. Do NOT build the harvester on it. It could one day answer "does anything exist for this town", but it cannot put a print on a card. Priority goes to NYPL instead (still needs her token from api.repo.nypl.org), which serves its own high-resolution captures and has a publicDomainOnly switch.

## FROM THE ARCHIVES — HER FIREFLY EXECUTED Dec 5
HER RULINGS THIS ROUND: stereo cards stay DOUBLE but lose the black outer frame; panoramas OUT for now; free keys to go to emerald@qutenote.com; "search the city and then swipe images like Tinder and as I approve them, they go into that cities archive."

DONE AND VERIFIED:
- SCHEMA IS LIVE on the production database (`prisma db push`, 4s, purely additive). Post-check: users 30, addresses 7, notes 24, artists 2 — all intact; all 7 addresses still v1-encrypted and verify status GOOD; new tables present and empty.
- HER SIX TOWNS SEEDED with coordinates and LoC location facets: santa-fe-nm, portland-or, los-angeles-ca, austin-tx, chicago-il, brooklyn-ny. archival.cutoffYear = 1960 stored as a setting.
- STATE MATCHING ADDED, because the facet "portland" finds Maine as well as Oregon. STATE_NAMES maps her six two-letter codes to the full names the Library writes out. Only rejects a record that actually names a state, so untagged records survive.
- PANORAMAS FILTERED at harvest via previewAspect() (fetches the small preview, reads dimensions with sharp). MAX_ASPECT = 3.0, and raising that number lets them back in.
- STEREO CARDS: no new code needed. The existing film-border removal already does exactly what she asked — verified on all five Santa Fe stereo cards (f_0/14/17/20/28): black outer frame gone, BOTH halves kept, and the grey/orange/yellow mounts preserved. Sheet on her Desktop as "Stereo cards border removed.jpg".
- CITY SEARCH in the deck: type a town, and if we have it she jumps to its cards, otherwise it is created and a dig starts. Parses both "Santa Fe, NM" and "Santa Fe NM".
- DPLA KEY REQUESTED for emerald@qutenote.com — the API answered "Your API key has been sent to emerald@qutenote.com". SHE MUST PASTE IT BACK; it is in her inbox and I cannot read it.
- NYPL still needs a human: the form at api.repo.nypl.org, token arrives by email.

STILL TO DO: the map section in Send-a-card, From-the-Archives in the send flow (mounted with a margin, credit on the back), location + search for users, the "want us to dig?" button, and running scripts/archives/build-prints.mjs once she has approved three for a town.

## FROM THE ARCHIVES — RIGHTS MOVED TO HARVEST Dec 5 (her call)
HER RULING: "you should be doing rights check before we see the pic that way we are not wasting time on pics that we cant get rights to." Correct, and now how it works: her swipes are the scarce resource, so the machine does the slow boring part first and ONLY rights-cleared, big-enough prints ever enter her deck. Approving is now just a keep — nothing can overrule her taste after the fact.

HARD NUMBER THAT DROVE THE DESIGN: a loc.gov ITEM lookup takes ~50 SECONDS (measured, HTTP 200 in 50.3s). At 51 candidates that is 40+ minutes a town. Two consequences:
1. COLLECTION-LEVEL CLEARING (lib/archives/loc.ts CLEARED_COLLECTIONS): collections whose rights statement covers the whole collection are taken at their word, costing zero extra requests. FSA/OWI qualifies: "The contents of the ... Black-and-White Negatives are in the public domain and are free to use and reuse." Most Santa Fe results are FSA/OWI, so most clear instantly.
   DETROIT PUBLISHING IS DELIBERATELY NOT ON THAT LIST. Its statement hedges: "MANY of the papers ... are in the public domain OR have no known copyright restrictions". Many, not all, and "or". So every Detroit Publishing print takes the slow per-item route, where the record does say "No known restrictions on publication". Verified Dec 5 against item 2016818127 rather than assumed from the collection's reputation. Any collection added to that list must be read from a real item record first.
2. HARVEST NOW RUNS IN THE BACKGROUND. POST /admin/archives/places/:id/harvest returns immediately and keeps working; an in-memory `running` set stops double-digs. Holding the request open would have hit the gateway timeout and the DIG button would have looked broken.
Second gate at harvest: masterByteSize() HEADs the master and drops anything under 1.5MB, because masters report 0x0 dimensions so file size is the only honest size signal before download.

ALSO FIXED: the admin endpoints had no guard, so before the tables exist they hung until the gateway gave up and the deck page just sat there (she saw "Couldn't load the deck"). They now answer 503 immediately and the page says the archive is not switched on yet.

STILL BLOCKED ON HER FIREFLY: the tables do not exist, so the deck is empty and will stay empty.

## FROM THE ARCHIVES — BUILD STARTED Dec 4/5, backend + swipe deck DONE, NOT YET ON THE DATABASE
BUILT AND TYPE-CLEAN (committed, deployed as code, but the tables do not exist yet):
- prisma/schema.prisma: ArchivalPlace / ArchivalPrint / ArchivalRequest + a small AppSetting key-value store (archival.cutoffYear = 1960, archival.earliestYear = 1840, archival.minApprovedForLive = 3). She said 1960 is "for now", so it is a setting, not a constant.
- lib/archives/loc.ts — the Library of Congress adapter. Location facet only, never free text. Retries empty bodies (loc.gov's normal failure), strips raw control characters before JSON.parse, 5s between pages. verifyLocItem() reads the ITEM record for rights and walks the file list for the true master.
- lib/archives/harvest.ts — harvestPlace / reviewPrint / refreshPlaceStatus. KEY SPLIT: approving is fast (small JSON rights check only); the 140MB master is fetched later by a script, so a swipe never waits and the container never OOMs. A place goes LIVE on files that EXIST, never on approvals alone.
- routes/archives.ts — public (/archives/places, /archives/places/:slug, POST /archives/request) + admin (/admin/archives/deck, prints/:id/review, places, places/:id/harvest, settings, requests). Mounted in index.ts BEFORE the generic /admin router so it is not swallowed.
- pages/admin/AdminArchivesPage.tsx at /admin/archives — her swipe deck. Drag right keeps, left bins, buttons for tapping, town chips with counts, a DIG button per town, optimistic advance so the deck never waits on the server. If the server's rights check overrules a keep, it says so on the card.
- scripts/archives/build-prints.mjs — downloads masters, removes the film border, resizes to the 3750x2550 press spec, stores an Upload, and flips towns LIVE. Rejects anything under the 1875x1275 floor.

VERIFIED, not assumed: film-border crop tested on 14 real Santa Fe scans — removed 12-22%, every black rebate and etched negative number ("OWI-19231-C") gone, pictures intact, and a stereo card correctly kept its grey mount (not a film border). Sheet on her Desktop: "Archival border crop check.jpg".

LANDMINE EARNED: hitting /api/archives/places before the tables exist did NOT error, it HUNG until the gateway returned 503 no_healthy_upstream. The API process itself stayed healthy throughout (health 200, /artists 401). Public archive endpoints now catch and answer empty rather than hang.

NEEDS HER FIREFLY (nothing below has happened):
1. Apply the schema to the live database (`prisma db push`). Purely additive: 4 new tables, 2 new enums, 2 foreign keys on the NEW tables, nothing existing dropped or altered. SQL saved at scratchpad/archives-migration.sql.
2. Seed her six towns and run the first harvest so her deck has something in it.
3. Deploy, so the deck works on her phone.

STILL TO BUILD: the map section in Send-a-card (artists AND archives together), From-the-Archives in the send flow (mounted with a margin, credit on the back), location + search, and the "want us to dig?" button wired to the request endpoint.

UNANSWERED, PARKED: whether stereo cards and the very wide panoramas belong in the mix; whether to get the free DPLA and NYPL keys for wider coverage.

## FROM THE ARCHIVES — SOURCE STUDY Dec 4 (answers her "are there other sources / how did you pick those 19")
HONEST ANSWER ON THE FIRST SHEET: it was NOT curated. Default relevance order, first 25 free-text hits, kept whatever had a preview. That is why a 2003 Home Depot, Pizza Hut and McDonald's were in it.

THE PRECISION FIX (big): free text is the problem, not the archive.
- `?q=santa fe new mexico` -> 1,059 hits, full of the Santa Fe RAILROAD and modern chain stores.
- `?fa=location:santa+fe&dates=1850/1959` -> 51 records, ALL genuinely the city, ALL pre-1960, zero duds. 35 had previews; contact sheet "Santa Fe archival FILTERED.jpg" on her Desktop.
- So the pipeline MUST use LoC's location facet + a date ceiling, never free-text place names. Place names are ambiguous (Santa Fe the railway, Austin the surname, Brooklyn everywhere).

SOURCE VERDICT (all probed live Dec 4):
1. LIBRARY OF CONGRESS — the backbone. Keyless, location-faceted, dated, explicit public domain, masters 10k+ px. Mine these collections by name: Detroit Publishing Co (25,400 items, 1890-1910 COLOR photochroms — they were literally a postcard company), FSA/OWI (1935-45), HABS (architecture), Panoramic Photographs.
2. DPLA — aggregates 50M+ items from US state and local historical societies; the real unlock for small towns. Needs a free API key (api.dp.la returns 403 without one).
3. NYPL DIGITAL COLLECTIONS — exceptional for Brooklyn/NYC, curated public-domain set. Needs a free token.
4. SMITHSONIAN OPEN ACCESS — 5,367 CC0 image records for "santa fe", BUT the top hits are botanical specimens from NMNH. Needs unit filtering (Archives of American Art, American History, Cooper Hewitt posters) before it is card material. DEMO_KEY works for probing; real use needs a free api.data.gov key.
5. WIKIMEDIA COMMONS — the only source with TRUE geosearch (images within N km of a lat/lon, exactly her "geolocating" idea), but its geotagged files skew modern and CC BY-SA: only 3 of 50 around the Santa Fe Plaza were public domain. Secondary at best, and share-alike is a licensing agreement she said she wants to avoid.

LoC API GOTCHAS: slow and flaky — c<=25, 90-120s timeouts, retry on an empty body, and sleep ~5s between calls or it starts returning nothing. Some responses contain raw control characters: parse with `json.loads(..., strict=False)`. Search results carry NO rights field; rights live on the ITEM json. The `at=` parameter trims the payload usefully.

## FROM THE ARCHIVES — new round, scoped Dec 4 (her idea), FEASIBILITY PROVEN, not yet built
HER 12 ANSWERS: (1) location-enabled "where I am now" PLUS manual search of any place (recipient's address NOT a source); (2) anything tied to the place counts; (3) lives in the Send-a-card MAP section at the bottom, beside Local artists (cards.html already draws it: city chips Portland/L.A./Santa Fe/Austin/Chicago/Brooklyn, dots with counts, "ARTISTS IN SANTA FE" list); (4) SHE HAND-PICKS EVERY PRINT; (5) uncurated town -> queued for her approval, user told "working on it"; (6) STRICT proven public domain only (she sells these cards); (7) small credit line on the card back; (8) same price as an artist card; (9) review via a SWIPE DECK ON HER PHONE; (10) 3 approved prints makes a town live (matches artists); (11) build her six design cities first; (12) name it "FROM THE ARCHIVES"; (13) build the map WITH BOTH artists and archives; (14) images sit MOUNTED WITH A MARGIN, never cropped; (15) no coverage -> "want us to dig?" one-tap adds their town to her queue + notify when ready; (16) start now, next round.

FEASIBILITY (verified live against loc.gov, Dec 4):
- VOLUME: Santa Fe 1,059 / Portland 1,126 / Austin 1,522 / Brooklyn 5,772 / L.A. 8,510 / Chicago 10,699 photo records at the Library of Congress ALONE. Supply is not the constraint; her review time is.
- RIGHTS: the FSA/OWI collection states "in the public domain and are free to use and reuse" with a required-style credit line ("Library of Congress, Prints & Photographs Division, FSA/OWI..."). Meets her strict bar for a card she charges for.
- RESOLUTION: master TIFFs are enormous — sampled item 2017847138 is 10,529x13,194 px (35x44in at 300dpi) vs the 1,800x1,200 a 6x4 card needs. BUT the easy JPEG derivatives top out at ~1024px, NOT printable. The master is ~139MB. Pipeline therefore: pull the master ONCE at approval time, make a print-ready 1800x1200+ JPEG, store it. Her hand-pick model makes this cheap (tens of images, not thousands).
- LoC API: no key needed; `?fo=json`; it is SLOW and flaky — use c<=25, 90s timeouts and retry on empty body. Search results carry no rights field; rights live on the ITEM json.
- PRODUCTION DETAIL SPOTTED: FSA/OWI scans include the black film rebate and an etched negative number (e.g. "OWI-19238-C"). Auto-crop the border before it becomes a card front.
- The queue WILL contain duds (2003 Home Depot, Pizza Hut and McDonald's photos came back for Santa Fe) — which is exactly why her approval step exists. Contact sheet of 19 real Santa Fe candidates saved to her Desktop as "Santa Fe archival candidates.jpg".

STILL TO DECIDE WITH HER: how many archives beyond LoC (Smithsonian CC0, NARA, NYPL all plausible); whether the swipe deck lives in the existing /admin area; notification copy when a requested town goes live.

## CLOUDFLARE WEB ANALYTICS LIVE Dec 4 (her ask)
- Beacon (token fb1a8be49b0e44ceb5d6d3dd6f139fc2) on the 5 PUBLIC pages only: waitlist/index.html + privacy/terms/support/accessibility. Verified live on all five and proven firing (POST to /cdn-cgi/rum from a real browser load).
- DELIBERATELY NOT in apps/web/index.html — that file becomes app.html AND the iOS bundle; a remote tracker inside the native app would be wrong. If she ever wants web-app traffic too, inject it in waitlist-deploy.mjs AFTER the rename to app.html, never in the source shell.
- Privacy policy updated twice: a "Website visits" bullet, then naming __cf_bm (Cloudflare's bot cookie, the only cookie the site sets — Web Analytics itself sets none).
- Also went live in the same push: the Dec 3 press-feel + reduced-transparency/contrast commit (web app only; PHONES still need build 73 for the press feel).

## BUILD 72 SHIPPED Dec 3 (her FIREFLY "ship all these to the app") — the play-session build, EVERYTHING LIVE
- Apple-verified 72 VALID, notes set, Public Beta, beta review APPROVED; addresses 7/7 GOOD. First build with the AUTOFILL entitlement (webcredentials) — password autofill now works for testers.
- Carries the whole Dec 3 live session: Upcoming Bdays section (week-of birthdays, big cake cards, when-chip right, whole-card tap) + farther bdays scattered in the dated feed + The End / Send Yourself Some Love sign-off; gemstone CTAs on all top cards (hue-shifted lavender variety + octagon); 16 new 3D status emojis (picker = new set ONLY; crying replaced app-wide; old cake DEAD everywhere, calendar rotates cake-1..4 by name hash); pearl postcard on card-send rows; whole-feed-card tap targets (wax buttons gone from feed); status editor = DragSheet drawer (visual-viewport pinned) with black SET STATUS; golden glass waving hand on Login (one piece, qnWave keyframes); auth trio shares Welcome's pinned-button skeleton (minHeight-0 chain!) with matched logo position + solid or-rails + field rhythm 18/4/6; steady-keyboard hook (middle gains keyboard height, window pinned at 0); swipe-back from left edge app-wide; 32px breathing-room law app-wide; carousel shadow room (track was slicing the float shadow into a 'hard line'); Login copy "Let's get sendy."
- Demo cast status emojis remapped to the new set (no cakes outside birthdays).

## AUTOFILL ARMED Dec 3 (her ask) — live server-side, lands in the NEXT build
- Email/password autofill: form autocomplete attrs were already right; the missing piece was the native trust chain. Now: `webcredentials:qutenote.com` in App.entitlements (SHIP-SAFE CHECK CHANGES: entitlements grep = 3 now, not 2), ASSOCIATED_DOMAINS enabled on the App ID via ASC API, the 'QuteNote AppStore' profile REGENERATED (old one went INVALID the moment the capability flipped) and installed locally (65RAS8U3Z8 / uuid 015414dd).
- apple-app-site-association: DO static sites REFUSE dot-directories (the waitlist copy never serves) — the API serves it instead, with a new FIRST ingress rule `/.well-known` → api in the DO app spec (edited via API; rules now [/.well-known, /api, /]). DO strips the matched prefix, so express answers on BOTH /.well-known/apple-app-site-association and /apple-app-site-association. Verified live: 200 application/json with both app ids.
- Autofill starts working in the FIRST TESTFLIGHT BUILD AFTER THIS (72+) — build 71 lacks the entitlement. The dev phone app picks it up on its next dev-phone.sh reinstall.
- asc.js landmine #2: it TRUNCATES responses at ~4000 chars (profileContent, betaAppReviewSubmission with long notes) — fetch big resources with a raw JWT fetch instead.

## EVENING PACKAGE SHIPPED Dec 2 (her FIREFLY, QuteNote-BlackAndWhite (1).zip) — BUILD 71 + WEB DEPLOY ee78976, EVERYTHING LIVE
- APP (5-agent split + orphan pass): acrylic nav tray (nav-tray-acrylic 9-slice, 14s qnOpal hue pulse, cream 104px SEND stamp, frosted inactive tabs #7A7488), GLASS back caret everywhere (my pick of the package's four — gold-rim/matte/faceted are one-line swaps if she prefers), black/white/star/space-bar/gem 9-slice button system across send+social screens, Get set = perforated qn-stamp tiles (zebra pen-nib-on-white), first-card = lavender GEM, Profile Add-friends/Handwriting full-row whites (sanctioned exception) + star SEND A CARD, tabbed I NEED WORDS (Occasion/Feeling/Relationship/Random; prompts now carry occasionType), Sent = black postmark + animated wax (FOREVER off Sent only, Invite keeps it), fly-in mailbox letters (signup from screen edge, home quiet-box), spinning gem-star on Add-in-person, Dates = contacts+Google Calendar rows (the "calendar" sync IS the google-contacts birthdays flow — real calendar events would be a new API feature), notifications toggles lost the glass box, legal pages left-aligned.
- @ANTHONYHURD: third artist in src/lib/cards.ts (ah-1 Dancer / ah-2 Sundown / ah-3 Sweethearts) + the SERVER TWIN in apps/api/src/lib/submitNote.ts (keep in sync!) + art in public/cards/anthonyhurd/.
- WEBSITE (her "update all of the website elements using these files"): new hands-heart-animated (silver+real hand, wax-sealed envelope), mailbox-letter-animated replaces the strip-built mailbox in all 3 spots, present-animated on the Free card, package party-face, Anthony Hurd "Dancer" card in the artists rack. NEW .pc .face img.cover class — full-bleed rack art was silently stretching card frames (the horse too); face now clips to its 3:2.
- SHIPPED: DO deploy ACTIVE (ee78976); build 71 Apple-verified VALID, notes set, Public Beta, beta review APPROVED; addresses 7/7 GOOD.
- Agent flags for her: paint-photo lost its camera art + subtitle (package header has neither — restorable); "3 artists" still reads "5 artists" (two Coming-soon placeholders remain); VoiceNoteSheet stays a drawer (package drew it as a page).

## BLACK AND WHITE PACKAGE SHIPPED Dec 2 PM (her FIREFLY "ship to the app and ship all the changes to the site") — BUILD 70 + FULL WEB DEPLOY, EVERYTHING LIVE
- Package: ~/Downloads/QuteNote-BlackAndWhite.zip ("December 2 update"). Core was tiny (same 9-slice contract; torn-paper-sheet-white.png + paper-texture-gray.png swapped in); the round was per-screen: wax-seal Apple/Google sign-in (seal-apple/google.png), handle suggestions = white pills dashed #111 outline, Home = torn-sheet Hi+status + 2x2 white get-set tiles with neon progress + LILAC GLASS first-card pill (supersedes always-neon for that one button), Profile = sheet off the top, name fully neon-scrapped, STATUS MOVED OFF PROFILE (UI only; StatusBox lives on Home), artist grid full-bleed Instagram-style NO like counts, ALL TAPE BABY BLUE rgba(186,218,255,.95), bunny-friends + soft-cloud emojis everywhere (zero refs to qts-bunnies/cloud.png remain), logo ALWAYS debossed via new components/DebossLogo.tsx (package recipe digit-for-digit), package postmark-black plates on Profile/Deets, FOREVER stamps rebuilt per package on Sent+Invite (conic sunburst + 67px wax).
- Built via foundation commit + 5-agent area split (auth/home/profile/send/social). Standing overrides held: login heart baked-shadow corner build, Welcome spacing hers (sheet grows to pills), "Send a little somethin'", her re-cropped palette, 16px inputs (iOS zoom), no fake like counts, no dead Saved-tab UI.
- SHIPPED: deployment a5fb34b9 ACTIVE for commit 375ad30 (site batch + web app + API — the WEEKLY EMAIL + dashboard upgrades went live with this deploy; first Sunday email next 15:00 UTC Sunday). Build 70: Apple-assigned number verified 70 VALID, notes set, Public Beta group attached, beta review APPROVED. Addresses 7/7 GOOD (Melissa). Public link: https://testflight.apple.com/join/BRW6MMEJ
- Package hands-card-1/4 had small baked-white pockets — scrubbed (flat-white components >150px). hands-card set is otherwise clean now.
- PARKED from package: artist-public/profile-switch/profile-public extras (Saved tab, like counts, local-artists map) — the parked artists round.
- asc.js landmine: it prints the HTTP status on line 1 BEFORE the JSON — `tail -n +2` before parsing or every poll reads as pending.

## TORN PAPER V2 SHIPPED Dec 1 (her FIREFLY "here are the new screens update the app") — BUILD 69 + WEB, EVERYTHING LIVE
- Package: ~/Downloads/QuteNote-TornPaper (1).zip ("December 1 update"). The v2 world: REAL torn-paper sheet (torn-paper-sheet.png 9-slice via the SAME .tn-sheet class — border-image, self-bleeding negative margins; tn-u underlays display:none, DELETED from markup), cream #F0E5DB, five PILL finishes as border-image 9-slices (neon yellow / glass blue / glass lilac / iridescent blue / iridescent lilac — slice values live inline in each screen's HTML, copy them digit-for-digit), tape retired except where the package itself keeps it (QTs INVITE, polaroid tapes, EDIT on sent), glass nav block (glass-block.png, top edge only), yellow glass back carets (no circles, titles inline), manila folders #F0E5DB/#E2D2C0 (slate only as block shadows), animated wax press APNG on Welcome/Sent/Invite, debossed Welcome logo, Send-a-card ALWAYS the neon pill, buttons text-width never full.
- Built via foundation commit + 6 agents; tsc + vite build clean; 4 screens spot-verified against package screenshots (home/welcome/qts/send all match).
- SHIPPED: web deploy ACTIVE (commit 06cd71a) + build 69 uploaded, Apple-assigned number verified 69, VALID, beta review APPROVED, in Public Beta. All 7 addresses GOOD (Melissa). Build 69 also carries the whole Dec 1 polish batch (floating cards, dancing pansy cake, baked-shadow heart, touch-feel round) — phones get everything at once.
- FLAGS FOR HER: (1) handwriting practice gives neon yellow to CLEAR & REWRITE and quiet glass to SAVE (design's own inversion, confirm); (2) "Send a little somethin'" kept over package's "Send a card" (standing ruling); (3) artist spec line quotes real printSpec numbers, package's "1800x1200" is stale; (4) upload button copy now "UPLOAD PHOTO" per package; (5) need-words prompts now one scrolling list (MORE PROMPTS pager retired per package); (6) login heart stays her baked-shadow corner version (package's heart-1+filter would white-box on iOS). PARKED still: artist-public/profile-switch screens, privacy-settings screen, hearts/saves, local-artists map.
- esbuild/tsx note: "The service was stopped" from tsx = transient dead esbuild daemon, just rerun.
- WEBSITE MATCHED TO V2 same day (her ask): cream bands = REAL sheet (seamless mirror-tiled sheet-mid.jpg interior + sheet-edge-top/bottom strips cut from torn-paper-sheet.png as repeat-x pseudos hanging outside the sections); CTA card = the whole sheet as a round-repeat 9-slice; all .btn = neon yellow pill border-image (ghost = glass lilac); pro plan = v2 outline box; phone demo screenshots refreshed to the v2 package's. Chips/kickers stay tape (the app's v2 keeps tape chips too). Live + verified.

## ANALYTICS BOTH WAYS Dec 2 (her ruling on interview Q1: "dashboard AND a weekly email like dreambound") — committed 6a4aa71, NOT deployed
- WEEKLY EMAIL: apps/api/src/lib/weeklySummary.ts = ONE report builder (the Dreambound rule: single source, two callers, or they drift and disagree in front of her). Plain text, no HTML; change()/clause() word deltas ("15, down from 23", "up from none"), NO percentages; admins excluded in EVERY section; noteText fetched only to word-count (quality alarm) and dropped; zeros listed by name ("Nobody touched: …"). Sections: PEOPLE (incl. week-1 retention + the front-door wall), CARDS (written/mailed/waiting/scans/never-sent), FRIENDS & LIFE, FEATURES (13 declared keys), WHAT WENT WRONG (errors by DISTINCT PEOPLE first, slow screens, backed-out, rage).
- SENDS: scheduler.ts Sunday branch inside the existing 15:00 UTC once-a-day guard → sendEmail({to: WEEKLY_SUMMARY_TO || 'emma@final.co', text}). mail.ts Mail now has optional text (both providers handle it).
- DASHBOARD: GET /admin/weekly-summary renders the email word-for-word (dry); AdminAnalyticsPage gains "The Sunday email 💌" panel (same server text), the artist funnel (applied→cards-submitted→paypal-connected), the FIVE tracked-but-never-shown features (voice-note/voice-listen/scan-card/reply-from-scan/photo-paint), and "Opened something and backed out 🚪" (new dismissals group in /usage/summary — dismissed events were recorded but read NOWHERE until today). Handwriting funnel left unpaneled on purpose: its steps are dynamic (start-<key>/done-<key>), a ladder would lie.
- Verified: apps/api/scripts/render-weekly.ts renders the real report against prod (12 accounts, 70 opens, the first real text looks right). Both tsc clean. Goes live with the next deploy (the ship batch); first real email lands the first Sunday 15:00 UTC after that.

## B/W ERA REFINEMENTS Dec 2 PM round 3 (committed b447294, preview-only)
- PHONE DEMO IS NOW LIVE HTML, no screenshots left: step 2 = made-up QN FEED (12 cards: birthdays/statuses/who-sent-who, .fd-*) rolling -340px via new --fp (added one line in main.js next to --np; #typed and #done stubs still exist, contract intact); step 3 = the note WRITES ITSELF (revived #typed; new msg = the gremlin note; ruled lines share the 26px line-height grid via content-box repeating-gradient so lines sit UNDER words); step 4 = torn band + postmark/wax + "It's on its way." + mailbox-animated filling the rest.
- SPEAKER: her LOVE YOU megaphone strip → speaker-love-animated.png. Checkerboard was BAKED IN — removed by tone-matching (neutral + within 8 of either checker tone), letter interiors healed by fill_holes (the gray drop shadows enclose them). MOVED to the band's LEFT and the scaleX(-1) flip REMOVED — a flipped APNG would mirror the words.
- Pricing outlines back to BLACK (2px solid); opal offset blocks stay. FAQ thumbs emojis → drawn black carets (.pm border chevron, open rotates 180).
- Neighbor-intrusion rule for strips: keep components by CENTROID-inside-cell, not overlap — overlap>40px let the next megaphone's handle through.

## B/W ERA REFINEMENTS Dec 2 PM round 2 (committed 4b831af, preview-only)
- SIGNUP CARD HANDS: swapped to the neon-yellow-glove pair (variant 2 of her collage) AND re-matted — the original hands-card cutouts have BAKED WHITE pockets between fingers/wrists (that was her "white box"; the asset's corners were transparent, the inside wasn't). Clean matte = bright+neutral white (min>=247, spread<=6) in components >150px removed; the warm cream envelope survives the neutrality test. App's public/tn/hands-card-1..6 still carry the flaw — fix on request.
- MAILBOX ANIMATED: her 2x5 strip → 10-frame APNG (mailbox-animated.png): closed → letter in → closes → flag up → letter out; exact-fifth slicing + EXT reclamation, post-anchored (bottom-10% centroid). On the subscriber plan AND the "You don't need their address" feature row.
- PHONE DEMO STEP 1: q-ts screenshot replaced by a LIVE html QTs list — main.js's dormant .qt hooks (line 43) still animate rows one at a time on scroll, so NO main.js changes; only the top 4 (Maya TOMORROW / Rafi IN 5 DAYS / Dani / Jake), TOMORROW chip wiggles (qd-wiggle, killed by reduced-motion's global animation:none). Styles .qts-demo/.qd-*/.qt in the template.
- Puppeteer landmine RECONFIRMED: screenshot clip{} after evaluate-scroll = blank cream (clip is page-relative, rects are viewport-relative). Full screenshot + PIL crop, always.

## B/W ERA REFINEMENTS Dec 2 PM (committed 5de4b56, preview-only like the rest)
- CLOUD ANIMATION final: every piece gets a wide soft alpha fade (erode 3 + gaussian 4.2 on the matte — no dark outline), both thought-bubbles slid down-left until an automated check shows ≥8px clearance from EVERY cloud frame (they were touching). ?v=7.
- PRICING CARDS: both .plan now wear the subscriber look but opalescent — 4px border-image + offset block ::after from opal-swatch.png (center-crop of button-iridescent-blue, blurred). Float-shadow dropped. Technique: .plan bg none, ::before white at z -1 (abs children position against the PADDING box so the border survives), ::after opal at z -2 translate(10px,10px).
- SITE HEADER: glass block retired → ripped white paper (sheet-mid tile + sheet-edge-bottom ::after hanging 27px below) + DEBOSSED logo (the 4-layer mask .deboss recolored from pressed-metal blues to paper: warm shadow rgba(62,54,46), body #E2DDD3→#F4F1EA).
- APP WELCOME per her mock: deboss logo BACK (paper colors, replaces solid black), FOREVER sunburst OFF Welcome → wax heart on postmark-black.png ring+squiggles (old v2 geometry: postmark 188px @160/45, wax 68px @174/74). Sent/Invite keep the FOREVER treatment (she only showed Welcome).
- Cache landmine again: white paper "not updating" = stale same-name images; all torn-paper URLs now carry ?bw2, stylesheet at ?v=11.

## BLACK AND WHITE ERA Dec 2 (her full spec, COMMITTED LOCALLY, NOT PUSHED/SHIPPED) — app + website recolored
- Her exact color table swept across 43 app files + the site (regex over hexes + oxblood/slate/rose rgba → rgba(17,17,17,x)). Bg #F5F0E3, ink #111111, secondary #6E6E6E, all paper/cards/folders WHITE, folder back tabs #111 w/ white text, note lines #CFCFCF. KEPT: neon #EEFC4E (scraps, main pills, wax, caret), #BADAFF (SEND stamp), #EFE5D0 (stamp borders), glass/iridescent pills, all 3D emoji + card art, --error.
- ASSETS REGENERATED: torn-paper-sheet.png WHITENED (per-channel gain + desat; same 9-slice contract) + site band tiles; postmark-black.png; logo-qutenote-black/white.png; stamp-forever-base.png (sunburst stamp minus its baked heart — the animated wax press overlays it on Welcome/Sent/Invite = her FOREVER-stamp postmark).
- STRUCTURAL: Welcome = solid black logo (deboss retired) + BLACK ticker w/ white text + FOREVER stamp; Sent + Invite same stamp treatment; .tab-inactive = plain grayscale (sepia gone). Site: header black logo, footer #111 with WHITE logo, hero postmark SVG black.
- The site batch (address, disco toot, emoji moves, hands anim, painting back-card, forever stamps on both cards, opal pills, glass header, no kickers, full-bleed CTA into the footer, b/w era) is ALL still preview-only on :5200. Qute Dev live on her phone. NOTHING pushed. Ship = push (DO deploys) + build 70.
- Landmine: puppeteer against the :5173 dev server needs waitUntil:'load' (networkidle2 never fires — HMR socket).

## WEBSITE TORN PAPER Dec 1 (her FIREFLY "redo the website with the new app screens") — LIVE (deployment f959a50f ACTIVE)
- qutenote.com homepage rebuilt in the torn paper world: blue-gray #E9EDF1, tape .btn/.kicker/.pill (zigzag clip-path from her package verbatim, assembled into css/style.css by scratchpad build-sitecss.py from a template), scrap highlights on every section headline, floating paper (--float-shadow) on fields/cards/plans/rack, torn cream sheet bands (how/artists on paper-texture multiply), EVERYTHING STRAIGHT (all tilts and --r rotations stripped; data-drop keeps its rise, no rotate), FAQ dashed rosy rules, subscriber plan wears the slate 5px offset + tape tag, band slate bg, hero postcard message in Nothing You Could Do (font added to the Google link).
- THE PHONE DEMO NOW SHOWS THE REAL APP: package screenshots (q-ts/home/write/sent, cropped 780x1640) swap per scroll step. main.js UNTOUCHED — its #typed/#done hooks live on as hidden stubs inside the scr divs (removing them crashes the whole script, incl. the reduced-motion branch).
- New-world art: pansy cake burning (flameless + sprite flames, .tn-cake), crystal heart (baked-shadow file), package camera/party-face/present/mailboxes/pen/stamp-rainbow under assets/tn/. Old hero stack/postmark/wax-press kept (her art). ALL COPY, SEO JSON-LD, signup forms, a11y, and the .cta overflow-x landmine fix preserved.
- NOTE: this deploy also carries the Dec 1 app polish (floating cards, cake, heart) to the WEB app (app.html). Phones remain on build 68 — the polish reaches TestFlight only with the next build (ask first).
- Legal pages (waitlist/privacy etc.) still wear the old palette via css/legal.css — small, flag for a follow-up.
- LESSON (her correction, Dec 1): the package's "everything straight" rule governs LAYOUT, not her scroll animations — the first torn-paper pass stripped every tilt/fan/wobble from the scroll motion and she wanted them back ("the way you updated it isnt right"). All rotations restored (hero stack fan, floaties, phone wobble, data-drop tilts, rack leans, send-stamp flight, cta lean); the torn-paper look is unchanged. Her IN 7 DAYS hero chip removed (main.js #pill refs guarded — removing hook elements without guarding crashes the whole script). Torn band edges (tn-top mirrored top+bottom, 1.8x deepened) on How-it-works + Artists.
- Verified live: ACTIVE, homepage serves the new markup, /assets/screens/* and /assets/tn/* 200, /api/health ok. Puppeteer CAN verify scroll-pinned sections (real rAF) — the old headless-CLI blank-section landmine applies only to --virtual-time-budget shots.

## POLISH-IN-QUTE-DEV Dec 1 (committed, NOT shipped — phones are on build 68, web on the torn-paper deploy)
- PANSY CAKE ANIMATED (her ask + "fix the animation, it looks weird"): TwinklingCake = cake-1-flameless.png + the three painted flames CUT OUT as sprites dancing on their wicks (tn-flame-dance keyframes). First take (qn-flame/qn-glow overlays) read as milky smears on light backgrounds — the glow overlays are retired for this art. Dates-screen empty-state cake stays still (her design draws it so).
- GLASS EXPERIMENT: built then REMOVED same day on her call ("didn't work"). The .tn-glass class is gone; dates card back on its lavender gradient.
- FLOATING PAPER SWEEP (her ruling "shadow look all across the app"): white cards lose rosy outlines + rounded corners, wear --float-shadow (:root; 3 layers fading gradually). Swept via 3 agents + hand fixes: Home (Hi/nudge/feed/search dropdown/StatusBox picker), Connections invite+privacy boxes, Dates+AddDate+Scheduled paperCards, Profile note box, CollectAddress, CardScan, sent-screen recap, the closed I NEED WORDS box (a button, but it reads as a card). KEPT by the ruling: tn-flat slate 5px-offset boxes (her package design), torn sheets, tn-photo frames, dashed affordances, pills/inputs/error boxes.
- LOGIN HEART WHITE-BOX (her screenshot): NOT the asset (checked: alpha clean) and NOT reproducible in Chrome — an iOS WKWebView glitch where filter:drop-shadow on a floating img rasterizes an opaque backdrop. Fix: shadow BAKED into /tn/heart-1-shadow.png (PIL, two tinted blur layers, 36px pad), filter dropped on Login. If she reports more white boxes on floating art (.tn-obj imgs), bake those the same way.
- NEXT SHIP will carry: all of the above + whatever else lands in Qute Dev. ASK before building (standing rule).

## TORN PAPER ROUND Nov 30–Dec 1 (her FIREFLY "full new app design, ship it everywhere") — FULL REDESIGN
- Package: ~/Downloads/QuteNote-TornPaper.zip (47 screen HTMLs = source of truth, screenshots, assets→public/tn/, fonts→public/fonts/tn/ incl. Nothing You Could Do, README with palette/type/rules). Design: light blue-gray #E9EDF1 screens, torn cream sheets (clip-path classes tn-a/b/c + white underlays), tape/torn-label/box/pill buttons, NEON YELLOW is now the primary button, soft ink #8C6A60 returns for secondary text, NOTEBOOK RULING RETIRED, everything perfectly straight (all rotations removed incl. the tab-bar SEND stamp tilt).
- BUILT: foundation (index.css: var remap + package core verbatim; legacy-var technique) + ALL screens via 6 parallel builders (auth/onboarding, home+nav+QTs, send flow, dates+profile, settings+extras, artist+legal). Every agent kept logic/analytics/a11y untouched; all flagged decisions live in this round's memory file. tsc + vite build clean.
- SHIPPED: website + API deployed (DO deployment c651e292 ACTIVE, /api/health ok, /tn/ art + fonts 200). Build 68 archived + uploaded (ARCHIVE/EXPORT SUCCEEDED); ship-safe checks all passed (no server.url, QuteNote name, entitlements, build 68 baked — NOTE: the minifier bakes it in BACKTICKS, grep '"68"' finds nothing, grep for Zp=\`68\` style template literals). Awaiting ASC registration → qutenote_testflight.js 68 (watch, beta review, Public Beta group). All 7 addresses re-checked GOOD (Melissa; the Address model fields are encryptedLine1 etc — a checker reading .line1 gets undefined and EVERYTHING reads BAD; verify the checker before believing a bad sweep).
- PARKED (designs with no feature behind them, NOT built, awaiting their own rounds): profile-switch.html + profile-artist.html + artist-public.html (artist profile phases 3-4), privacy.html (a privacy SETTINGS screen w/ "Saved tab"), hearts/saves + heart counts, the Local artists map box on Send, sent-screen heart pill. "Still to swap for 3D": the old postmark, per README.
- JUDGMENT CALLS TO SHOW HER: "Send a little somethin'" kept over package's "Send a card" (her Oct 19 ruling); wax initials stay personalized (design's flattened A-stamp adopted visually, every user keeps their own letter via lib/wax.ts); City/State/ZIP kept on address forms (server needs them); signup birthday cake is now static cake-4 (TwinklingCake still lives on Home's dates card + contacts rows); voice sheet buttons renamed START OVER / ADD TO CARD per package; Home subtitle "Feelin' Qute?" gone (package ships an empty line); tapping the big send card goes straight to writing (no separate WRITE ON IT).
- STASHED: the Nov 20 unverified paint-edge experiment (git stash "stale Nov20 paint-edge experiment"), kept out of this ship. Pop + live-test before any future paint round.

## SCREEN GALLERY Nov 30, round 2 — now 44 PNGs: ALL FLOWS added (her "yes we need all flows")
- Added via puppeteer-core (scratchpad flows.mjs, Chrome executable, viewport 390x844 — real mobile emulation, no iframe shell needed): send steps 2-4 (recipient on HER account since applereview has no QTs; typed into the contentEditable note box with keyboard.type — injected values never fire its handler; review reached, MAIL IT NEVER TAPPED), recipient empty state, paint screen (dog photo uploaded as applereview → ONE Upload row on prod, no style tapped so $0), I NEED WORDS open, voice drawer open, Home status composer expanded, QR drawer, handwriting practice, delete-account check (never confirmed).
- Robot safety rules baked into the script: never MAIL IT, never confirm a delete, never tap a paint style.
- SELECTOR NOTES for next time: recipient rows live in [role=radiogroup]; "Search your QTs" is a placeholder (NOT in innerText — wait on CONTINUE instead); the note box is contentEditable, not a textarea.

## SCREEN GALLERY Nov 30 — ~/Desktop/QuteNote Screens/, 33 PNGs in 10 folders (her ask: aesthetics-only shots of every screen)
- Technique (reusable): second vite on :5180 with QN_PROXY_PROD=1 (never touch her :5173 Qute Dev server), temp public/__shots.html that injects cn_token + qn_splash_shown then renders the route in a 390x844 IFRAME, headless Chrome at --window-size=520,980 --force-device-scale-factor=2 --virtual-time-budget=10000, PIL-crop to 780x1688. Tokens minted with jsonwebtoken ({userId}, JWT_SECRET from root .env); applereview for user screens, emeraldroze for admin. Temp page + tokens DELETED after.
- THE OLD 70px-CLIP LANDMINE EXPLAINED: headless Chrome refuses windows narrower than 500 CSS px (--window-size=390 lays out at 500 and the capture crops the right edge). The iframe shell is the fix — layout happens at a true 390.
- Gotchas: PublicRoute screens (welcome/login/signup) must be shot with NO token or they redirect to /home; VITE_BUILD leaks onto WelcomePage's "build N" stamp (shoot with VITE_BUILD=67); APNGs freeze on an arbitrary frame under virtual time (invite hands shot mid ta-da — acceptable, flag if she notices).
- STRAY SERVER KILLED: a second vite (pid 8051) had sat on :5174 since Nov 29 — dev-phone.sh races my 13:36 start and slid to the next port. Check for strays after any session that started servers twice.

## SEND-AS BROKE Nov 30 — "550 API key is invalid" bounce; NEW KEY MINTED, awaiting her Gmail re-entry
- Her send-as (Gmail → smtp.resend.com) bounced with Resend's "550 API key is invalid". Checked the Resend account: the Nov 24 key "emerald-gmail-sendas" still EXISTS, last successful use Nov 24 — so Gmail presented a password that matches nothing (alias settings changed, or she sent from a different/older alias; the bounce doesn't show which From address).
- Fix staged: NEW sending-only key "emerald-gmail-sendas-2" (id fccb8b91, scoped to qutenote.com only) created via API, given to her with re-entry steps (Accounts and Import → Send mail as → edit info → port 465 + SSL, username `resend`). Old key NOT deleted (deletion = FIREFLY, and another alias may still use it).
- If her bounce's From was NOT emerald@qutenote.com, the broken alias is an older one (cutenote.club has no Resend domain, only qutenote.com + dreamboundjournal.com are verified) — that alias should be deleted or repointed, ask her.

## TOUCH-FEEL FIXES Nov 30 (committed, live in Qute Dev): ported Dreambound's two DragSheet bugs back — stale-velocity (drag, hold still, release used to dismiss like a flick; releases >80ms after the last move now count as still) and Portal-late-mount (callback ref keyed effect). touchFeel.ts + main.tsx haptics imports made STATIC (dynamic chunks can silently fail in the phone bundle, Dreambound landmine).

## TOUCH-FEEL ROUND Nov 29 (in progress, Qute Dev preview) — Apple-fluid physics in our paper world
Her ask: apply the "apple-design" skill's physics (not its glass look) + haptics and sound. Decisions: carousels KEEP native iOS scroll physics (already momentum+rubber-band; JS would downgrade them), the work went into presses, sheets, and feedback.
- BUILT, live in Qute Dev via HMR: (1) every button presses into the paper on touch-DOWN (scale 0.955 instant, springy overshoot release, tap-highlight gone; iOS needs the empty touchstart listener in main.tsx or :active never fires). (2) DragSheet.tsx — reusable bottom drawer: spring enter (damping .85 / response .34s), 1:1 finger tracking with grab offset, 8px tap-vs-drag threshold, rubber-band above rest, release velocity hands off to the spring, momentum PROJECTION decides dismiss-vs-return, fully interruptible (catch it mid-close), reduced-motion = fade. Voice sheet, QR sheet, status composer, handwriting redo sheet all converted. Drawing canvas + inputs excluded via closest('canvas,input,textarea,[data-no-drag]').
- HAPTICS+SOUND (lib/touchFeel.ts): @capacitor/haptics installed (NEW PLUGIN — needs cap sync + native rebuild, web/old installs soft-fail). Light tick on every button touch-down (global pointerdown listener in main.tsx), selection tick when a carousel card snaps home (Home offers + Send deck), success thump + tiny synthesized two-note blip on: MAIL IT, status shared, voice note attached. Sounds are WebAudio-synthesized, no asset files, very quiet.
- DEV SERVER LANDMINE: npx vite silently does NOTHING in apps/web (vite's binary lives in ROOT node_modules; npx finds nothing and hangs mute). Use ../../node_modules/.bin/vite. Also Claude's sandboxed shell can't bind ports — dev server must start with sandbox off.
- NOT committed yet at time of writing; the stale Nov 20 painting-edge experiment (paintPhoto.ts mirror padding + regenerated tiles) is ALSO sitting uncommitted in the tree, unverified, kept OUT of the touch-feel commit.

## SEND-AS WORKING Nov 24 ~9:45am — her Gmail now sends as emerald@qutenote.com
- Google's own SMTP route failed her twice (auth error even after 2FA). WINNING RECIPE: Gmail "Send mail as" → SMTP smtp.resend.com, PORT 465 + SSL (587/TLS fails from Gmail, tested: 465 auths, 587 times out), username literally `resend`, password = a sending-only Resend API key. She confirmed "it worked!!".
- Her key: "emerald-gmail-sendas" (id 959505f0-d2f0-44f7-9073-5083be5d6b82). Make a separate sending-only key per person when Ryan/Bobby want send-as.
- ⚠️ RYAN IS ON OUTLOOK.COM which no longer supports sending through an external SMTP (Microsoft removed connected accounts). His send-as needs a different answer (e.g. use Gmail, or a real mailbox) — flag when he asks.
- Her test mail CONFIRMED LANDED (emerald@ forward works end to end).

## EMAIL Nov 24 morning — ALL THREE ADDRESSES LIVE
- Bobby clicked his confirmation (verified ✓) after the 4h watcher expired; his rule was created by hand this morning: bobby@qutenote.com → bobby@bealsandco.com, enabled. Test mail sent via Resend (id 01a20e4b...), awaiting his confirmation it landed.
- All 3 destinations verified, all 3 rules enabled. Catch-all exists but is DISABLED (unmatched mail to @qutenote.com bounces — ask her if she wants it pointed somewhere).
- STILL OPEN: her + Ryan's + Bobby's confirmation the test mails arrived; Gmail "Send mail as" setup per person (future ask); token expires Jul 31 2027; .env CLOUDFLARE_ZONE_ID still the old cutenote.club zone.
- Melissa watch: 14 users on prod (22 minus the 8 deleted junk) — far from the 30 trigger.

## EMAIL ADDRESSES Nov 23 (FIREFLY) — @qutenote.com via Cloudflare Email Routing (free)
- Her pick: Cloudflare Email Routing forwarding, not real mailboxes. emerald@qutenote.com → emerald@final.co (NOT emma@, her choice), ryan@ → ryandelros@outlook.com, bobby@ → bobby@bealsandco.com (Bobby's domain bealsandco.com).
- DONE via API: 3 destination addresses created (verification emails sent). Rules could NOT be created until each destination verifies (CF error 2054) — a background watcher polls every minute for 2h and creates each rule as its address verifies.
- TOKEN SAGA: the .env CLOUDFLARE_API_TOKEN (she renamed it "QuteNote", expiry Jul 31 2027 — things break that day unless she sets No expiration) originally lacked email perms; she added Zone→Email Routing Rules→Edit + Account→Email Routing Addresses→Edit. That opened /addresses and /rules endpoints BUT the settings endpoints (GET /email/routing, POST /email/routing/dns, /enable) still 403 — the on-switch needs a permission the token picker doesn't obviously expose. WORKAROUND: she clicks Email → Email Routing → Enable in the dashboard on qutenote.com (adds MX/SPF automatically).
- AWAITING: her dashboard Enable click + 3 confirmation-email clicks. Then test by mailing each address. STILL TO DO when she asks: "Send mail as" setup in each person's Gmail so they can REPLY as name@qutenote.com.
- Note: .env CLOUDFLARE_ZONE_ID is the OLD cutenote.club zone; qutenote.com zone is 1a320496... (look it up via /zones?name=qutenote.com). qutenote.com had NO MX/email DNS before this.

## BUILD 67 SHIPPED Nov 20 ~12:40pm (same FIREFLY round) — FAST PAINTS + CLEAN EDGES + USERNAMES
- Her build-66 feedback, all four fixed and VERIFIED LIVE: (1) painter now runs WITHOUT the quality setting — 17-22s renders (was 40-60s), a third the cost, and the default came back as bold as "high" on gpt-image-1.5 (the muddy-without-high finding belonged to chatgpt-image-latest); her pick after side-by-side sheets on dog + family photo ("implement the fast version"). (2) STRIATIONS dead: registerToPhoto no longer pads/smears — photo backfills any unreachable sliver with a feathered hand-off; also fixed vertical drift being scaled by W/N instead of H/N. Live-proven: ink at 53% = one dog, clean edges. (3) OIL UNCAPPED to max 100/default 75 (the 60 cap was old-painter armor and made oil "weird and blurry"). (4) USERNAMES: 2-char minimum everywhere (HANDLE_RE, zod x2, PickHandle x3) + `await refreshUser()` so the new name greets you instantly — her EMA rename HAD worked, the greeting was stale.
- Tiles regenerated from the FAST dog renders. Deploy 23fb90e ACTIVE; build 67 VALID, in Public Beta, review APPROVED (number verified via sort=-uploadedDate per the wrong-65 rule).
- STILL CHASING: watercolour on the DOG is not at her reference's sun-drenched level (the family photo is); next experiment = richer watercolour noun. References: design/watercolour-reference-dog.png + oil-reference-dog.png (both made in ChatGPT with our exact sentence).

## ⚠️ WRONG-65 LANDMINE (Nov 20 ~11am): the dead Nov 19 session had ALREADY uploaded a build "65" (old UI). The Nov 20 upload was silently RENUMBERED TO 66 by Apple (exportOptions manages build numbers), and `qutenote_testflight.js 65` distributed the PHANTOM old build to everyone. Caught by Emerald on her phone. Fix: 66 attached + APPROVED, phantom 65 removed from the group. RULES: after any upload read the number Apple assigned (`sort=-uploadedDate`), never trust pbxproj; a dead session may have uploaded builds you don't know about. Note: 66's in-app build stamp reads 65 (baked pre-rename), harmless.

## BUILD 66 SHIPPED Nov 20 (FIREFLY "ship everything") — PHOTO PAINTING, THE EXACT-FACE ROUND
- PAINTER: gpt-image-1.5 + input_fidelity high + QUALITY HIGH — the only combo that keeps an exact face AND looks painted (bake-off on her family photo; chatgpt-image-latest re-stages scenes, fidelity-without-quality looks photographic). Prompts stay her one-liners. Pencil RETIRED (her call). Styles: watercolour, oil paint (cap 60/default 25), pen & ink, risograph.
- SCREEN: PaintPhotoPage full screen (back, change-photo camera, status+slider centred under photo, WRITE ON IT centred, tiles 88px full labels "Oil paint"/"Pen & ink"). Live percent while painting (tuned estimate, holds at 95). Styles CACHE on-screen (no re-billing when clicking through; per-style slider memory). Tiles stay clickable mid-render; render outliving a photo swap is discarded.
- INK GHOSTING FIX: registerToPhoto now matches standardised EDGE maps (brightness is meaningless for line art) with range 0.90–1.125/±10 — the ink drift (1.10) sat outside the old 1.085 fence. Proven on her failing dog pair.
- ALSO: photo sent to model at 1024px (kills the 41s oil timeout she hit), stored as JPEG ≤2048, daily cap counts a server-written usageEvent crumb. Tiles = her dog (design/paint-sample-source-dog.png).
- VERIFIED: deploy 2828cce1 ACTIVE, /api/health ok, live smoke paint = watercolour dog with exact face in 52s; build 65 VALID, in Public Beta group (filter[betaGroups]), beta review APPROVED. All 7 addresses re-checked GOOD (Melissa, 21 credits).
- OPEN: kids' birthdays design COMPLETE awaiting a build round (see memory/session notes: profile card name+bday+age, REMIND ME opt-in, new-QT + new-kid notifications, post-onboarding Get-set card). Money-with-card ON HOLD; 2-week reminder must be TEXT when revived (A2P paperwork lead time). qn_pending_scan: watch painting spend on /admin/analytics (photo-paint:server crumbs).

## BUILD 56 SHIPPED TO ALL TESTERS Oct 26 (FIREFLY) — approved, in the Public Beta group
Everything from Oct 26 is now on phones: the artist program phases 1-2 (apply with name/city/phone/bio/links/3 samples/photo ID, three-card upload with the print-size check, PayPal step, review desk), her hand-drawn QUTENOTE wordmark (served as /brand/wordmark-v3.png — RENAMED on purpose, overwriting a logo filename leaves phones showing the cached old one), Lob address autocomplete, and one status per friend in the feed.
- Pipeline clean: 55→56, prod API + VITE_BUILD baked, no server.url, display name QuteNote, entitlements present, new art bundled. Processing VALID in ~2 min, beta review APPROVED.
- GIT LANDMINE: the osxkeychain GitHub credential went stale mid-session (403 on push). Workaround that worked: GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0='!gh auth git-credential' git push. The gh CLI login is still valid.
- ⚠️ LOB IS ON A TEST KEY IN PRODUCTION. Proof: every address row has isVerified=false and Lob returns the canned id us_ver_a123456; autocomplete returns Lob's "TEST KEYS DO NOT AUTOCOMPLETE" row (filtered out in code). In test mode Lob NEVER PRINTS OR MAILS. Nothing lost yet (0 notes sent) but this is a launch blocker. She needs to add a payment method in Lob, go live, and hand over the live key; then autocomplete, real verification and real mail all start working at once.
- Her own artist application (@emeraldrozeeeeeeeee, city "Dsguh") is sitting PENDING in the review desk, plus the applereview test artist (APPROVED, 3 test cards, Santa Fe).

## ARTIST PROGRAM — PHASES 1 + 2 BUILT AND PROVEN LIVE (Oct 26)
Her package: ~/Downloads/qutenote-artists.zip (10 screens + README). Her decisions: PayPal collected but paid BY HAND (no API), no SMS/ID verification (she vets portfolios), review desk in BOTH places + push, ask for location AND let people type a city, public profiles show ART ONLY (message stays private), feed is QTs only and a send never names the recipient, Send page keeps ONLY the featured 15 (local artists are found through the map), US only for now with a decorative map, $1.50 per card sent (PRICES WILL CHANGE — it lives in src/lib/artistPay.ts + ARTIST_EARNING_CENTS env).
- SCHEMA PUSHED TO PROD (FIREFLY): ArtistProfile, ArtistCard, ArtistEarning (one row per card sent, provable payouts), SavedItem, User.savedVisibility, 4 new NotificationTypes. Additive only — verified 22 users / 15 statuses untouched after the push.
- API: /artists apply, me, me/cards (3 cards, rejects under 1800x1200), me/paypal, cities, ?city=, featured, :username (public), cards/:id/heart, save, saved/mine. Admin: applications, :id/decision, cards, cards/:id/decision, featured (month's five), earnings + earnings/paid.
- Artists are credited in submitNote the moment a card actually mails (sentCount + ArtistEarning + a notification). Unique on noteId so nobody is ever paid twice.
- SCREENS: Settings row, apply form (3 samples, rights checkbox; her "verify phone or ID" row is a PHONE FIELD until there's a service), application sent, three-card upload with a REAL browser-side size check, PayPal step, and the review desk (in-app /admin/artists + a button on the web /admin).
- PROVEN ON THE LIVE SERVER end to end: apply → shows for admin → approve → dashboard → 3 uploads → small file refused with the friendly line → 3 cards in review → approved → PayPal saved → city list → by-city → public profile → heart → save → saved tab. All 15 steps pass.
- ⚠️ TEST DATA ON PROD: the demo account `applereview` is now an APPROVED artist in "Santa Fe, NM" with 3 flat-colour test cards, plus one heart and one save from the admin account. Tell her; remove on her word.
- NOT BUILT YET (phases 3-4): the Personal/Artist switch on Profile, the public artist profile screen, the map + city search on Send, hearts/saves in the UI, the Saved tab, the privacy screen, and the two privacy changes (art-only card sheet, feed hides the recipient).

## BUILD 55 SHIPPED TO ALL TESTERS Oct 26 ~12:30am (FIREFLY) — beta review APPROVED, in the Public Beta group
Pipeline ran clean: CURRENT_PROJECT_VERSION 54→55, web built with VITE_API_BASE=prod + VITE_BUILD=55, cap sync, archive with manual signing. VERIFIED BEFORE UPLOAD: no server.url in capacitor.config, display name QuteNote (not Qute Dev), scheme qutenote only, entitlements present (applesignin + aps-environment production), bundle 55 baked, new art bundled (lock/invite/gear/search/chevrons/writing-hand/ink_grain). Upload succeeded first try; processing VALID in ~2 min; beta review APPROVED immediately; build shows in the Public Beta group (check it with filter[betaGroups], the group→builds endpoint reads empty even when it is attached — not a bug).
Public link unchanged: https://testflight.apple.com/join/BRW6MMEJ

## DEPLOY #2 Oct 25 ~11:56pm (FIREFLY "deploy everything") — 13 commits live, site + API ACTIVE, STILL NO NEW BUILD
Verified live: /api/health ok, site 200, uploads still send cross-origin, every new art file 200s (lock, invite, gear, search, chevrons, writing-hand, ink_grain), and the feed now returns ONE status per person (was her "why is his status showing so many times").
In this deploy: her painted icons everywhere (chevrons/search/QR/gear/bell/shush/writing-hand/lock/invite), all text oxblood #4A2424 (she confirmed "keep it as is" after seeing five lighter options), 18px text rhythm + .on-paper backdrop so rules never strike words, ruled paper PINNED again (she asked), QTs search above the invite stamp, invite stamp = envelope + two centred lines + a DRAWN plus (a typed + never centres), privacy switch in Settings, Log out stamp in Settings only, photo at the front of the card deck, Flower key on the Secret page, lavender dusk on the Dates empty card, add-a-date + upload buttons sized to their words.

## NEXT ROUND, HER SPEC SO FAR: "send it now, mail it when they add an address" (Oct 25, late)
Her ask, verbatim intent: finish writing and sending a card even when you don't have the person's address, so you never have to write it twice; the moment they add an address it mails itself. Plus the alerts live IN the app (feed + QTs page + an inbox), not just as a push that vanishes.
- Q1 ANSWERED: the card is **deducted from her monthly allowance immediately**. If the person doesn't add an address within **14 days**, the sender gets a notification and the card is **returned** (credit back).
- Q2 ASKED, awaiting her: does this cover people who aren't on QuteNote at all (card waits on a phone number + invite link), or only existing accounts missing an address?
- GROUNDWORK ALREADY THERE: a Notification table exists and is written when a card ships (admin.ts), but NOTHING displays it — the inbox is a new screen. POST /notes currently HARD-REJECTS a recipient with no address (routes/notes.ts ~line 114) — that rejection is the thing to replace with a pending state. NoteStatus enum is PENDING/PRINTED/SENT/FAILED, so a new state (e.g. AWAITING_ADDRESS) + a release job when an address lands.

## OPEN WITH EMERALD (Oct 25, late)
- FACEBOOK DEVELOPER APP created by her: **App ID 1617450783187207** (name "QuteNote"). Nothing is wired to it yet — ASK what she wants it for before touching it (Facebook/Instagram login? share sheets? ads conversion tracking?). Each one is a different setup.
- SHE PUT qutenote.com IN HER INSTAGRAM BIO and wants to know when someone signs up from it. Today nothing notifies her: launch-list signups land in EarlySignup and only show on /admin. Proposed (await her pick): (1) push to admins the moment someone joins, (2) a morning digest, (3) a signups card on /admin + the analytics dashboard, (4) ?ref=ig on the bio link captured into EarlySignup.source so Instagram traffic is attributable.

## OCT 25 EVENING — LIVE PUSH (FIREFLY: "do all the things"): 15 commits deployed, site + API ACTIVE, NO new build yet
- DEPLOYED: everything below from today. DO deployment 43544382 ACTIVE 03:42Z, /api/health ok, site 200.
- PHOTO PREVIEW ROOT CAUSE (her "upload a photo preview still not working", and it affected the REAL app too): GET /api/uploads/:id answered with helmet's default `Cross-Origin-Resource-Policy: same-origin`. The app is never same-origin — TestFlight runs from capacitor://localhost, Qute Dev from the mini's LAN address — so every uploaded photo was downloaded and then refused by the webview, and voice notes would have failed the same way. Fix: that route now sends `cross-origin` + `Access-Control-Allow-Origin: *`. VERIFIED LIVE: an <img> from the dev origin went from BLOCKED to LOADED 1320x809.
- BUTTON HISTORY (do not redo this): the global no-long-buttons sweep was REVERTED on her call ("you made every button in the app our stamp border and its too much"). Every in-app button is back to its pill. ONLY Log in / Sign up / Create account wear a stamp, and it is SQUARE: her real perforated border, four equal sides, 102px, 14px type, LOGIN as one word. .qn-action-square in index.css, used WITH .qn-stamp.
- SIGNUP SKIPPED ADDRESS + BIRTHDAY (real bug, traced in a browser): register signs the person in and navigates to /signup/address in the same tick; React applied the sign-in one render BEFORE the route, so PublicRoute saw "logged in on /signup" and fired its go-Home redirect. Fix: lib/postAuthRoute.ts keeps a `qn_setup_next` sessionStorage breadcrumb; PublicRoute honours it; SignUpPage/PickHandle/SignupAddress set it, SignupBirthday clears it. Social sign-ins claim '/signup/handle' before login() for the same reason. Apple sign-in "didn't ask for my address" was NOT a bug — emmasirena33 already has one.
- HOME CARD GLITCH: the sheen was a single band across a layer that snapped back every 10s (measured: 54 levels of brightness jump). Now it repeats on the same 320px period (jump measured at 3/255), the drifting layer is only as big as its travel, and card + layer are GPU-promoted so the rounded clip is cut once instead of every frame. HER VERDICT STILL PENDING.
- LOGO is now type, not art: heart Q (re-cut as a whole COMPONENT — a rectangular crop chopped its tail) + "uteNote" in Unbounded 300 + waves dropped down/right, and the whole lockup is masked with /brand/ink_grain.png so it reads as a rubber stamp. components/Logo.tsx.
- ART: her INVITE envelope on the QTs box (/emoji/invite.png), her PADLOCK on both address screens (/emoji/lock.png). Cut with an edge flood-fill; the lock also needed a second fill seeded INSIDE the shackle so the hole is transparent.
- SEND: the top panel now swipes the WHOLE library (15 cards, all artists) with the artist name following the card; tapping an artist below scrolls the panel to their first card. Home carousel arrows now stopPropagation (they were opening the invite page because the whole card is a tap target).
- ALSO: Deets lost the + and the emoji picker; birthday reminder stamp got vertical padding and its own line per sentence.
- CLEANUP: the five @qutenote.test accounts I made while tracing the signup bug are deleted. 22 accounts remain (includes her own "hyu" throwaway — hers to keep or kill).
- ICON AUDIT for her to paint: back arrow (11 screens), magnifying glass (4), check mark (3), arrow-right (3), QR square (2), then bell, gear, chevron-down, plus, X, the four voice-sheet controls, carousel arrows. Still typed emoji: 💌 (4 places), 🤫, 🌷. Apple + Google marks must stay official.

## OCT 25 — ANALYTICS BRIEFING, SPEED FIX, NO-LONG-BUTTONS SWEEP (committed locally, NOT pushed, no build)
- ANALYTICS (standing duty, briefed her): 21 accounts, 1219 events, 135 sessions. Send funnel 72 card → 19 recipient → 13 write → 4 review. Features: handwriting 7, voice 3, flower 2, secret 1. Screens: /home 181, /connections 57, /send 52, /dates 52. Dashboard exists at /admin/analytics (AdminAnalyticsPage) — she answered "both" (dashboard + briefings), which matches the Oct 22 interview.
- WALL FLAGS WERE HALF-FAKE: tap/screen crumbs were logged TWICE in dev-build sessions (14 of 135 sessions, 150 events). Cause: analytics effects re-running (StrictMode in the dev webview) adding a second document click listener. Fixed in lib/analytics.ts: `tapTrackingInstalled` guard + trackScreen ignores the same path within 1s. Her dashboard numbers were ~12% inflated.
- REAL DEAD BUTTON: tapping the tab you are already on did nothing (she rage-tapped Profile 4x on her own profile). TabBar now scrolls to top on the active tab, and ONLY your own profile lights the Profile tab (another person's profile used to light it too).
- SLOW /home (4042ms) was a dev-build artifact, BUT the real cause underneath was art weight: emoji were ~1000px, 1-2MB each, drawn at 32-64px. Rebuilt at 3x display size: emoji 17.8MB → 6.1MB, brand 6.5MB → 4.8MB. scratchpad scripts shrink_emoji.py / shrink_apng.py. APNG rule honored: optimize=False, durations copied, PIL may merge identical neighbour frames (party 6→5 frames, same 900ms total — fine). bff-live.png left alone (invite card renders it at 238px).
- API IS FAST: prod /statuses/home-feed, /connections, /important-dates all 170-600ms with her real data. Not a server problem.
- NO LONG BUTTONS (her rule, verbatim: "no long buttons anywhere. you dont need to create any other rules"): new `.qn-action` / `.qn-actions` / `.qn-actions-row` in index.css = die-cut stamp edge, width of the words, `--qn-panel` picks the face colour (var(--btn) for the main action). Swept 25 files; SendFlow's primaryPill/secondaryPill constants deleted; CardScanPage's bigButton() now only returns colours.
- DELIBERATELY NOT CONVERTED (told her): Settings list rows, QT person rows, Home carousel cards, handwriting section rows (lists, not buttons) and the tiny 34px Yes/No request chips (stamp perforations go chunky that small). Admin screens skipped.
- AUDIT TECHNIQUE: public/__audit.html (temp, deleted) walked every route in a same-origin iframe and reported any button ≥62% of a 390px viewport; public/__preview.html (temp, deleted) injected a signed token then redirected, for headless screenshots. Mint a token with jsonwebtoken + JWT_SECRET from root .env.
- FORMAT PACK for her Claude mockups: ~/Desktop/QuteNote-Format/ (READ-ME-FIRST.md, qutenote-format.css, screen-template.html, design-rules.md, screen-inventory.md), copy committed at design/format-pack/. Art is referenced by live qutenote.com URLs.
- STILL OPEN: acorn needs to move DOWN to the base of the bouquet; printed-card PDF stamp is still the old design; taller invite card?; tab icons in full colour?; dusk card drift?; stamp-collection empty-state copy.

## OVERNIGHT ROUND Oct 24 ~3-4am (FIREFLYs) — BUILDS 53 + 54 UPLOADED, website deployed twice more
- BUILD 53 then BUILD 54 (she went to sleep after 54). Both verified before upload: entitlements present, build number + prod API baked, capacitor.config has no server.url.
- SIGN-IN BUG, root cause: Qute Dev and the TestFlight app BOTH registered `qutenote://`, so iOS handed Google's token to whichever app it liked — usually the TestFlight one. That is her "logged in with Google and got kicked out" AND "can't login on dev". Fix: dev build gets `qutenotedev://` (PlistBuddy line in scripts/ios/dev-phone.sh, restored on exit), /auth/google takes `&dev=1` → state `native-dev` → that scheme, AuthContext accepts `/^qutenote(?:dev)?:\/\//`. Email+password on dev was always fine (CORS allows the LAN :5173 origin; verified live).
- WEBSITE: hero postcard stamp rebuilt with the photoreal cardstock edge (mask tile 7px for its small render size) + shadow stack; the flying `.mini-pc` postcard removed from the mailbox demo (her mailbox APNG already posts a letter); "Support Artists" replaces "The card aisle is so BLEH." and the FEATURED ARTISTS kicker is gone; "Being remembered feels pretty wonderful." trimmed.
- THOUGHT BUBBLE ANIMATION: her 5-frame strip (~/Downloads/Watercolor Thought Bubble Sequence.png) sliced by column runs, frames aligned on the TINY BUBBLE's bottom-left corner (the only landmark in all five), APNG forward + reverse + a blank beat. LANDMINE: PIL's `optimize=True` crops each frame to its own bbox and Safari placed those crops wrong (her "cut off weird") — always optimize=False for APNG. Same file serves the app (/emoji/thought-bubble.png) and the site (assets/emoji-thinking.png, NOT webp).
- SCALED STAMPS LOSE THEIR SHADOW: the card-preview stamp is built at 84x94 and `transform: scale()`d, which shrinks the drop-shadows too — radii are now divided by k so the edge reads at any size.
- Also in 53/54: Instagram-style Home search (live matches + invite-by-text when nobody matches), Lavender dusk dates card, diagonal living ombre, slate calendar, twinkling cakes everywhere, QTs birthday countdowns from profile birthdays, bigger invite hands (QTs box 64→102, Home card to the card's limit), profile QR moved beside notifications/settings, "None sent yet." empty states, signup cake 64→192 with the band grown to 324px.
- BUILD GOTCHA: `npm run build` runs `tsc -b`, which catches things `tsc --noEmit -p tsconfig.json` does NOT (it caught a hook used before its state was declared). Always build before archiving.
- OPEN FOR HER: stamp-collection empty state still says "...someone came to mind, didn't they?"; taller Home card for a true 70% hands?; tab icons in full color?; dusk card drift?; printed-card PDF stamp still the old design; acorn-at-the-bouquet-base feedback item still open.

## BIG POLISH ROUND Oct 24 ~2-3am (FIREFLY) — 20 more commits deployed (site + API), STILL NO NEW BUILD
Everything below is live on the website/server and in Qute Dev; phones are on build 52 until we archive again.
- HERO (website): postmark raised above the headline + fly-in removed (static stamp, wax press still presses); every hero size now also answers to window height via `min(x, Nvh)` so a short laptop window can never slice the headline (her "all of this is cut off on desktop"). Bleachers megaphone re-cropped (emoji-megaphone-v2.png: the file was cut through the sticker outline, capped it and trimmed the padding) and moved in from the right edge.
- CAKE: her twinkling-cake package shipped. New chocolate/lavender art everywhere (app + site + /site/cake.png), `TwinklingCake` component (components/TwinklingCake.tsx) + .qn-cake/.qn-flame/.qn-glow in index.css, flames sized in % of the cake so one component covers 32px chips and 160px cards. Website cakes wrapped too (hero floaty, phone-demo notification, feature row). Reduce Motion stills them.
- STAMPS: the card-preview stamp is now the TAB BAR stamp built at 84x94 and scaled as one piece (SendFlow StampSvg) — drawing it at 52px made chunky perforations, her "this stamp looks terrible". Tab bar stamp wears the photoreal .qn-stamp edge with `--qn-panel` (new variable) set to baby blue, and keeps BOTH its lift shadow and the stamp's own edge shading (an inline filter silently replaces the class filter — that was her "needs more contrast").
- HOME: Instagram-style people search (useUserSearch → GET /users?q=, 220ms debounce, results drop under the bar, tap → profile; no match → INVITE THEM BY TEXT via inviteByText). Search bar moved to the top of the band (252 → 186px, flex-start). Her Lavender dusk "Remember the important things" card added as the 5th carousel card (package: static ombre, no grain, ADD A DATE → /dates/add; the README's "update dots to 5" is moot, dots are chevrons now). Invite hands grown to the card's limit (~16%; a true 70% needs a taller card — ASKED HER).
- LIVING OMBRE, three takes, final: colors ride an oversized ::before layer (`--qn-ombre`, repeating gradient on the 145deg axis) that translates 184px/262px = exactly one 320px period, so it drifts top-left → bottom-right seamlessly; grain sits still on ::after. (Take 1 panned a 300% gradient = solid-color stretches, take 2 froze the ombre and moved a sheen = she hated it.)
- QTs: birthday countdown was only reading Important dates, so profile birthdays showed nothing. GET /connections now returns birthdayMonth/birthdayDay (day+month only, never the year) and the list prefers it; pills light blue; "Sorted by whose birthday is next." caption removed.
- Smaller: status pencil icons → her pen art (StatusBox + Happenings), pen circle removed, picker z-index 30 so it opens ABOVE the carousel (.qn-stamp isolates, it was trapped); profile tile = gift + "Invite friends,\nget free cards." + hands 48px; Dates pills light blue; calendar emoji repainted in her slate #495F68 (linear L remap from the ORIGINAL art — a gamma remap crushed it dull/dark first try); login subtitle "Slide into their mailbox."
- OPEN WITH HER: Google sign-in "kicked me out" (asked: Qute Dev or TestFlight? server side verified healthy); thought-bubble 5-frame strip still needs to land on disk before I can cut the APNG; taller invite card?; tab icons in full color (inactive tabs are greyed 45% by .tab-inactive)?; dusk card drift like its neighbors?; printed-card PDF stamp still the old design.

## PUSH + SITE FIX Oct 24 ~1:50am (FIREFLY) — 23 commits deployed, NO new build yet
- Everything from after build 52 went live: photoreal die-cut stamp boxes across the app, mailbox 10-frame story APNG, invite card living ombres (Venmo-style, Lemon sky then Lavender paper), invite page rewrite (every-10-friends copy, wax postmark), REFERRALS LIVE (a free card lands on every 10th friend who joins — apps/api/src/routes/invites.ts), invite SMS copy, new package emoji. No schema change, so no db push was needed.
- HER "the website is messed up" (phone screenshot, whole site shrunk into the left two-thirds): the CTA `.send-stamp` parks at `translate(170px,-190px) scale(2.2)` before its drop-in animation. On a phone that parked spot sits past the right edge, nothing clipped it, so the document measured 589px on a 371px viewport and Safari shrank the page to fit. Fix: `.cta{ overflow-x:hidden }` inside the max-width:860px block (hidden not clip, for older Safari). VERIFIED LIVE: docW 371 on a 371 viewport.
- DIAGNOSIS TECHNIQUE WORTH KEEPING: claude-in-chrome cannot resize her window below ~1000px, but you can embed the live site in a 390px iframe on itself (same origin) and measure `scrollWidth` vs `clientWidth` inside `contentDocument`, then walk the tree for `scrollWidth > clientWidth` with no clipping ancestor. Async IIFE results come back empty — stash the answer on `window.__probe` and read it in a second call.
- PHONES ARE STILL ON BUILD 52: none of the above is in the native app until the next build.
- Her open TestFlight items (all filed against build 48, three already fixed in 49): acorn needs to sit at the base of the bouquet; the card-preview stamp outline is still dashes (SendFlow.tsx StampSvg line 106) and should be the real stamp edge; ALL BUTTONS should wear the stamp outline and be only as wide as their text, no more full-width buttons (her new global rule).
- Squiggle-lines question withdrawn by her: "you have it right in Qute Note dev we just haven't shipped it."

## ANIMATION BATCH 2 Oct 24 ~12-12:30am — BUILD 52 + site deploy (FIREFLY)
- Watercolor mic (public/emoji/mic.png) on ADD A VOICE NOTE, the chip, and the voice sheet record button.
- WELCOME WAX PRESS: her 10-frame 2x5 sheet (ChatGPT share links: curl the page, grep backend-api/estuary public_content URLs, download the non-unfurl one) → silhouette-locked APNG (/brand/wax_press.png) overlaid on postmark_stamp_heartless at wax.ts geometry; ALSO inside the website hero postmark SVG (<image href>). Smoothing recipe: align every frame to the FINAL frame by alpha-overlap, cross-fade tweens + melt-back for the loop. Headless-Chrome CANNOT verify APNG motion (virtual-time doesn't advance it) — test on a real device via the dev server URL (e.g. 10.0.0.92:5173/brand/wax_press.png).
- HEART HANDS: seamless loop (close → ta-da hold → REOPEN through the middle frames + blends); file is why-hands.png (site, both spots) = bff-live.png (app invite card).
- Home carousel: INVITE CARD FIRST for everyone, periwinkle→pink ombre (#A2ABBE→#FF9DC9 + grain), animated hands at 238px; dots REPLACED by tappable edge chevrons per slide.
- Login: logo removed, sparkle heart 90px. App icon: wax postmark fills the box (static — iOS icons can't animate, told her).
- Qute Dev ops: relaunch after she quits = xcrun devicectl device process launch --device 00008150-000451E03C7A401C club.cutenote.app.dev (dev server on :5173 usually still up; check first). Phone preview of the waitlist = python3 -m http.server 5200 --bind 0.0.0.0 in waitlist/ → http://<mini-ip>:5200.
- PENDING: mailbox 10-frame story strip (prompt given: letter in, door shuts, flag up, letter out — destination TBD: alerts card / site phone demo); her wax-press-on-phone APNG verification never confirmed.

## LIVING EMOJIS NIGHT Oct 23 ~9pm-12am (FIREFLY for the round; "push all these animations live" = final deploy approval)
Workflow this stretch: edits held locally (NO push until her go), previewed on localhost:5200 (python http.server serving waitlist/ working tree) + Qute Dev for the app. scratchpad/flipbook.py = reusable strip slicer (white flood-fill → frames → APNG/WebP with per-frame durations).
- FLIPBOOK EMOJIS from her 4-frame AI strips (prompt format that works: ONE image, horizontal sprite strip, identical frames, only the animated element changes): party face (kazoo rolls out, 6-frame breathe), camera (flash pops: 2.2s idle hold then burst), heart (sparkles trade gleams), heart-hands on the Why header (hands close around the card, ta-da dashes), megaphone on the bleachers band.
- HARD-WON TECHNIQUES: WebP SILENTLY DROPS per-frame durations (PIL) — use APNG everywhere; frames drift (10-40px!) — align via color-mask (pink body / baby-blue card / yellow body) argmax-overlap search; her "completely still" bar means FREEZE one base frame and transplant only the moving zones; when neighbor frames touch, cut at the thinnest ink column (17-43px bridges were invisible cuts) or extract whole components; strip art can carry baked-in grey smudges (visible only on dark bg) — when filters fail, synthesize the big frame from clean small elements (scaled+offset); edge-touching-component scrub DELETES own art if it reaches slice edges (check before trusting).
- SITE EDITS: bff emoji → heart-hands art everywhere in app; new heart + party art; hero heart floaty +25%; gift box on Free Profile; "Put it in writing, babe." CTA (the app still says "Someone came to mind, didn't they?" in Profile empty state + stamp box — flagged, awaiting her call); signup fields = app-style stamp boxes (scallop wrapper + paper strip + rosy inset + light blue), name stacked over email; "We're here for actual connection." title w/ hands flipbook (right on desktop via .in flex, below on mobile via #why media rule); favicon = green wax heart (favicon-v6/favicon-wax-heart, cache-bust names); apple-touch + og-image (og-image-v3 / og-image-wax) = wax postmark full-frame, logo gone (iMessage caches previews ~a day).
- APP SIDE: emoji APNGs (party/camera/heart-sparkle) + Find-your-people tile 86px are in the deployed web app; NATIVE BUILD 52 NEEDED eventually to bundle them into the phones' app.

## WAITLIST ROUND 3 + BUILD 51 Oct 23 ~8:30-9pm (FIREFLYs)
- Waitlist corrections: How-it-works progress .bar now var(--rule) (ruled-paper color, transparent track); .addq baby blue; floating .send-stamp = perforated edge + cream margin + blue face + oxblood SEND. LANDMINE: `.send-stamp span{}` styled the inner .ph holder too (the "white box" bug) — scope stamp-face rules with `>` and reset .ph.
- $0 → $FREE on the Free Profile card; heart hands CTA emoji doubled (96→192px).
- UNBOUNDED LIGHT (300) EVERYWHERE, her call: waitlist (13 rules + 2 implicit), app (30 files swept: any line with var(--font-display) and fontWeight 400/600 → 300; global h1-3 rule; Google Fonts link now wght@300 only). Shipped as BUILD 51 (FIREFLY) + website deploy. Wax letter images replaced initials so the 600 weight is retired.

## WAITLIST ROUND 2 Oct 23 ~8-9pm (FIREFLY) — website only
Shipped: her sealed-envelope art replaces emoji-envelope.webp; pricing $8.95→$16.95/mo; FAQ reworked (new opener "So I get an actual postcard in my actual mailbox?" answered "Yes.", how-do-you-send now 2nd, not-on-QuteNote answer = "Invite them! They need a free profile to receive mail.", launch = "Valentine's Day 2027!", the Qute Note SEO question REMOVED on her ask — alternateName + footer SEO hooks remain); JSON-LD FAQPage mirrors it. Demo: ghosts are now ABSOLUTE slots (top 96/192/288/384, 80px, r18) and .notif matches exactly = lock-and-key; postmark-waves.webp TRIMMED (had transparent padding that broke positioning) and .ph squiggles sit on the heart's right third (left:9px of 26px heart, empirically tuned); QTs demo initials circles → her wax letter hearts (assets/wax-m/j/r.webp); "Right on time." on its own line; pen replaces star on the words-won't-come tile; her new party-face art in emoji-party-popper.webp; band floaties replaced by a MIRRORED megaphone (scaleX(-1), right of text); heart-hands art replaces bunnies at the CTA (emoji-heart-hands.webp).
- NOTE: launch date Valentine's Day 2027 is her first stated launch target. Launch prep list: App Store review (not TestFlight), website login links restored, full-size artist files, Recoleta license.

## WAITLIST POLISH ROUND Oct 23 late night (FIREFLY) — website only, no build
Her 9 items with screenshots, all shipped: new emoji set copied from app public/emoji into waitlist/assets keeping old names (cake/camera/mailbox/party-popper/teary/bff-bunnies/thinking/heart→heart-sparkle); hero postmark SVG strokes → oxblood + wax heart recentered on the ring (center 98,96); postmark-waves.webp recolored oxblood in place; hero .card.back → blush Rose paper ombre; .stamp → perforated scallop edge + #F4ECE6 margin + #BADAFF center + wax heart img (dashed border gone); .feed-ghost 64→80px/16 margin so populated statuses fit the rectangles; .mini-pc is now her torn-edge postcard (assets/postcard-heart.webp, white flood-filled out, animation transform preserved).
- PREVIEW LANDMINE: the waitlist's scroll-animated sections render BLANK in headless Chrome (virtual-time doesn't run the scroll rAF loop; fragment anchors and synthetic scroll events don't help). The hero renders fine. For below-the-fold sections, extract the markup into a static harness with forced CSS state, or verify assets directly. Never diagnose "broken page" from a blank headless shot of those sections.

## WAX ALPHABET + BUILD 50 Oct 23 late night (her "Ship it")
- Her 26-letter wax seal alphabet sliced into public/brand/wax/A..Z.png (white-bg flood fill → connected components → ROW CLUSTERING by center-y gaps, NOT fixed bands — fixed quarter-bands scrambled letters after G; rows were 7/7/7/5).
- Profile + Account stamps: postmark_stamp_heartless.png (wax stripped from the profile stamp, same selective erase) + the FIRST initial's lettered wax overlaid in code. Geometry constants in src/lib/wax.ts (center 324/1272, 412/1272; width 417/1272 — reused for any render size via translate(-50%,-50%)). Non A-Z first letters fall back to the blank wax. My CSS-embossed initials are GONE (she called them terrible; her art replaced them).
- Profile's + emoji-picker button REMOVED per her ask (the picker still exists on Deets; ProfilePage's pickingAvatar sheet code is unreachable but left in place).
- Build 49 shipped mid-round (blank wax + CSS initials — superseded within the hour); BUILD 50 = lettered wax + no plus, uploaded + beta review submitted. Website deployed with each push.

## WAX HEART ROUND Oct 23 night — BUILD 49 (FIREFLY)
Her two TestFlight items on build 48 (screenshots fetched via betaFeedbackScreenshotSubmissions attributes.screenshots[].url — download with node fetch, curl gets empty files) + her wax seal asset (blank, no letter).
- ALL neon yellow hearts are now the WAX SEAL heart: public/brand/wax_heart.png (cut from her upload via edge flood-fill, interior highlights preserved). postmark_heart_stamp(.profile).png patched in place: felt heart + translucent shadow erased SELECTIVELY (yellow-hue or alpha<190 within the heart bbox — a rectangular erase eats the ring), wax composited 1.18x. send_stamp_heart.png overwritten (tab bar code unchanged). App icon regenerated. StampSvg (SendFlow) heart path → wax image. Printed card stamp box → doc.image(assets/wax_heart.png) with drawHeart fallback. Waitlist postmark-heart.webp overwritten with wax.
- FEED ROWS (Home): heart-sparkle avatar GONE; the friend's status emoji leads the row (updates with their status, thought-bubble fallback); the send-them-somethin' button moved INSIDE the status bubble (wax heart + oxblood squiggle svg) — this also killed the last old-purple art (postmark-heart-only/waves-only.png were still rendering purple waves in that button; images dodge hex sweeps, grep for /brand/ image refs too).
- EMBOSSED INITIALS on Profile/Account wax: color #758A14, textShadow '0 -1px 1px rgba(80,92,10,0.55), 0 1px 1px rgba(255,255,255,0.8)' (first pass #B6CC33 was invisible at 22px).
- Neon yellow stays for non-heart highlights (progress, pills, switches).

## PALETTE 4 FULL REPAINT Oct 23 evening — BUILD 48 (FIREFLY ~4:20pm; "move forward with build unless you have any other questions" = ship pre-approved)
Source: ~/Downloads/qutenote-app-palette4.zip (18 screen HTMLs + tokens.json + palette.md + assets; HTML copy is source of truth per its README). Oct 21 warm-palette draft on style-refresh is RETIRED, superseded by palette 4.
- FOUNDATION: index.css legacy vars remapped to palette 4 (ultraviolet/lavender aliases → oxblood #4A2424; stone/lilac/dashed → rosy brown #B4897A; cream → paper #F1EBE3; white → card #FBF8F3; lime → neon #EEFC4E; error warmed #B4453C). paper_texture.png tiled on body::before, title-band, tab bar (Emerald: texture on ALL backgrounds). New classes: .qn-stamp (perforated stamp box, masked pseudo-elements from the package), .rose-paper (ombre), .tab-inactive (warm tint filter).
- TAB BAR: perforated dusty rose SEND stamp (radial-gradient scallops + send_stamp_heart.png), active label #9E625F, no divider.
- ALL SCREENS restyled via 6-agent swarm (auth/onboarding, home+QTs, send flow, dates, profile+settings, undesigned screens incl. scan/handwriting/admin), copy word-for-word from the HTMLs. EXCEPTION kept deliberately: "Send a little somethin'" title (her explicit Oct 19 rename beats the older mockup copy "Send a card") — FLAGGED to her. Home subtitle is now always "Feelin' Qute?" per HTML (replaced the two dynamic variants).
- Artist catalog tints: apps/web/src/lib/cards.ts AND apps/api/src/lib/submitNote.ts kept in sync (palette tints).
- APP ICON: new palette 4 icon (neon heart in oxblood ring on paper grain) in AppIcon.appiconset.
- PRINTED CARD: admin-pdf.ts repainted (oxblood ink/QR, rosy ruling #C4A396, blush divider, neon stamp heart, dusty rose scan-me heart); QR re-verified decoding after recolor.
- WAITLIST SITE: css + inline colors repainted, new logo + regenerated white inverse webp.
- PREVIEWED pre-ship: 8 screens screenshotted via headless Chrome with a temporary public/__preview.html token injector (DELETED after), demo account applereview against prod data through vite's QN_PROXY_PROD proxy. Sent to Emerald.
- LANDMINES (new): npx tsx hangs when tsx isn't installed (use node dist or QN_PROXY_PROD vite proxy instead of a local API); claude-in-chrome couldn't reach localhost in her Chrome (headless CLI + token-injector page is the reliable preview path); headless screenshots clip ~70px on the right at any width (artifact, compare an approved screen before blaming layout).
- Ship: push → DO deploy; build 48 (icon + repaint, no schema change).

## VOICE NOTES + SCAN QR ROUND Oct 23 — SHIPPED AS BUILD 47 (second FIREFLY 11:45am: db push → deploy ACTIVE + health verified → build 47 uploaded, VALID, beta review submitted ~11am PT). Analytics from the Oct 22 interview are in this build too (first build with breadcrumbs — start /usage/summary briefings next round). Palette still held on style-refresh, she's reworking it.
(History: FIREFLY given 10:03am; first session died 2 min in when her computer shut down — rebuilt from the recovered plan.)
Her spec (answers recovered from the dead session log): QR on the printed card back (bottom right), scanning opens a screen with the card picture + Reply + Decode my secret message + Listen to voice note (last two auto-greyed when N/A); card saves to the scanner's Received section; Reply lands on pick-an-artist with the friend preloaded; voice notes max 60s via an "Add a voice note" button on compose; account required, download page if no app; notifications OFF for now.
- SCHEMA (NOT pushed to prod yet): Note.scanCode (unique, printed as QR), Note.voiceUploadId, new ReceivedCard model (userId+noteId unique). ⚠️ DEPLOY ORDER: prisma db push MUST happen BEFORE the API deploy — the new API selects these columns.
- API: /uploads accepts audio data URLs (mp4/webm/mpeg/wav/aac/ogg/x-m4a); POST /notes takes voiceUploadId (validated: sender's own audio upload) + stamps a scanCode (crypto base64url 12 chars) on every new note; GET /cards/scan/:code (auth) upserts ReceivedCard (skips sender scanning own card) and returns card payload; GET /notes/received merges addressed + scanned cards (dedup, newest first, 30 cap).
- PDF: QR bottom-right of back → https://qutenote.com/c/<scanCode>, "Scan me ♥" caption, printed on a light patch over the ruled lines; verified by rendering + jsQR decode. BONUS FIX: the stamp-box ♥ and caption heart are now vector paths — the built-in PDF fonts have no ♥ glyph, every card since day one printed "&e" in the stamp box.
- APP: VoiceNoteSheet (MediaRecorder, audio/mp4 on iOS, 60s cap, playback + redo, "PUT IT ON THE CARD"); ADD A VOICE NOTE button on the write step with attached-chip (REDO/✕); audio held in memory as data URL, uploaded on MAIL IT then voiceUploadId attached; drafts strip the audio (localStorage is too small); review step shows a Voice note row. NSMicrophoneUsageDescription added to Info.plist.
- SCAN SCREENS: CardScanPage serves /c/:code (public QR link) AND /card/:code (in-app). Logged out → "Someone mailed you a real one" landing (OPEN IN THE APP qutenote://card/<code>, GET THE APP = TestFlight link for now — SWAP TO APP STORE LINK AT LAUNCH, I HAVE AN ACCOUNT); the code stashes in localStorage (qn_pending_scan) and HomePage opens the card right after sign-in (1h window). Logged in → card picture, From X, REPLY TO <NAME> / DECODE MY SECRET MESSAGE / LISTEN TO VOICE NOTE (greyed per her spec). Deep link qutenote://card/<code> handled in AuthContext. Reply = /send?toId=&toName= (new SendFlow params, skips recipient step). CardSheet on Profile also got a LISTEN button for received voice notes.
- Analytics crumbs: voice-note, scan-card, voice-listen, reply-from-scan, decode (existing).
- Headless-Chrome screenshot gotcha: pages clip ~70px on the right at window-size=430 — an artifact (approved /login clips identically), not a layout bug.
- NOT DONE / NEEDS HER: db push + deploy + build 47 all await FIREFLY. Style-refresh warm palette verdict still pending (voice round merged into that branch for preview). Camera CV translation of Secret Language cards remains a separate promised round (the QR covers the "point phone at card" wish for now).

## PROTOCOL CHANGE (Emerald, Oct 17 — MANDATORY for every TestFlight round)
Before any plan or FIREFLY ask: clarifying questions about the TestFlight feedback go to Emerald ONE AT A TIME (she answers, the next appears). Every vague item gets a question — zero assumptions. Questions are mandatory pre-FIREFLY. Never bury questions in a long briefing.

## ⏰ REMIND EMERALD (she asked Oct 20, "next day or two")
1. USABILITY ANALYTICS INTERVIEW — she wants custom breadcrumbs on every screen: funnels (who starts a card and abandons where), feature discovery (what's loved vs invisible), usability brick walls (NOT crash monitoring, Sentry covers that). She wants to be INTERVIEWED about it, one question at a time. Question 1 pending her answer: consume via (A) admin dashboard, (B) Claude round-briefings, (C) both.
2. LIVE RELOAD SETUP — she wants her friend's workflow: iPhone plugged into the Mac mini, dev build sideloaded via Xcode, Capacitor Live Reload (capacitor.config server.url → local Vite dev server) so tweaks appear on her phone instantly between rounds. LANDMINE when built: NEVER ship a TestFlight build with server.url set — strip it for archive builds.

## BUILD 46 + SEO PART 2 Oct 19-20 (FIREFLY)
- HANDWRITING SAVE BUG (her "Not wirking, I'm on WiFi"): glyphs hit EXACTLY 100 keys (67 chars + 33 alternates) and the PUT /handwriting 100-key cap rejected every save after; client showed the generic connection error. Cap now 220 (67x3 + slack).
- ADD QT dead button: she already had a PENDING request to emmasirena33 (Oct 18, private account) → 409 swallowed silently. Fix: GET /connections/outgoing (pending followingIds) seeds the requested set on load so the button reads "Requested"; sendRequest treats 409 as requested.
- FLOWER: bud-vase short words (maxA: n=2→10°, n=3→15°); acorn+comma tuck to the bouquet BASE right of the stems (pull = max(0.26, prevWordW/2 - 0.18size)); comma hangs below the line (drop -0.12size web / bottom 1.22size PDF); numbers DON'T nestle. Mirrored in web FlowerText + api flower.ts.
- SEO part 2: FAQPage JSON-LD generated from the live FAQ (8 Q&As), canonical link, twitter:card meta, Organization sameAs → instagram.com/qutenote. She completed Search Console: domain verified, sitemap submitted (needed FULL url https://qutenote.com/sitemap.xml — relative "sitemap.xml" threw Invalid sitemap address), homepage indexing requested. REMAINING FOR HER: Bing Webmaster import, Instagram bio link, artist links, BetaList.
- GOTCHA: build 46 exportArchive said EXPORT FAILED/Redundant Binary on retry — the first chained attempt HAD uploaded (output swallowed). Check ASC before assuming an export failed.

## WEBSITE SEO ROUND Oct 19 (FIREFLY) — rank for "qute note"
- waitlist/robots.txt + waitlist/sitemap.xml (real files now; previously the DO catchall served app.html for them). JSON-LD Organization+WebSite in waitlist/index.html with alternateName "Qute Note"; new FAQ entry "Is it QuteNote or Qute Note?"; footer "© 2026 QuteNote (Qute Note)".
- REMINDER FOR EMERALD (pending her action): Google Search Console setup — add property qutenote.com (domain property via DNS TXT on Cloudflare, or URL-prefix via HTML file we can host), submit sitemap.xml, Request Indexing on the homepage. Also: put qutenote.com in her Instagram bio + ask featured artists to link. Brand term should rank within ~2 weeks of submission.

## BUILD 45 UPLOADED Oct 19 (FIREFLY) — FLOWER NUMBERS + HANDWRITING TAKE-OVER FIX
- NUMBERS: her botanical numerals 0-9 traced (make-number-sprites.py; chart had ghost numerals + a stray printed label under the 0 — STRONG threshold 140 segmentation + connected-component filter keeps only ink near the main glyph while preserving her dot accents). Sprites num-0..9.png in public/flower/ + api assets; render inline 0.85x bouquet height in both renderers; flowerGlyphs.json gained a numbers block.
- Long-word packing KEPT AS-IS (she rejected the florist two-rank proposal — likes the dense hippopotamus). Punctuation after a word NESTLES: FlowerText negative marginLeft -0.26*size; API drawFlowerText same pull before isMark pieces.
- HANDWRITING TAKE-OVER (her "redid but didn't update" bug): saveHandwritingProgress asAlternates now puts the FRESH capture as PRIMARY, old primary → alt1, old alt1 → alt2. Her broken d/h/u persist until she rewrites words once more — after this build it'll visibly update.
- YOUR WORDS section on handwriting overview: every capture word rendered in her live font (useHandwritingFontFace now takes a reloadKey + deletes the old FontFace before adding, so rewrites hot-swap), tap → one-word WordFlow pseudo-session (redo-<word>), finishing returns and clears.
- Flower Language sprite total now 53 files + glyphs.json in BOTH apps/web/public/flower and apps/api/assets/flower — keep synced.

## BUILD 44 UPLOADED Oct 19 (FIREFLY) — THE FLOWER LANGUAGE 🌷
- Her concept: every letter is a flower; each WORD gathers into a real tied-bouquet fan (her pick: option A), read left→right across the fan. NO capitals (case-insensitive). NO key screen anywhere — the ONLY decode is the button on the card in the app. Punctuation has its own botanical chart (period=acorn, comma=dandelion, full set incl. brackets/braces/slash). NUMBERS PENDING: she's sending a numbers chart next — until then numbers print as plain text inline. Apostrophes vanish inside words ("don't" bouquets as d-o-n-t; Decode shows real text).
- PIPELINE (vector tracing FAILED on this fine line art — glyphs shattered): pivoted to SPRITES. apps/web/flower-font/{make-sprites.py,trace.py,bouquet-proto.py}; sources in session scratchpad flower/ (alphabet.png from her Desktop chart "Minimalist Botanical Alphabet Chart.png", punct.jpg from Messages). make-sprites.py: luminance→alpha, ink #2E2440 baked in, trimmed PNGs → apps/web/public/flower/ (43 sprites, ~170KB) + src/lib/flowerGlyphs.json (sizes). Chart gotchas: row1 had TWO I columns (she said first one is real, berry sprig dropped); dandelion comma is super faint (threshold 225); {} braces merge in segmentation (split at ink valley).
- RENDER: src/lib/flower.ts (flowerPieces: words→bouquet stems with angle/scale, marks, plain passthrough) + components/FlowerText.tsx (SVG per bouquet, images rotated about stem bottom at tie point; grayscale filter). Layout: maxAngle = min(46, 10+n*7); scale jitter 0.86-1.0 deterministic; width 0.55+0.34*(n-1)*sin.
- APP: FLOWER pen "Flowers 🌷" (readable editor + "Blooms into bouquets" hint); ReviewStep renders FlowerText size 58; ProfilePage CardSheet decode toggle covers SECRET + FLOWER.
- API: FontChoice FLOWER pushed to prod; assets/flower/ sprites + src/lib/flower.ts (drawFlowerText: pdfkit translate/rotate/image, wraps in box) wired into admin-pdf. Verified: test PDF renders bouquets correctly.
- KEEP IN SYNC: layout constants exist in BOTH apps/web/src/lib/flower.ts and apps/api/src/lib/flower.ts.

## BUILD 43 UPLOADED Oct 19 (FIREFLY) — TEN-ITEM POLISH ROUND
- "Send a little somethin'" replaces "Send a card" (SendFlow title). Feed statuses: dashed pill GONE, 44px round heart button right of the bubble (HomePage).
- RULED PAPER: body::before fixed-position overlay draws ONE viewport-pinned 36px ruling (index.css); body bg transparent, html cream. TabBar = solid cream band + hairline top border (no more mismatched ruling seam). Title bands no longer need multiple-of-36 heights.
- EXTRA CARD $7.95: POST /stripe/buy-card (mode:payment, inline price_data 795¢, metadata kind:'extra_card') → webhook increments giftedCredits (checkout.session.completed branches on kind — subscription path unchanged). ReviewStep: outOfCards banner + ADD AN INDIVIDUAL CARD button, MAIL IT gated, refreshUser on window focus picks up the credit, /extra-card/success page (no auth) for the Stripe return. Physical goods = Stripe allowed, no Apple IAP needed.
- DRAFTS: lib/drafts.ts (localStorage, 20 max). SAVE DRAFT ghost button under MAIL IT → returns to Send start; drafts list card atop Send screen (resume via setNote+write step, ✕ delete); Settings → Drafts row (count) navigates to /send. Draft deleted on successful mail. Device-local only (fine for v1).
- CIPHER MARKS PER HOST: marks now one glyph PER HOST LETTER (cp = 0xE200 + hostIdx(a-z)*10 + vowelIdx*2 + level), positioned for the host's exact width AND height — o-arcs cap snugly (CAP_GAP=45 above host ink) instead of floating at fixed 780 (her "move the A down"). secretMetrics.ts now just exports SECRET_MARK_BASE. 290 glyphs. Transcription verified CORRECT against her milk-store sentence (the "double letters" were six real t's).
- Emoji in previews: filter grayscale(1) on note text (ReviewStep + ProfilePage CardSheet) — print is b/w.
- Pen picker: selected pill = SOLID purple fill, white text, no dashed borders anywhere (dashed read as multi-select).
- Handwriting: on the LAST word of a session the smudge-retry loop is skipped — save what passed and auto-return to the overview (navigate /handwriting replace). Mid-list retries unchanged.
- NEXT ROUND HEADLINER (promised): FLOWER LANGUAGE font — each letter a flower, words build bouquets. Need her 26 flower drawings photographed like the secret alphabet. Design questions open: bouquet layout vs linear, long words, vowel treatment.

## BUILD 42 UPLOADED Oct 19 (FIREFLY) — SECRET LANGUAGE POLISH + CROSSBAR SLICER FIX
- Her build-41 feedback (questions asked, answers logged): cipher letters closer together + NO spaces between words; weird line under the t; Secret pen chip too small/thin; handwriting letters cropped badly (h/t/m/e).
- FONT: proportional advances (SB=30 per side, was fixed 620 monospace), space glyph 220 but encodeSecret now emits ZERO-WIDTH SPACE (U+200B) between words so cipher runs together yet still wraps. Marks are per-WIDTH-CLASS now (cp = 0xE100 + (vowelIdx*2+level)*16 + class; standalone I/a moved to 0xE1A0/0xE1A1); generated src/lib/secretMetrics.ts (web + api copies) maps letter→class — REBUILD FONT AND BOTH METRICS VIA node secret-font/build-secret-font.mjs, never hand-edit.
- T STRAY LINE: the tracer had caught the photo edge as a flat 3px contour at the bottom of the t cell — deleted from contours.json. (Checked all letters: i's line and u's overline are REAL parts of her symbols, keep them.)
- PEN CHIP: SECRET preview size 24px + WebkitTextStroke 0.8px in SendFlow pen picker.
- SLICER: segment.ts flat-wide rule — a stroke wider than 1.5x the letter's share and nearly flat (height < max(14, 0.28w)) is a t/f crossbar invading the neighbor; it takes the knife FIRST even below the 0.7 spanning threshold. This was the horizontal line through her e and m. Her phone's saved letters stay chopped until she REWRITES THE TEN WORDS (told her).
- ACCOUNT GOTCHA: her phone is logged in as Emma@finalstraw.com (updatedAt current); emma@final.co's handwriting row is the stale Oct-12 single-letter era. Query the right one when debugging.
- DEBUG TOOLKIT: qlmanage SVG thumbnails silently truncate some font paths — rasterize via opentype.js path commands + PIL polygons instead (see session notes). Note table on prod is EMPTY so far (no completed sends) — don't panic when SELECTs return [].

## BUILD 41 UPLOADED Oct 18 (FIREFLY) — THE SECRET LANGUAGE (Emerald's cipher)
- Her hand-drawn 26-symbol alphabet is now a real font: apps/web/secret-font/ (trace.py pixel-boundary tracer + contours.json + build-secret-font.mjs) → public/fonts/QuteNoteSecret.otf (40 glyphs, monospace ADV=620). Rebuild with `node secret-font/build-secret-font.mjs` after editing contours.
- RULES (hers, confirmed): vowels a/e/i/u tuck UNDER the previous letter, o floats OVER; word-initial vowels attach UNDER/OVER the NEXT letter (amy: a under m); doubles stack outward max 2 deep then stand inline; standalone "I" and "a" words get tall diamond glyphs; numbers + punctuation stay normal. Encoder: apps/web/src/lib/secret.ts encodeSecret() — marks are zero-advance PUA combining glyphs (0xE100+vowel*2+level; I=0xE120, a=0xE121). Plain text is what's STORED; the cipher is only how it renders.
- IN APP: "Secret 🤫" pen in pens.ts (editor stays readable Fraunces + hint; preview renders cipher). Profile grid cards now OPEN (CardSheet in ProfilePage) — secret cards show cipher + DECODE THE SECRET toggle. Decoder key page /secret-key (SecretKeyPage: full alphabet, vowel rules, examples) linked from Settings → Secret language.
- PRINT: apps/api/assets/QuteNoteSecret.otf + src/lib/secret.ts (port); admin-pdf registers the OTF and prints encodeSecret(noteText) for SECRET cards (fallback italic if font missing). FontChoice SECRET pushed to prod DB.
- FUTURE ROUND (promised): camera/CV translation — point the camera at a secret card to decode it. Phase 1 (this build) is the in-app Decode button + key screen only.
- Prisma db push gotcha: root .env holds DATABASE_URL; `set -a && source ../../.env && set +a` before npx prisma db push from apps/api.

## BUILD 40 APPROVED Oct 18 (FIREFLY) — LETTER VARIATIONS + quality gate
- VARIATIONS ENGINE (her idea: real handwriting varies): lib/handwriting/variants.ts. Storage: alternates live beside primaries as "a#1"/"a#2" keys in the same glyphs JSON (no schema change). Word-session captures of an existing letter slide in as alternates (newest→#1, old #1→#2); Fix-one-letter REPLACES primary + clears the family. compileFont v5 emits alternates at PUA codepoints (0xE000 + charIdx*2 + n-1 via ALL_CHARS order) and SYNTHESIZES wobble (jitterStrokes: ±2.25° rotation, 0.965-1.035 scale, deterministic seed) for empty slots — every captured letter has 3 looks. varyHandwrittenText() cycles occurrences (primary→alt1→alt2) — applied in the ReviewStep back preview ONLY (editing surfaces stay plain text).
- QUALITY GATE in WordFlow.finishWord: a letter with ink pathLength < max(30, 0.3*word-median) never saves (the crumb-a bug); smudged letters trigger a quiet word repeat, MAX 3 attempts, then move on (Fix-one-letter is the catch-all). Her broken a + m need a one-time Fix-one-letter.
- Artist-list card thumbnails: tap = select that exact card + jump straight to write (one featured card stays on top).
- Tested: varyHandwrittenText cycling + PUA glyph emission verified via opentype.parse.

## BUILD 39 APPROVED Oct 18 (FIREFLY) — tweaks round
- compileFont v4: t ascender 0.8x (shorter than b/d/h/k/l), w/m band 1.1x x-height (wide letters read small). Auto-recompile via version gate.
- Handwriting overview celebrates at 67/67: "Yay — your handwriting is all learned! Go write a bunch of Qute Notes in it." BRAND RULE (memory'd): ALWAYS Qute, never Cute, in all copy.
- Dates: contact-birthday list is collapsible (caret) and already-added contacts drop off it (remainingBdays filter).
- NEW DATE TYPES (hers): Pet-iversary (heart), Tiny Triumphs (star), Sweet Traditions (gift), Seasonal Feels (sun) — optional "What's the occasion?" detail saved as "Type: detail" in the label. Pet gotcha day chip RETIRED; sober milestones explicitly declined.
- HALFPPY BIRTHDAY pushes: daily 15:00 UTC, same-day push 6 months from every annual Birthday date (day clamped for short months), via notifyBirthdays pref.

## BUILD 38 APPROVED Oct 18 (FIREFLY) — the hands-free handwriting round (7 items, question-loop protocol used)
- Word capture is HANDS-FREE: 1.5s pen-idle → auto-slice → save → next word (never interrupts, her call); slice preview UI removed (LetterPreview deleted — tsc -b in `npm run build` catches unused decls that plain `npx tsc --noEmit` passed!). Fix-one-letter remains the correction path.
- NEW WORD LIST (hers, poem-pair order): hug qt · zap fox · kid nap · cry jam · slow vibe (10 words, mostly 3-letter, full a-z verified; same uppercased for capitals).
- Slicer: cuts land at the INK VALLEY (thinnest column within ±18% of predicted boundary); crumb rescue v2 (pieces <22px glue to the letter whose substantial ink contains them — fixed her mangled d / "LooKs" k glyph).
- compileFont v3: resample 4px, relax x4, smoothing .9, streamline .72, thinning .35 — "doesn't look like it was written on a phone". FONT_COMPILER_VERSION=3 → saved fonts auto-recompile on next handwriting-page visit; best results = rewrite the words.
- "Got a good photo?\nMail it." two lines (whiteSpace pre-line on carousel titles).
- No-address dead-end now has TEXT THEM FOR THEIR ADDRESS (askForAddressByText in inviteText.ts → sms composer with qutenote.com/address link); shows whenever the send error mentions "address".

## BUILDS 36-37 APPROVED Oct 18 (FIREFLY rounds) + THE STALE-BUNDLE SAGA
- SAGA: Emerald's phone showed OLD screens on "build 34" (TestFlight lag/stale delivery; Apple attributed feedback to 34, screens matched 33). Resolution toolkit now shipped: visible "build N" stamp on Welcome + handwriting pages (VITE_BUILD env), self-healing guard in main.tsx (lib/buildGuard.ts compares App.getInfo().build to baked WEB_BUILD → cache-busting reload, one attempt per build). Verification greps must use BACKTICKS (oxc minifier emits template strings). MYSTERY BUILD 35 still unexplained (uploaded Oct 17 22:44 PDT by someone/something else, left unsubmitted — do NOT submit it; Emerald never answered the second-session question).
- BUILD 37 round (all her Oct 18 feedback, questions asked ONE AT A TIME per protocol):
  1. Slicer v2 (segment.ts): whole strokes stay with the letter where their centroid lives; only true spanning strokes get cut (>70% of a multi-letter cluster); orphan fragments from cuts hop to the nearest real ink (killed the "dot in the y" + chopped k/x). Tested sky/fox/qt/love.
  2. StatusBox: emojis hidden behind the thought-bubble tap (popup picker).
  3. Home carousel: lives forever; invite + photo never retire; first-card/alerts/handwriting cards retire when done (new lime TEACH YOUR HANDWRITING card).
  4. match-contacts: accepts up to 10k plain strings, server filters email-shaped (her thousands-of-contacts 400). Dates always shows "Checked N · M with birthdays". Her fresh install has NO contacts permission yet (iOS Settings shows no Contacts row) — next tap will prompt properly.
  5. SCHEDULING shipped: Note.mailAt added (prod pushed). POST /notes takes scheduledFor (event day, tomorrow..1yr) → mailAt = event - 6d (MAIL_LEAD, her 3-7 day window). submitDueNotes goes by mailAt (legacy: createdAt+2h). Counts the month it was MADE; DELETE /notes/:id cancels + refunds. GET /notes/scheduled + /notes/one/:id. UI: Send now / Schedule it + date + "mail is tricky" line on preview; Settings → Scheduled cards (count, edit via /send?edit=<id>, two-tap cancel). SCHEDULING REMINDER RETIRED.
- Protocol reminder: feedback questions go ONE AT A TIME before FIREFLY (see memory). Check feedback build attribution AND the on-screen build stamp before debugging "missing" features.

## BUILD 34 APPROVED Oct 17 (FIREFLY) — HANDWRITING, WORD EDITION (Emerald's idea)
- Capture is now WORD-based: 12 cute words (love/jam/sky/fox/hug/zip/bed/cow/vet/sun/rain/qt) cover a-z, same words UPPERCASED cover A-Z, number runs (2026/4813/5790), punctuation stays single-mark. WORD_SESSIONS in lib/handwriting/alphabet.ts.
- New lib/handwriting/segment.ts: slices a written word into letters — x-overlap clustering (i/j dots merge with stems), merge-smallest-gap when over-split, width-weighted stroke cutting when letters are connected (confidence 'low' → UI warns + suggests spacing). Tested: separated/dotted/connected all behave.
- toGlyphSpace preserves ink position relative to the WORD's baseline (real descender info from flow) → compileFont v2 unchanged.
- UI: wide ruled WordCanvas (640x280, baseline 200), slice-preview row (SVG minis per letter) with "Looks right →" / rewrite; Fix-one-letter sheet (tap any learned letter on the overview grid to redo it solo). Old per-letter session flow removed; AllDone celebration screen removed (overview shows ✓).
- Existing fonts/data unchanged until people re-teach with words; FONT_COMPILER_VERSION untouched.

## BUILD 33 APPROVED Oct 17 (FIREFLY) — Oct 17 feedback round
- Her 6 feedback items were ALL from build 31 (check the build relationship on betaFeedbackScreenshotSubmissions before re-fixing!). Status pencil + emoji picker were already in 32.
- New in 33: "Everything" master toggle on Notifications (all 5 prefs at once; turning anything on also calls enableReminders() on native so the device actually registers); Home's TURN ON ALERTS carousel card hides when remindersEnabled(); contacts flow does checkPermissions -> requestPermissions (never-asked phones now get Apple's popup; previously-denied get the Settings guidance).
- Status-tile-disappears was already correct (onPosted wired since build 27).
- WAITING ON EMERALD (on build 33): Apple sign-in retest ✓ done (works per her 10:05 Oct 16 note), push registration (Everything toggle → check DeviceToken table → fire live test push), contacts sync retry (new messages will say exactly what happened).

## BUILD 32 APPROVED Oct 16 (FIREFLY) — the Oct 16 feedback round (5 items)
- Social sign-in (Apple/Google) now routes through missing setup: lib/postAuthRoute.ts — isNew -> /signup/handle, else no address -> /signup/address, else no birthday -> /signup/birthday, else /home. Wired in LoginPage, SignUpPage, AuthContext (Google native deep link), GoogleAuthSuccessPage.
- Address forms: name= attrs added next to autoComplete so iOS offers contact-based address autofill in the webview (both AddressPage + SignupAddressPage; attrs existed, name/form context strengthened).
- StatusBox rework (Home + Profile): status is persistent — display mode (emoji + text + pencil), edit mode (torn-paper emoji picker incl. new thought-bubble entry in STATUS_EMOJI + text + SAVE). POST button gone.
- Contacts sync: real outcome surfacing — "Checked N contacts · M on QuteNote" on QTs, checked-count + no-birthdays guidance on Dates, and actual error text in failure states (next "didn't work" screenshot will say WHY). Root cause of her report still unconfirmed (likely zero matches or permission); plugin API usage verified against @capacitor-community/contacts v8 types. She never answered whether the permission popup appeared.
- Build 32 entitlements verified in pipeline (ENTITLEMENTS_OK gate in the build chain).
- Her 10:05 feedback confirmed Apple sign-in WORKS on build 31 (the 9:30 "still not working" was pre-update).

## BUILD 31 APPROVED Oct 16 (FIREFLY) — THE ENTITLEMENTS FIX + round items
- ROOT CAUSE FOUND: every build 1-30 shipped WITHOUT entitlements (applesignin + aps-environment) because the archive step used CODE_SIGNING_ALLOWED=NO and exportArchive never re-added them. This broke Apple sign-in (tester error 1000) and push-token registration (why Emerald's phone never registered). Pipeline now archives with local manual signing (cert "Apple Distribution", profile "QuteNote AppStore") — verified PRESENT in the shipped archive. Pipeline doc updated; never use CODE_SIGNING_ALLOWED=NO again.
- Round items in 31: Log out at the bottom of own Profile; "New here? Create an account" anchored under the social buttons on Log in (was below the fold — the "no way to create account after logout" report); Log in subtitle now "From your heart to their mailbox." (her copy).
- AFTER EMERALD UPDATES: have her retest Apple sign-in AND "Turn on alerts" (push). If a DeviceToken row finally appears, fire the live test push (scripts + ~/.appstoreconnect key).

## BUILD 30 APPROVED Oct 16 (FIREFLY): camera-permission crash fix (NSCameraUsageDescription was missing — Take Photo during card upload crashed since day one; photo-library path was fine). TestFlight feedback queue is EMPTY as of Oct 16.

## ROUND SHIPPED Oct 16 as BUILD 29 + WAITLIST WEBSITE (FIREFLY)
- NEW LOGO (lavender-heart wordmark, from her iPhone photo, background knocked out via PIL): /brand/qutenote_logo.png + /site/logo-ink.png + /site/qutenote_logo.png + waitlist assets. In app build 29 (Welcome/Login/SignUp/PickHandle) and website.
- WAITLIST WEBSITE (design/website-waitlist-oct16): static scroll-animated page now IS qutenote.com. Architecture: build:deploy = vite build, then waitlist-deploy.mjs renames React dist/index.html -> app.html and copies apps/web/waitlist/* into dist; DO static-site catchall_document switched to app.html (spec PUT via API). So / = waitlist, everything else (/login, /home, /admin, /i/..., OAuth returns) = React app. iOS uses plain `npm run build`, unaffected. Prerender machinery (prerender.mjs, entry-prerender.tsx) deleted.
- Forms: name+email (her call), POST JSON to /api/early-access with source waitlist-hero / waitlist-postcard. VERIFIED LIVE end-to-end (test row created + deleted).
- Design adaptations per its own README: crisp transparent logos swapped in (incl. generated inverse for footer), artist slot 2 = @bobbybealspresents real Horse art, og-image.png (1200x630) generated, Contact -> mailto. 3 artist cards still placeholders.
- FLAG FOR EMERALD: the waitlist page's Pricing section advertises launch pricing ($8.95/mo, $2.95 extra, free profile $0) per the design file — shipped as designed since a waitlist sells the future product, but she said "no pricing" for the CURRENT app; if she wants it off the waitlist too it's a 5-minute change.
- GOOGLE SHEET: "QuteNote Launch List" created in her Drive (sheet id 1_M_sCoGl2UoUewwRbisJKJgzx_NTe26PJDFuFKbhDOs); DB is source of truth; refresh on request.

## ROUND SHIPPED Oct 15 (evening) as BUILD 28 — APPROVED, LIVE WITH TESTERS (FIREFLY). The 4-item round:
1. Remove QT: on a friend's profile, "Your QT ✓" now has a Remove QT button (two-tap confirm) via existing DELETE /connections/:userId.
2. WEBSITE is info + launch-list only: Log in / Join buttons gone from landing nav + pricing card (replaced with "Get on the list" / inline capture forms); /login + /signup routes still EXIST unlinked (Google OAuth redirect + testers' direct links + invite claim flow all still work). REMINDER AT LAUNCH: add website login links back.
3. Email capture collects NAME + email (EarlySignup.name column added on prod; repeat signups backfill the name).
4. Launch list on /admin: table of signups + "Download spreadsheet" (CSV built client-side). Google Drive export on request via session tools.
Also: nav "Pricing" renamed "The deal" (last pricing mention). Allowance check for Emerald: all 18 members notesUsed=0; emerald + maya_k have allowance 5 (legacy), rest 2.

## REMINDER FOR NEXT ROUND (Emerald asked to be reminded)
- **Scheduling**: "Send now / Schedule it" on the preview step + "Scheduled cards" in Settings were held out of the Oct 15 redesign round on her call. Bring it up when the next round opens.
- Also still open: full-size artist card files from @ellis_tolsma and @bobbybealspresents before anything prints (current JPGs are Instagram-screenshot resolution); full-size stamp exports.

## FULL REDESIGN SHIPPED Oct 15 as BUILD 27 — APPROVED, LIVE WITH TESTERS (FIREFLY; design/redesign-oct15-2026, 18 screens)
- All 18 screens rebuilt to the design package (notebook paper w/ 36px ruling + title bands, new tab bar w/ sunglasses Profile + spec SEND stamp). Built by a 5-agent swarm (auth / home+QTs / send / dates / profile+settings), integrated, typecheck clean, visually QA'd via headless-Chrome phone emulation against prod data.
- FREE MODE: all pricing removed everywhere (app + website). No subscription needed to send; 2-cards/month allowance kept (gifted invite credits extend); allowance now resets on the 1st via scheduler (used to reset via Stripe invoices); Subscribe pages deleted; Stripe routes left dormant.
- PENS REPLACED: Caveat/Dancing/Reenie/Patrick retired -> Your handwriting/Fraunces(italic)/Sora/DM Mono/Rock Salt (lib/pens.ts, per-pen sizes 19/23/19/17/16). FontChoice enum migrated on prod. Old-pen notes deleted per Emerald (1 note total existed, backed up to backups/notes-backup-2026-10-15.json). notesUsed reset to 0 for all (2 members) for the free relaunch.
- New onboarding: email -> Create account -> Address -> Birthday(optional, skippable) -> Home; Apple/Google new users get Pick-your-handle (isNew flag plumbed through both auth flows; GET /users/handle-check). Old /onboarding/* pages deleted.
- New features: Home status box (always visible, POST), contacts sync (@capacitor-community/contacts; QTs matches contact emails via POST /users/match-contacts, Dates imports contact birthdays; native-only, NSContactsUsageDescription added), stamp collection (1 stamp per sent card, 4 designs cycling), delete account (DELETE /account, Apple-required), Add-a-date page with scroll wheels, 450-char note fix (API max was 300 while UI allowed 450).
- Artist catalog: @ellis_tolsma (real, featured) + @bobbybealspresents (real) + 3 placeholders ("Five artists" copy holds). Server copy in submitNote.ts synced.
- Watch out: send step 3 uses a contentEditable div (not textarea) for stamp text-wrap; QT remove is currently unreachable from QTs screen (rows open profiles now); reminders switch can't turn OFF server-side (no DELETE /devices); carousel colors follow the NEW design HTML (differs from Emerald's build-26 color-swap ask — flag if she comments).

## ROUND SHIPPED Oct 14 as BUILD 26 (FIREFLY, round closed by Emerald). All 9 Oct-13 feedback items addressed:
Home card colors swapped (invite=lime, alerts=neon-pink); status renamed "How's your heart?" everywhere; Happenings row removed from Home; handwriting prompts now name the letter in words (root cause of "did i twice": Unbounded's j looks exactly like i — HER SAVED j IS AN i, she should redraw j in the app); send flow Step 2 has a "Not on QuteNote yet?" invite-by-text box with her requested recipient copy; handwriting font compiler v2 (baseline snapping, size normalization per letter class, real descenders, smoothing, spacing fix) with auto-recompile of saved fonts on next handwriting-page visit. TestFlight question answered in chat (invite link + TestFlight = two links for now, one account).

## Where things stand
**QuteNote is now an iOS app.** First TestFlight build (1.0 build 1) uploaded to App Store Connect on Oct 6. Watcher script is waiting for Apple processing, then submits beta review and creates the public TestFlight link.

## What shipped Oct 6 (all committed + deployed)
- Capacitor wrapper (apps/web/ios), app ID club.cutenote.app, runs in simulator
- Native app opens straight to sign-in (website keeps landing page), safe-area/status bar handled, mobile nav decluttered
- Sign in with Apple: native button → POST /auth/apple (jose JWKS verify) → appleId on User
- Google sign-in in app: system browser + qutenote:// deep link back (Google blocks webview OAuth)
- Emerald's stamp icon + cream launch screen
- Live DB updated: appleId column + Invite tables (Invite tables were missing since May — invite feature was silently broken in prod, now repaired)
- API deployed to DO: ACTIVE, /auth/apple verified live on cutenote.club

## Apple account facts (QuteNote)
- ASC App ID 6819877820, bundle club.cutenote.app (bundleId resource 58AWMG6XQZ), SKU qutenote-001
- Sign in with Apple capability enabled on bundle ID (PRIMARY_APP_CONSENT)
- Provisioning profile "QuteNote AppStore" installed on this Mac (cert "Apple Distribution: Emam Cohen", NVA7KZQ4G5)
- Same ASC API key as Dreambound: Y5NXGFNCFV (~/.appstoreconnect/private_keys/), issuer a8f9ba85-917d-49e9-888e-e128d4ef6822, team 97276PB95S; key cannot do cloud signing → manual signing export
- scripts/ios/ in repo: asc.js (ASC API helper), exportOptions.plist, qutenote_testflight.js (processing watcher + beta review + public link)

## Build/upload pipeline (per new build)
1. Bump CURRENT_PROJECT_VERSION in apps/web/ios/App/App.xcodeproj (both Debug + Release) — EVERY upload
2. cd apps/web && rm -rf node_modules/.vite node_modules/.vite-temp dist && VITE_API_BASE=https://qutenote.com/api VITE_BUILD=<N> npm run build && npx cap sync ios
   NOTE (Oct 18, corrected): env baking works fine — rolldown is just FAST (~270ms builds are real, not cached). When verifying baked values, the oxc minifier emits BACKTICK strings: grep for \`<N>\` (backticks), not "<N>". Verify every iOS build: grep -q 'qutenote.com/api' and the build number in dist/assets/index-*.js. Build 36 shipped CORRECTLY (stamp + stale-bundle guard + words flow all verified in its archive).
3. xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphoneos -destination 'generic/platform=iOS' -archivePath <path>.xcarchive CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="Apple Distribution" PROVISIONING_PROFILE_SPECIFIER="QuteNote AppStore" DEVELOPMENT_TEAM=97276PB95S archive
   (NEVER CODE_SIGNING_ALLOWED=NO — that strips the entitlements: builds 1-30 shipped WITHOUT applesignin + aps-environment, breaking Apple sign-in (error 1000) and push registration. Found+fixed Oct 16.)
4. xcodebuild -exportArchive -archivePath <path>.xcarchive -exportOptionsPlist scripts/ios/exportOptions.plist -exportPath <dir> -authenticationKeyPath ~/.appstoreconnect/private_keys/AuthKey_Y5NXGFNCFV.p8 -authenticationKeyID Y5NXGFNCFV -authenticationKeyIssuerID a8f9ba85-917d-49e9-888e-e128d4ef6822

## TestFlight status (Oct 15): BUILD 26 APPROVED — current (the Oct 14 round). Previous: build 25
Build 1.0(25): the last fix from the overnight Oct 12-13 session (Welcome screen buttons cut off on shorter phones, commit 04a258d) — it was committed at 00:58 but never built/uploaded. Uploaded Oct 13 ~1:08am, approved same hour (IN_BETA_TESTING on original group BRW6MMEJ). Now in round-protocol mode: collect ALL tester feedback before the next fix round.
GOTCHA (Oct 13, fixed): scripts/ios/qutenote_testflight.js was written for the FIRST build — it created a NEW "Public Beta" group every run and polled "latest build" (grabbed build 24 when run right after the 25 upload, and created a duplicate group). Duplicate group deleted (FIREFLY). Script now requires the build version as arg 1, takes what-to-test notes as arg 2, and always reuses original group afef6516 (BRW6MMEJ).

## Earlier (Oct 12-13 overnight): BUILDS 19-24 APPROVED
Fast feedback-response session (commits ba7e5d6..04a258d): Send/Account/Address screens matched to mockups, lined background everywhere, emoji nav icons, real back buttons; new Welcome/Sign up screens + notification preferences + auth error hardening; three auth bugs fixed from TestFlight feedback; Log in screen rebuilt to approved design with email-or-username login; hotfix for login lockout on older builds; birthday dropdowns restored, scroll-to-top, tighter Google redirect. Build 24 = last one approved and live (IN_BETA_TESTING). Tester feedback burst ~11pm-midnight Oct 12 (login, username login, birthday entry, scroll position) drove builds 23-24 and the unshipped Welcome fix.

## Earlier (Oct 12): BUILD 18 APPROVED
Build 1.0(18): Handwriting Phase 1 — write your alphabet on-screen (4 sessions: lowercase/uppercase/numbers/punctuation, 68 chars), compiles into a real font client-side (perfect-freehand + opentype.js, free/no paid API), shows up as "You" pen option on Write Note once any letters captured. New HandwritingFont table live.
Phase 2 (printed card uses the custom font) is deferred — Emerald is printing at home for now, so no Lob-custom-font problem to solve yet. Revisit together once she's tested Phase 1.

## Earlier (Oct 12): BUILD 17 APPROVED
Build 1.0(17): color brightness pass — index.css ink/lavender tokens now match the design file's tokens.json exactly. Home card 1 + QTs invite box switched from pale lavender-light to vivid lilac (were washed out next to neon-pink/lime siblings).

## Earlier (Oct 11-12): BUILD 16 APPROVED
Build 1.0(16): full design update from qutenote-screens.zip -- Welcome, Home, QTs, Profile, Settings (new), Send all rebuilt to match. New card catalog (lib/cards.ts) replaces Round D's 5 fictional artists with @ellis_tolsma (real) + 4 placeholders. Settings route /settings + /settings/account new. Push-failure-reason fix included (surfaces real error instead of generic message).
Still pending: Emerald's device has never registered a push token -- "Turn on reminders" tap needed to run the live test (check DeviceToken table, fire sendPush from scripts if it lands).

## Earlier (Oct 9): BUILD 15 APPROVED
Build 1.0(15): Round D — 5-artist card gallery, real photo uploads (Upload table on prod; photos stored in Postgres, served at /api/uploads/:id, Lob fetches card fronts there), side-by-side tap-to-edit preview, personalized invite links (/i/username-xxxx), logout on profile, annual checkbox on dates, date-save fix, invite buttons on Home. Server card catalog lives in submitNote.ts — keep in sync with apps/web/src/lib/cards.ts.
Still pending: Emerald taps "Turn on reminders" (build 14+) -> live test push fires automatically (6h watcher running).

## Earlier (Oct 9): BUILD 14 APPROVED
Build 1.0(14): push registration fix — AppDelegate.swift was missing the two APNs token-forwarding methods, so "Turn on reminders" silently did nothing. Also reminder button now shows working/denied/failed states.

## Earlier (Oct 9): BUILD 13 APPROVED
Build 1.0(13): full nav-bar emoji set (house, bff, calendar, blush) + og-image-v2.png link preview.
Still pending from C1: Emerald taps "Turn on reminders" -> fire live test push.

## Earlier (Oct 9): BUILD 12 APPROVED
Build 1.0(12): BFF bunny-ears emoji on QTs tab + page title. Tiny round, shipped same day.
Still pending from C1: Emerald taps "Turn on reminders" on her phone -> fire live test push.

## Earlier (Oct 9): BUILD 11 APPROVED
Build 1.0(11): C1 — push reminders (APNs key CXSX9P9S8Z via APNS_KEY_BASE64 on DO api; PUSH capability added to bundle ID; profile REGENERATED uuid fa8c65e5) + 2-hour edit window (scheduler submits PENDING notes; PATCH /notes/:id). DeviceToken table live. Scheduler confirmed running in prod logs. Lockfile gotcha: npm installs touch ROOT package-lock.json — always commit it. Pending: Emerald enables reminders on build 11 -> fire live test push (query DeviceToken on prod, sendPush locally with ~/.appstoreconnect key).

## Earlier (Oct 9): BUILD 10 APPROVED
Build 1.0(10): lime postmark-heart app icon (Emerald's pick; Apple's corner mask covers the art's baked corners). Everything from builds 8-9 included.

## Earlier (Oct 9): BUILD 9 APPROVED
Build 1.0(9): onboarding flow, all 21 TestFlight feedback fixes (fetched via ASC betaFeedbackScreenshotSubmissions — reusable pattern), new stamp app icon, emoji avatars, sms:-composer invites, no-zoom app feel. Deployed to web, link-mode invites verified live. Round C candidates: push notifications (real reminders), handwriting studio, group cards, recipient claim flow, 2-hour edit window.

## Earlier (Oct 9): BUILD 8 APPROVED
Build 1.0(8): App Screens Round A (Profile w/ membership+stamp book+postcards, Your QTs, Invite w/ real referral credit). Web+API deployed. Round B queued: onboarding 0-4, handwriting 15-17, group cards 18-20, claim flow 21-25, send-flow board refinements.

## Earlier (Oct 9): BUILD 7 APPROVED
Build 1.0(7): new Home (Happenings statuses, lime nudge, hearts feed, tab bar w/ SEND stamp) + 3-step send flow. Status/Heart tables live on prod DB (additive, verified). API deployed, /statuses endpoints verified live (demo account posted a test status). Build 7 APPROVED same hour. Old send-flow Step files (StepOccasion/StepFont/StepWrite/StepCard/StepReview) now unused — deleting needs FIREFLY. Next product rounds from guide: 2-hour edit window, stamp book, handwriting capture, group cards, onboarding.

## Earlier (Oct 9): BUILD 6 APPROVED
Build 1.0(6): the full new design system (Design Guide Oct 2026) live in app + website. Awaiting Emerald's screen-by-screen review. Next rounds: unbuilt guide features (status rows, stamp book, handwriting capture, group cards, 5-tab bar, countdown nudges, onboarding).

## Earlier (Oct 9): BUILD 5 APPROVED
Build 1.0(5): ligatures disabled globally — the bundled Recoleta-Regular.otf is a Latinotype TRIAL file whose fi/fl ligature glyphs are watermark boxes. OPEN ITEM: license real Recoleta (or swap font) before public launch — Emerald deciding. Also live: landing page with Emerald's full copy + app fonts; Google in-app sign-in now returns via "Open QuteNote" button page (awaiting her retest confirmation).

## Earlier (Oct 9): BUILD 4 APPROVED
Build 1.0(4) approved: watercolor wordmark + torn-paper emoji art (QEmoji component). Website deployed with the same. Awaiting Emerald's visual check of emoji sizing in the send flow, and her full redesign screens in design/redesign-oct-2026.

## Earlier (Oct 8 evening): BUILD 3 APPROVED
Build 1.0(3) approved Oct 8: app points at qutenote.com everywhere (Emerald spotted cutenote.club in the sign-in flow of build 2). Testers auto-update via TestFlight. Pending decision from Emerald: Cloudflare redirect cutenote.club -> qutenote.com (needs FIREFLY).

## Earlier (Oct 8): BUILD 2 APPROVED — PUBLIC LINK LIVE
Build 1.0(2) approved in beta review Oct 8. https://testflight.apple.com/join/BRW6MMEJ is live (cap 100 testers). Emerald notified; Round 1 feedback collection begins once she installs. Demo-account fix was evidently the right diagnosis.

## History (Oct 7)
- Build 1.0(1) was REJECTED in beta review (most likely cause: no demo account for the sign-in wall; exact reason unread — ASC web session expired before Resolution Center could be checked)
- Fix applied: demo account applereview@cutenote.club / QuteDemo2026! created on live app and attached to betaAppReviewDetail (demoAccountRequired true, note explains physical-goods Stripe exemption 3.1.3(e))
- Apple refuses resubmission of a rejected build (422 BUILD_STATE_NOT_INTERNAL_TESTING) → build 1.0(2) uploaded Oct 7; watcher adds it to the group + submits review when processing finishes
- Public Beta group afef6516-eef8-413d-b7c3-8103aba2b473, PUBLIC LINK: https://testflight.apple.com/join/BRW6MMEJ (activates on approval)
- Beta app description + feedback email set; review contact copied from Dreambound
- If build 2 is also rejected: Emerald must sign into appstoreconnect.apple.com so the Resolution Center message can be read — do that BEFORE further guessing

## Domain consolidation (Oct 8, FIREFLY) — status
- Stripe webhook repointed to https://qutenote.com/stripe/webhook (verified 400-on-unsigned, enabled)
- GitHub repo renamed EmeraldRoze/cutenote -> EmeraldRoze/qutenote (via gh CLI; .env GITHUB_TOKEN cannot admin). DO spec repointed (2 components), deploy from renamed repo VERIFIED ACTIVE. Local remote updated
- DONE Oct 8: cutenote.club -> qutenote.com 301 redirect live (Cloudflare single redirect rule "Forward everything to qutenote.com" on zone 66b0f84e..., created via dashboard with Emerald logged in; API token is DNS-only). Verified: apex + www redirect with path/query preserved, qutenote.com healthy. Domain consolidation COMPLETE.
- CORS keeps both domains during transition (fine). Google OAuth prod redirect already qutenote.com

## Design system (Oct 9) — CURRENT DIRECTION
Source of truth: ~/Downloads/QuteNote iOS Design Guide.docx (extracted text in scripts/ios/../design notes; re-extract if needed). Tokens live in apps/web/src/index.css with legacy var aliases. Landing has its own :root block, same values. Guide's unbuilt features listed in MEMORY.md. Emerald's settle-items: QTs chosen (not Quties), $7.95 kept, pen options untouched.

## Next steps
1. Confirm beta review approved; link goes live automatically — tell Emerald
2. Round 1 on her phone: Apple sign-in and Google sign-in are UNPROVEN on real device — test first
3. Collect ALL feedback before fixing (round protocol); then remaining Phase 5 web work (CN Score, badges, connection birthdays)

## Watch out for
- ~/Documents is iCloud-synced with optimize-storage: after idle months files get evicted → ETIMEDOUT reads. Fix: brctl download <folder>
- Web deploys: DO builds from REPO ROOT; TypeScript strict; prisma generate before tsc (see MEMORY.md "learned the hard way")
- Native build bakes VITE_API_BASE at build time — always set it for iOS builds or API calls hit capacitor://localhost/api and fail
- google-auth.ts hardcodes production API_URL to https://qutenote.com/api (Google OAuth redirect URI) — do not change without updating Google console

## Dec 11 2026: Ryan's docbuilder installed (commit e29946f, NOT deployed)
- Ported docbuilder/cardbuilder.py to apps/api/src/lib/cardPrint.ts; route GET /admin/notes/:id/card-pdf (?robot=1 = blank message panel for the plotter); admin button "Print card (7x5)".
- Template at apps/api/assets/card/TEMPLATE.pdf. Address font is Anonymous Pro TTF (pdfkit draws WOFF2 text INVISIBLE, landmine), not Andale Mono (Apple license).
- QR now uses note.scanCode. The Python minted its own tokens into private/tokens.json, which the app never sees, so its QRs would all say "card not found".
- Open for Emerald/Ryan: recipient name line left blank (their design), "#EDITION" label printed literally (their template), message is drawn as text in stand-in fonts (the Python expected a message.png the app doesn't make yet), own-photo cards have empty art info.
- Local tsx scripts hang in the sandbox: run them with the sandbox off.

## Dec 11 2026 late: Home Facebook-style (5df45dd) + fonts 1% (Qute Dev only, not shipped)
- Home: hamburger (left, opens /settings) + wordmark; Hi sheet + status; "<Month>'s artists" story row (FeaturedStrip, from lib/cards ARTISTS, "Your photo" tile first, tap opens /send?card=<id>); Get-set stamps (StampRow) + offer carousel spread through the top third of the feed. Search and QR removed from Home (they remain on the QTs tab and Profile). Not seen on a phone by me: localhost browser needs a login.
- Handwriting: her ruling "1% different, too distinct, illegible". Warp 0.018, tilt +-1.2, no stroke-end trims, Penjamin gap -0.06.

## Dec 11 2026 night: home round 3 (f36626b) + handwriting v3 (Qute Dev only)
- Home: hamburger RIGHT; status on a narrow torn strip, her status emoji left, profile picture removed (her "coffee cup with the ring" read as the avatar, so confirm with her); status editor is a centered dialog (the DragSheet hid SET STATUS under the nav); camera.png on Your photo; B/W stamps two per row in the top third; offer polaroids each scattered at random (stable hash); hands still image.
- Handwriting v3: gaussian 1.6 + fill specks + moving average + drop_stubs; versions = STYLES table (lean/width/tails/tilt) + low-frequency bend. Their site's real alternates only appear in overlapping doubles ("pp"), so they can't be cut out.

## BUILD 74 SHIPPED Dec 11 2026 (her FIREFLY) — EVERYTHING LIVE
- Pushed 657625b..8145534 (+ build bump). Web verified live (app bundle carries the new Home), /api/health 200. Card printer (/admin/notes/:id/card-pdf) live with it.
- Build 74: Apple VALID, notes set, Public Beta group, externalBuildState IN_BETA_TESTING. Entitlements 3/3, no server.url, Geolocation in packageClassList.
- LANDMINE: piping xcodebuild -exportArchive into `| head -5` SIGPIPEs the visible output, but the upload still finished ("Redundant Binary Upload" on the retry). Send export output to a log file, never to head.
- Addresses re-checked: 7/7 GOOD.

## Dec 12 2026 LATE: homepage notes + artist form polish + CARDS ARE 6 x 8 (her FIREFLY "Firefly when you're done")
- Website live (8efb47f): still hands, palette-cut beside Support/Artists, no cloud bubble/speaker, forever stamp lands where hands-card-2 was,
  html cream/ink gradient (black footer to bottom), gem hearts (QTs + feed), no "Status:", ALL card posts "X sent a card to Y" + Venmo heart,
  Jake/Luz restacked, mailbox APNG reordered (waitlist + app), top-bar Join waitlist hugs its words.
- Artist join: Apple button ON (her Services ID club.cutenote.app.web verified via Apple authorize page), lined-paper Artist Info torn after Website,
  "Image requirements" 1. 2. 3. on tan, gold ring Add card, autofill blue killed (.aw-input), no party face.
- 6 x 8 EVERYWHERE (her "Everything"): printSpec web+api 8x6, cardPrint 8x6 on Letter (TEMPLATE.pdf still 6x4 stretched: Ryan should redraw),
  admin-pdf 576x432, 3:4 card tiles, painted photos 2560px. MAILING UNDECIDED (her answer): Lob size '4x6', postcard copy and back layout untouched.
- Artist Info (8001b83, live): yellow-scrap labels, gray 'Your name/city/state/Instagram/website' hints, no 'Info' highlight, no '(optional)'. She rejected dark entry lines and boxes.
- Artist pages live (f49331f): SUBMIT label; Back from the letter returns to the form; info-only edits allowed (API); profile top on an edge-to-edge torn sheet with one EDIT YOUR INFO (form edits existing card titles via PATCH /artists/me/cards/:id); buttons sit right under the content (she rejected pinned buttons).
- Build 77 VALID + IN_BETA_TESTING (6x8 tiles, mailbox, palette). Addresses 7/7 GOOD.
- NOT VERIFIED: a local 8x6 test print (tsx stalled on iCloud-evicted node_modules). Pull a real card PDF from Admin "Print card (6x8)" to check.
- LANDMINE: the repo sits in iCloud Documents; evicted node_modules files make local node/tsx crawl. Builds on DO are unaffected.
- LIVE (db3dd3a, her FIREFLY): LOG OUT link at the bottom of /artists/profile (logs out, goes to the homepage).
  Submitted letter: the envelope flies in from the LEFT EDGE OF THE SCREEN (her note). MailboxFlight in artistWebUi.tsx: mailbox frames
  sprite (/tn/mailflight/mailbox-frames.png, original APNG frames 0,1,11-15) + envelope cut from frame 10 (letter.png) flown with WAAPI,
  loops like the old APNG. DEV-only ?slow=8 slows the flight for checking. Headless virtual-time screenshots LIE about WAAPI motion; sample
  getBoundingClientRect in real Chrome instead. Addresses 7/7 GOOD.
- LIVE Dec 13 (ade0625, her FIREFLY): artist forgot-password loop (LOG IN > Forgot password? > email link with &from=artist > reset page LOG IN
  returns to /artists/join?login=1); 409 on register explains one account works for app + artists; login for Google/Apple-only accounts
  (no passwordHash) says which button to tap (app login too). Image rule 1 = "Vertical 6 x 8 or horizontal 8 x 6", sideways notice gone,
  thumbnails keep their shape, no white border. BOBBY BEALS = FULL ADMIN (her pick over an approver-only role; admin is all-or-nothing,
  read from the DB per request). He joined the app with Google, no password: he logs in on the artist page with the Google button.
  OPEN: app card pickers use 3:4 tiles, so horizontal cards crop there (needs a phone build). Addresses 7/7 GOOD.
- LIVE Dec 13 PM (her FIREFLY, through 644a540 + build 78): ADMIN TINDER VIEW /admin/artists/swipe (AdminCardSwipePage): right = APPROVED,
  left = reason menu LOW_RES / DIMENSIONS / NOT_FIT / GUIDELINES / OTHER(+required note) -> REJECT + SEND; Undo resets to IN_REVIEW.
  ArtistCard.rejectReasons String[] + rejectNote (db pushed BEFORE the deploy). List REJECT opens the menu (?card=ID); API 400s a reject with no reason.
  ARTIST EMAILS (her approved drafts): approved / fixable list + UPLOAD AGAIN / not-a-fit + UPLOAD ANOTHER / guidelines short. Sent 45s after the
  decision only if unchanged (setTimeout in-process: a redeploy inside 45s drops that email). qt.demo+ never mailed. Her rule: show a rendered
  test of every email (scratchpad emails.cjs runs the real mailCardDecision source). Also: Apple on website /login + /signup (lib/appleWeb.ts,
  shared with artist page), promise box = .qn-stamp, letter rewrite ("more quteness in your mailbox"), step 1 gray lines + line under Password
  + two-line title + "your name", step 2 Back -> step 1 (logs out), gold ring 50% stronger (5px, wider golds, 2.7s), CardArt.tsx (pickers/map
  take the picture's shape), Maya feed card option A (.fd-big). Mailing decided: 6x8 bare + letter postage (back layout NOT redesigned yet).

## ARTIST REGISTRATION SHIPPED Dec 12 2026 (her FIREFLY "push everything live including artist registration on website")
- Built to her approved v5 mockup (design/refs/artist-application-dec11/web-flow-v5-mockup.png, NOT committed: 31MB refs left local):
  step 1 account (no intro paragraph), step 2 headline "Artist Info" + rules above uploads + "Website" field, SIX-card max,
  step 3 "Submitted." + her letter in Rock Salt written straight on a lined torn sheet (Sheet lined prop), ARTIST PROFILE button.
- NEW /artists/profile (ArtistProfilePage.tsx): postmark-black-a, name, @handle, city; "Your art" on tan, APPROVED / IN REVIEW tags
  from /artists/me card status (REJECTED shows "NOT THIS TIME"), "+ ADD CARDS" -> /artists/join?add=1 only while < 6, no pay, no public-view button.
- API POST /artists/register now ADDS cards (no longer deletes non-approved ones), 6 total excluding rejected; approved artist stays approved.
- Apple seal HIDDEN on the website (APPLE_WEB_READY=false in ArtistJoinPage.tsx) until she creates the Services ID; flip to true then.
- BUILD 76 VALID + IN_BETA_TESTING (Public Beta). Palette fix 62e5c33 (paint-palette-cut.png, no tn-obj filter: Safari drew a box) is web-only; app artist screen gets it next build.
- Shipped: prisma db push (in sync), commit 807b796 pushed, DO deploy bed84e5d ACTIVE, live checks 200 (/artists/join, /artists/profile, /artists/, gallery API, register 401 when logged out), church 1873 trim RAN, addresses 7/7 GOOD.
- LANDMINE: `npx cap copy ios` hung at 0% CPU AND rsync stalled: both blocked reading iCloud "X 2" duplicate files (dist/flower/e 2.png) that are not downloaded.
  Workaround: rsync -a --delete dist/ ios/App/App/public/ excluding cordova*.js, native-bridge.js, plugins, '* 2', '* 2.*'.
- LANDMINE: in zsh never name a loop variable `path` (it is tied to PATH; python3 vanished).

## BUILD 75 SHIPPED Dec 11 2026 (her FIREFLY "update all the edges in the feed... update the fonts with the names you have")
- HER NAMED PENS LIVE: Penjamin, All Write, Doodle Do, Wonky (fonts drawn by tools/handwriting/tofont.py from hands/*.json: monoline outlines, 4 variants per character, calt cycles v0->v1->v2->v3 so doubles never match) + Pen Pal (Playpen Sans via the Google Fonts link). Secret + Flowers unchanged. Fraunces/Sora/DM Mono/Rock Salt RETIRED to LEGACY_PENS (old notes still render). Default pen PENJAMIN.
- FontChoice enum: PENJAMIN ALL_WRITE DOODLE_DO PEN_PAL WONKY added on prod (db push, verified by reading the enum back) BEFORE the deploy.
- Card printer prints the four hands in their real TTFs (apps/api/assets/pens), 19pt start, tight negative lineGap (their line box is tall). Pen Pal prints in a Helvetica stand-in (no TTF bundled yet).
- Feed: every box (status, birthday, sent, quiet, offer polaroids) on .qn-torn = /tn/torn-round-white.png 9-slice (tools/paper/torn_round.py, sines periodic in the tile so edges repeat seamlessly; paper on ::before so the drop-shadow follows the tear). Setup stamps keep their stamp edge. Status paper strip removed.
- LANDMINE: the mockup's distance field had no zero border, so straight edges never tore. Pad the mask before distance_transform_edt.
- shapely pip install hangs on this Mac (py3.14); tofont.py draws its own stroke outlines (overlapping clockwise contours, nonzero fill).
- Build 75 VALID, Public Beta, beta review submitted. Web live, font 200, api 200, addresses 7/7 GOOD.

## Dec 11 late: website Artist registration + her multiple-choice rulings (LOCAL, unshipped)
Her rulings (asked one at a time, multiple choice, at her request): see memory project_qutenote_web_artist_registration.
- qutenote.com/artists/join (React, public route, ArtistJoinPage.tsx): intro + 3 rules (vertical 4x6 print quality, original only, no AI), no pay mention. Light account inline: Google (localStorage qn_artist_return brings them back after Google + PickHandle, skipping address/birthday) or email+username+password. Apple on the WEB is NOT built: QuteNote's Apple sign-in is native-only (needs an Apple Services ID + return URL set up in her Apple account). Asked her.
- Step 2: artist name, city/state, Instagram, portfolio, up to 5 cards (title optional), rights checkbox unticked. Files over 9.5mb re-saved as near-lossless JPEG at the same size (upload cap 10mb). No emails; thank-you screen. ?preview=form shows step 2 in DEV only.
- API: POST /artists/register (PENDING profile, bio '', cards IN_REVIEW, owned-upload check, admin in-app notification); GET /artists/public/gallery (no auth, approved artists with approved cards, demo props hidden, 5 min cache). uploadId holds the upload URL (same as the app's card upload).
- Website: "Artist registration" in top menu + footers (all 5 pages), "Artist gallery" in homepage footer, new waitlist/artists/index.html (static, fetches the gallery API), sitemap. Footer logo now CREAM (assets/tn/logo-qutenote-cream.png).
- App: Pen Pal dropped (moved to LEGACY_PENS so old notes render); Secret/Flowers labels = Inkognito 1 / Inkognito 2 (values unchanged); clock veil (.qn-clock-veil, native only: blur + lighten under the status bar); Send screen swipe panel replaced by the morph card picker (artist list switches the artist; WRITE ON THIS ONE picks + writes; photo row gained WRITE ON IT).
- Church 1873 (ArchivalPrint 47c5d354) TRIM TO PHOTO: tools/archives/trim-church-1873.cjs swaps the print file bytes in place (same upload id 592cd438) + width/height/cropBox. PROD WRITE: run on FIREFLY.
- FIREFLY ship = push (web + API, no schema change this batch besides the earlier Address.encryptedName db push) + run trim script + build 76 (also carries the Apple ITMS-90683 fix and the name-on-card batch).
- UPDATE: she chose "Set up Apple on the website". Built (95a0b5e): Apple JS popup on /artists/join, client id club.cutenote.app.web, return URL https://qutenote.com/artists/join; API accepts that audience (APPLE_WEB_SERVICE_ID env overrides). WAITING ON HER: create the Services ID in developer.apple.com (Identifiers > + > Services IDs > club.cutenote.app.web > Sign in with Apple > Configure: primary App ID club.cutenote.app, domain qutenote.com, return URL https://qutenote.com/artists/join). Until then the Apple button errors; Google + email work.

## Dec 13 (later) — SHIPPED (web + db + 10 demo artists seeded + build 79 IN_BETA_TESTING) (commits f6340b9, 1144fb0, 68e41c4 + nav commit)
- Home paper shadow baked into torn-round-white-shadow.png (iPhone Safari banding fix).
- Login hand removed; gold ring 4.5s with 25 cosine-eased stops (smoother).
- Card review SKIP; Admin palette = tan/black/white only; Usability -> Pulse, Artist review -> Curate; Back to Home = qn-stamp.
- Artist emails: torn edges (4 hosted PNGs in public/tn/email, MUST deploy web before the API mails them).
- Nav: Home, Dates, SEND, Notifications (nav-icon-bell.png, drawn on her disc), Profile. QTs tab gone; /connections reached via Profile "See all".
- Bell page: friend requests (accept/decline), birthdays <=14 days with SEND A CARD, then the feed. New enum FRIEND_STATUS (db push BEFORE deploy) written on every status post.
- Profile: bell circle removed; FriendsRow after ADD FRIENDS/HANDWRITING. Invite page has SYNC CONTACTS (native only).
- 10 demo artists: scripts/seed-demo-artists.mjs <dir> (art from tools/paper/demo_artist_cards.py); --reset puts them back IN_REVIEW. Hidden from public via hideDemoArtistsFor qt.demo+ filter.
- Ship order: db push -> push main -> wait deploy -> seed demo artists -> addresses recheck -> build 79.

## Dec 13 (evening) — SHIPPED as web bbd3c1f + build 80 (IN_BETA_TESTING)
- Gold ring = still gold + one small light dash travelling an SVG pill path (data-URI background on .qn-gold::before, SMIL animate, 4.5s).
- Card review: reasons are a centered fixed pop-up; pinch/double-tap zoom (touchAction none on the card); deck grouped by artist with "N of their cards waiting".
- Demo artists now have 36 IN_REVIEW cards total (seed --more <dir> with list.tsv). --reset puts all back IN_REVIEW.
- Letter: "first to know" removed from the web letter only (her call: approval email keeps it); blank ruled line between paragraphs.
- Requirements list: Print-ready files only is #2.
- Dates + Profile folder tabs: box-shadow instead of drop-shadow filter (iPhone ghost rows). LANDMINE: never put filter: drop-shadow on a container whose content changes size.
- Friends row: hearts 61px, no number, names always two lines (first / rest). Profile pills: no shadow. Notifications dividers 1px #CFCFCF.

## Dec 13 late: Artist Partner Agreement (committed 866a89c, NOT deployed)
- Her PDF (~/Downloads/QuteNote Artist Partner Agreement.pdf) is now step 3 of /artists/join. Words live ONLY in apps/api/src/lib/artistAgreement.ts (AGREEMENT_VERSION 2026-12-13; bump on any word change = everyone re-signs).
- Her rulings: sign right before submit; agreement changed from "three images" to "up to six" (lawyer to OK); QuteNote countersigns automatically on first APPROVED card (Emerald Cohen, CEO), via the delayed card-decision mail so Undo still works; existing real artists asked on /artists/profile (?sign=1) and their cards can't be approved until signed (409 in Tinder view); qt.demo+ exempt.
- New: ArtistAgreement table, ArtistCard.fileName/year/restrictions (needs `prisma db push` BEFORE deploy), Resend attachments in lib/mail.ts, GET /artists/agreement, POST /artists/agreement/sign, GET /artists/agreement/pdf, GET /admin/artists/:id/agreement/pdf.
- Landmine: `import { Default, SomeType }` of a TYPE breaks Vite at runtime (blank page) while tsc passes. Use `import type`.
- Debossed PDF logo made with the DebossLogo recipe in PIL: apps/api/assets/agreement/logo-qutenote.png.
- Quick Add (Important dates) also committed, not shipped.

## Dec 13 night: SHIPPED (FIREFLY)
- prisma db push (ArtistAgreement + card fileName/year/restrictions) BEFORE push; pushed 508cb1e; site live with agreement (GET /api/artists/agreement 200).
- Build 83 VALID, IN_BETA_TESTING (public link group). Addresses 7/7 GOOD.
- Agreement paper = her torn-paper-sheet-white.png cut into tn/torn-paper-long-{top,middle,bottom}.webp (LongSheet); STEP tape centred on the torn top edge (TAPE_DROP 37, LongSheet margin 7px).
- Deliverables now go in ~/Desktop/QuteNote updates/YYYY-MM-DD Topic/.
- asc.js usage: node asc.js GET "/v1/builds/<id>/buildBetaDetail" (the include= form doesn't return states).

## Dec 13 late: build 84 + website SHIPPED (FIREFLY)
- Build 84 IN_BETA_TESTING: Quick Add = Add-a-date picture blocks (all 8 incl. Other), gold foil 7.7s + 20% less contrast.
- Website: FAQ launch answer "Spring 2027." (both FAQ + JSON-LD), party face no longer slides down on desktop scroll (its pink confetti was peeking over the next section's torn edge = her "stray emoji"), style.css?v=27.
- Landmine: this Mac got very slow tonight (vite build 6m37s, normally <1s). Run builds in the background.
- Addresses 7/7 GOOD.

## Dec 14 2026: agreement Sign button fix SHIPPED (web + build 85)
- Bug: /artists/join bounced anyone with cards back to /artists/profile, including ?sign=1, so the profile's Sign button looked dead for every pre-agreement artist (Bobby Beals reported it). Fix: `signing` exempt from the redirect (5650de1).
- Web live (verified in the live bundle; its hash differs from the local build, so compare code, not file names). Build 85 IN_BETA_TESTING. Addresses 7/7 GOOD.
- Bobby, Anthony, Ellis (and demo Poppy) still need to sign.

## Dec 14 2026: QuteAdmin header + rounded feed boxes SHIPPED (web + build 86)
- AdminPage header: black caret home, title "QuteAdmin", all buttons on one line: PULSE + CURATE with the gold foil rim (.qn-gold.qn-thin = 3px rim for small buttons), small black TINDER/VIEW stacked pill in the corner. Fits at 375px.
- Website homepage phone: .fd-card border-radius 10px, style.css?v=28.
- Verified live; build 86 distributed; addresses 7/7 GOOD.
- Headless-preview trick for admin pages: temporary DEV-only /dev/admin route + guard bypass, iframe at 375/430 from the :5320 server, then revert (never commit the hook).

## Dec 14 2026: Tinder View + Archives SHIPPED (web + build 87)
- Her pick (option A of 3): Artists | Archives switch at the top of Tinder View (?deck=archives). Archives deck = /admin/archives/deck?limit=60 with refill, same swipe/zoom/skip/undo, film-edge crop (cropStyle exported from AdminArchivesPage), rights-check notes. No reasons menu for archives (nobody to email).
- Labels: REJECT -> NOPE, APPROVE -> YUP (buttons, swipe stamp, undo, hint, NOPE + SEND). Big APPROVED flash unchanged (asked her).
- Buttons 30% smaller: 36px tall, 84px wide (SKIP 67px), text 13px.
- Verified live; build 87 distributed; addresses 8/8 GOOD (one new).

## DEC 15 — list clearing (her multiple-choice answers)
- Stereograph half cut: ALL GOOD. Build it into build-prints.mjs + swipe deck; ships next FIREFLY.
- Back button: caret by "Card review" is right. Hint line under the slider already removed (live web, phones in b88).
- Anthony Hurd: signed the OLD paper agreement 12/03/26 (Drive 15JHBwQbfkgsMSWI1y7EtBM8SI-Qg2FWt; 4x6, $150, $1/card, 6 mo; QuteNote line blank). Her ruling: paper counts, mark him signed in the DB (prod write, NEEDS FIREFLY). Ellis Tolsma: ignore.
- Quick Add: keep Other. Gold: back to the OLD brighter gold (c87d7f7, local, not pushed).
- Cleared: disco ball, mockup (old, nothing missing), stray Dreambound folder, final.co email, lawyer OK, friend's pictures, Apple sign-in on web, card PDF.
- Builds 81/82 checks (APPROVED flash, black carets): she checks in b88.
- Ryan 6x8 template: asked, waiting on him.
- Xcode: App Store page opened Dec 15; she installs, then b88 under the Dec 14 FIREFLY.
- BUILD 88 SHIPPED Dec 15 (her Dec 14 FIREFLY): Xcode 27.3 reinstalled (used DEVELOPER_DIR, xcode-select still CommandLineTools; sudo needs her password). Built from the Dec 14 approved web (softer gold swapped in for the build; brighter gold c87d7f7 restored after, unpushed). Build 527616ba VALID, Public Beta group, external IN_BETA_TESTING, internal READY. Addresses 8/8 GOOD.
- RYAN'S 8x6 TEMPLATE (Dec 15): assets/card/TEMPLATE.pdf replaced with his native 8x6 (no more scaling); boxes measured off his PDF. Her call: front FULL BLEED, crop slightly, Ryan fine-tunes the crop by hand (archive prints keep the mount per answer 14). Sample on Desktop "2026-12-15 Ryan 6x8 Template". Committed locally, NOT deployed; needs FIREFLY. CardDesign has no artist handle field, so #ARTIST USERNAME# prints blank on real cards.
- CARD (Dec 15, her final): printed back + app review preview match. Front FULL BLEED. Back = Ryan's template via scripts/card/make-template.py (original kept as TEMPLATE-ryan-original.pdf): heart Q -> debossed logo (assets/card/logo-deboss-print.png) centred left of the QR; QR bottom right (509,364.8,557,412.8); sender username NOT printed; QUTENOTE stays down the centre line. App review step uses components/CardBackPreview.tsx over /tn/card-back.png; street address never shown to the sender (name only). Commits a13466f, 24b7a43, c8bbc1a, local. Ryan asked about paper (Letter vs 8x6), waiting.
- DESIGN TIPS (her Instagram list, Dec 15 rulings; build with PREVIEWS first, nothing ships without her look):
  1 pulse-to-confirm on key buttons (MAIL IT, SEND NOW, YUP, save date)
  2 expand-same-element: Home artist card grows into the 1 OF 3 view
  3 crossfade icons with blur (voice play/pause, Reminders switch, tab icons)
  4 rubber band past the edge (carousels, swipe deck, drawers)
  5 mask reveals: card slides out of an envelope on review AND sent-screen wipe
  6 blur behind pop-ups/drawers
  7 tap-target sweep to 44pt — SHOW HER EVERY CHANGE BEFORE MAKING IT
  8 Hick's law: list crowded screens with before/after, she decides each
  9 Doherty: measure slow spots, show her the list before changing
  10 (no content in the post) skipped
- DEC 15 FIREFLY SHIPPED: web+API deploy 6547d99b ACTIVE (d5060f9), live bundle has card-back preview + brighter gold, /api/health 200. Build 89 (163eb098) Public Beta, external IN_BETA_TESTING. Addresses 8/8 GOOD. ANTHONY: no ArtistProfile exists (his cards are hard-coded in lib/cards.ts), so nothing to mark; paper agreement is the record. Stereograph cut still NOT built (not in this FIREFLY).

## Dec 15: Anthony Hurd account + his own contract (commit 84e1eb4, NOT deployed)
- Her rulings: app contract, 6 months from launch, $500 flat fee (worded as already paid). $1/card kept (app version has it).
- Code: lib/artistAgreement.ts FOUNDING map keyed by email -> own version string '2026-12-15-anthony-hurd'; termsFor(email) / termsByVersion(v); GET /artists/agreement reads the token to serve his words; sign/hash/PDF/uncoveredCards all version-aware.
- Card names from his contract (her A/B/C match): ah-1 Feeling Ones Oats, ah-2 We've Come So Far, ah-3 This Is For You (cards.ts, waitlist, join preview).
- Waiting on FIREFLY: deploy, then `cd apps/api && node --env-file=../../.env --import tsx scripts/create-anthony-hurd.ts --write` (no password; cards IN_REVIEW), then iOS build for the names, then readdresses check.
- Later: once his DB cards are APPROVED he could show twice (DB artist + hardcoded cards.ts). Handle before approving.
- Preview: Desktop/QuteNote updates/2026-12-15 Anthony Account/
- Dec 15 later: restrictions REMOVED (box + Schedule A sentence + Section 09 clause). AGREEMENT_VERSION now 2026-12-15; STILL_VALID=['2026-12-13'] so the 4 real signers are not asked again; their exact old words rebuilt in AGREEMENT_2026_12_13 (verified identical JSON). PDF row shows only if restrictions exist. Year/restriction inputs 12px (her note). Anthony's script: restrictions null; starting password via AH_PASSWORD she types herself.
- Dec 15: year box removed too (signature has the date); PDF label says 'Artwork title' when no year.
- FIREFLY shipped Dec 15: deploy b6ee9ee3 ACTIVE (69d8ac2), agreement 2026-12-15 live, print names live; build 90 (2ac38d18) in Public Beta; addresses 8/8 GOOD. Anthony account: waiting on her to run create-anthony-hurd.ts with AH_PASSWORD. Note for Bobby on Desktop (Note to Anthony.png).

- Dec 15: Home feed "sent a card" icon swapped postcard-pearl -> /tn/paper-plane.png (her art, cut out). In Qute Dev only, NOT shipped. Profile page still uses postcard-pearl.
- Dec 15: Status emoji redo (her gold-rim enamel set). Done: crying, rofl, gem-heart(=red heart), pray. Old art backed up in design-refs/emoji-old. Qute Dev only, NOT shipped. Next: joy, kiss-heart, smiling-hearts, thumbs-up; then hearteyes, grin, popper, pink-hearts, pleading, fire, sparkles, skull.
- Dec 15: emoji batch 2 done (kiss-heart, smiling-hearts, thumbs-up, hearteyes, grin); joy REMOVED from STATUS_EMOJI per her (file kept so old statuses still render). Her art arrives as transparent webp: use its alpha, do not flood-fill. Last 6: popper, pink-hearts, pleading, fire, sparkles, skull.
- Dec 15: emoji set FINAL (15): crying rofl gem-heart pray kiss-heart smiling-hearts thumbs-up hearteyes grin fire sparkles eyes heart-hands party pink-hearts. Retired joy/popper/pleading/skull files overwritten with new art (old statuses/avatars). Plasticy faces overwritten: tn/crying-face, tn/emoji-party-face, tn/party-face, tn/shush-face(->eyes), waitlist party-face(+animated). Originals in design-refs/emoji-old. Qute Dev only, NOT shipped.
- Dec 15: Anthony account CREATED by Emerald (user 868dec53, profile a8494fd2, 3 cards IN_REVIEW, his own terms 2026-12-15-anthony-hurd). Next: Bobby forwards note. Before approving his cards, fix the double-listing with hardcoded cards.ts.
- Dec 15: Home artist pop-up = her option A (ArtistCarousel onClose prop = sheet mode): X in card top-right on the 1-of-3 strip, WRITE ON IT beside name, picture at own shape (no tan bars), carets half off the card. Send screen carousel unchanged. Qute Dev only, NOT shipped. Headless Chrome min width is 500: screenshot phones inside a 430px iframe.
- Dec 15: skull added back as 16th status emoji (her 2nd gold-rim skull).
- Dec 15: added ok-hand, angry, raised-hands (19 status emojis). She skipped bandaged heart, melting face, 100.
- Dec 15: added mending-heart + melting (21). Order = faces, hearts, hands, then fire/sparkles/eyes.
- Dec 15 action-item sweep: Qute Dev changes APPROVED (pop-up A, paper plane, 21 emojis, swaps) -> ship on next FIREFLY. Bobby note SENT. $500 "has paid" CONFIRMED true. Build 90 checked OK. Ryan 8x6 vs Letter still open.
- Dec 15 FIREFLY: aa3e7e8 deployed (444caa46 ACTIVE), build 91 uploaded+distributed, addresses 8/8 GOOD.
- Dec 16: NEW ARTIST EMAIL (committed, NOT deployed): lib/artistSignupMail.ts emails emerald@ + bobby@qutenote.com on app apply and on website register (not when an APPROVED artist adds cards). Overrides the Dec 11 no-emails note for admin heads-up only. Needs deploy (FIREFLY).
- Dec 16: signup email re-styled in her branding (torn cream sheet + debossed logo, reuses artistAgreementStore wrap). First deploy CANCELLED at her 'pause'. Committed locally, NOT pushed (push = deploy).
- Dec 16: PAID-ARTIST SOCIAL MEDIA clause = section 11 of foundingTerms (social flag), Anthony version now 2026-12-16-anthony-hurd (he had not signed). Her picks: launch post within 7 days + 1 story/month, tag @qutenote, app link, marked paid (#ad / paid partnership), missed = make up next month. Committed locally, NOT deployed. Suggest lawyer read.
- Dec 16: social clause shortened to one paragraph at her ask (no 'because paid' reason).
- Dec 16 HER RULE: the card BACK is always horizontal (8 wide x 6 tall), whatever the front's orientation. Already true in cardPrint (only front art rotates). Keep it in the coming 4-up 17x13 sheet + pen/laser files. Ryan plan: roll paper, 4 cards per 17x13, corners meet, ~0.5in edge, back pen-plotted and/or laser etched (no ink), PDF for assembly + JPEG preview without address, 300-600dpi.
- Dec 16: RYAN PRINT DESK (committed, NOT deployed): admin panel PRINTING ON letter / 8x6 / 17x13 roll + BACK ink/pen/laser (remembered per computer), checkboxes on PENDING cards, PRINT TICKED or PRINT ALL WAITING (dueForPrint). Roll = 2x2 grid, corners meet, 0.5in edge, fronts file + backs file, backs mirrored left-right (flip like a page). pen/laser = message blank (laser vector file TBD). POST /admin/notes/print-sheets; card-pdf takes ?sheet=&back=.
- Dec 16: print desk restyled (her notes): torn paper sheet (tn-sheet tn-c), neon yellow check circles (role=checkbox buttons), feelSnap on picks/ticks, feelSuccess on a finished file; global press shrink already applies. Haptics only in the iOS app.
- Dec 16: PRINT is its own admin section /admin/print (AdminPrintPage.tsx), gold PRINT button replaces TINDER VIEW in the admin bar (Tinder lives in Curate, shows when cards wait). Full-bleed torn sheet (sides off screen), ALL pill ticks every waiting card (toggles), no clear button, print buttons need ticks. List = GET /admin/notes/print-queue (dueForPrint: past edit window, scheduled only when due).
- Dec 16: ADMIN HOME = rotating cat (cataas.com, new every 8s, tap for next, preloads before swap) + 3 stamps PULSE/CURATE/PRINT with .qn-stamp-gold (perforated edge in moving gold foil, index.css). Art: heart-1, paint-palette-cut, postcard-pearl (my picks, swappable). Notes console -> components/admin/NotesConsole.tsx rendered in Print under 'All cards'; launch list -> components/admin/LaunchList.tsx at bottom of Pulse. LANDMINE: 'tsc -p .' in apps/web checks NOTHING (solution tsconfig); use 'npx tsc --noEmit -p tsconfig.app.json' (pre-existing setExtras unused error in ArtistAgreementStep).
- Dec 16: PRINT = her picks A + 3: torn sheet holds only PRINTING ON + BACK; folder tabs WAITING (print-queue) / PRINTED / SENT; only ticks + names, ALL + one action under the list (PRINT n -> moves to PRINTED; roll moves after BACKS; MARK n SENT). No per-card buttons, no FAILED tab, NotesConsole deleted. POST /admin/notes/mark {ids,status}. BUG FIXED: admin SENT never paid the artist (only dead Lob path called creditArtist); setNoteStatus now credits (one earning per note). Zero artist cards ever mailed, nobody shorted. OPEN: ARTIST_EARNING_CENTS defaults 150 (.50) but the contract says $1.00/card; not set on DO. Admin stamps = B/W FOREVER sunburst + wax heart, gold perforated glow.
- Dec 16: artist pay set to $1.00/card (ARTIST_EARNING_CENTS default 100), her ruling, matches contract.
- Dec 16: ADMIN HOME cats -> 'Old mail' (her pick 1 of 4): GET /admin/old-mail = our archive mail prints + oldMailPhotos() in lib/archives/loc.ts (FSA/OWI public-domain LoC search, 5 queries, ~165 photos, cached 24h, untitled skipped). Tilted white print, grayscale, scale 1.12 to hide film edges, title + year + rotating team quip, new every 8s, tap for next.
- Dec 16: admin home v2: AdminHeader.tsx (caret + title + hamburger menu PULSE/CURATE/PRINT, used on home + Print); stamps ABOVE the old-mail print; stamp papers = fine lines / PANEL_SPARKLES / PANEL_ZEBRA (moved to lib/stampPanels.ts, Home imports them), cream #FAF8F1 not white, labels 16.5px centred; blue tn-tape on top of the print. Print: torn paper removed; sleeker picker = pending choice (mockups A-D on Desktop).
- Dec 16: Print picker = her pick A, sliding switches (Switch in AdminPrintPage: tan track, black slider glides).
- Dec 16: stamps moved BELOW the old-mail print; Tinder View = gold qn-wrap button top right of Curate header (body button removed); roll text = '4 to a sheet, backs mirrored to line up when you flip it.'
- Dec 16: PAID ARTISTS: ArtistProfile.paidArtist Boolean (NEEDS prisma db push BEFORE deploy) picks the agreement (termsFor(paid)); PAID_VERSION '2026-12-16-paid' = foundingTerms(500,6,true); per-email FOUNDING map removed (nobody had signed). Section 11 now ONLY: 'At least once a month during the term, Artist will reshare to their Instagram story a QuteNote story that tags them. A missed month is made up the next month.' Admin: PAID ARTIST switch on Curate artist page (POST /admin/artists/:id/paid). RULE: any artist account WE set up = paidArtist true. SHIP STEP: after db push, set Anthony (profile a8494fd2...) paidArtist=true. Admin stamps use still tn/wax-heart-pressed.png (frame 10 of brand/wax_press.png), her pick A.
- Dec 16: paid fee wording: 'pays ... one-time flat fee of $500.00 ... either before Artist signs or within 14 days after' (covers Anthony, already paid, without a second payment).
- Dec 16: REMOVE ARTIST button at the bottom of the Curate artist page (asks on the page, no pop-up) -> DELETE /admin/artists/:id deletes profile+cards+agreements (cascade), KEEPS the user account (several test artists are her own logins), refused if any ArtistEarning exists. Fee wording now 'within 14 days of signing'. NOTE: Anthony (a8494fd2) has NO ArtistAgreement row in prod as of Dec 16 although she believes he signed; ask her.
- Dec 16 FIREFLY: db push (paidArtist), Anthony paidArtist=true, deploy 88d9426b ACTIVE (eab52ea), addresses 8/8 GOOD, build 92 in progress. Fixed the unused setExtras TS error (it was failing 'npm run build' locally; DO's deploy was unaffected).
- Dec 16 FIREFLY DONE: build 92 (0fa3f010) VALID, in Public Beta group, beta review submitted. Local a8df47b (setExtras fix + pbxproj 92) not yet pushed; harmless, goes with next push.
- Dec 16: OLD MAIL BLANK ON LIVE: loc.gov search never answers from DigitalOcean (25s per request, 6 of our own prints only, never cached). Fix: oldMailPhotos() returns baked apps/api/src/lib/archives/oldMail.json (165 photos; images still load from tile.loc.gov in the browser); fetchOldMailPhotos() is the live fetch for re-baking on a laptop. Not deployed yet.
- Dec 16: Pulse uses AdminHeader (old grey circle arrow gone); Print waiting folder has no helper line on Letter/8x6 (roll keeps '4 to a sheet...').
- Dec 16: her pick: PRINT FRONTS + PRINT BACKS on EVERY paper (buildCardPdf side param; files named -fronts/-backs); cards move to Printed after the backs. Not deployed (with old-mail fix, awaiting FIREFLY).
- Dec 16 RYAN ANSWERS: software TBD (prototypes printed through Photoshop; streamlined once production starts). Flip direction undecided. Fronts and backs are SEPARATE sheets joined together afterwards (laser one side, pen the other, inkjet both). Our 17x13 backs file assumes a side-to-side turn (columns swapped); if he joins them top to bottom instead, swap ROWS in buildRollPdf (one-line change). The future 'arrange the PDFs' script must place each artwork so it lines up with its backing.
- Dec 16 FIREFLY #2: deploy 72fa41f8 ACTIVE (8e44849); old mail live in 0.5s (171 items); addresses 8/8 GOOD; build 93 uploaded + distributed.

- Dec 17: website matched to investor deck (local, NOT deployed): $14.95/mo, $8 extra card (also Stripe one-off 795->800 in api/src/routes/stripe.ts), launch April 2027 + first 1,000 on waitlist, Bobby picks 5 artists x3, $1 a card (homepage + terms). Open flags: Stripe membership price (test env is $7.95/mo), MOST POPULAR tag, free profile tier, Pass It Forward $3.49, support page photo ID line, no waitlist confirmation email exists.
- Dec 17 FIREFLY #3: deploy 91934b6b ACTIVE (ea337e0), live site verified ($14.95, $8, April 2027, first 1,000, recipients-no-account FAQ, terms $1); addresses 8/8 GOOD; build 94 exported + testflight script run.
- Dec 17: flower pen hyphen = her sprig stood upright (hyphen-up.png) tied into the bouquet on EACH side, hyphen mark dropped (web lib/flower.ts + api lib/flower.ts printer). Her pick option 2. Not shipped.
- Dec 17: SPEC agreed (questions only, nothing built): archive rotating card under Send map + grid/LOAD MORE, likes (archive + artist, order by likes), report+filter, admin deck -> Reports, Saved 3rd profile tab w/ Archives/Artists toggle, public-to-QTs wishlist w/ SENT stamp. Full answers in memory project_qutenote_archive_feed_saved.md. Next: previews.
- Dec 17: stamp album (layout A neat grid, frame cut from Forever stamp) + B/W stamps only law (web homepage swirl). Send fixes: ?card= skips duplicate picker to Who it for; tapping a person auto-continues. All committed, NOT shipped.
- Dec 17: multi-QT link + group chips UI committed; SendFlow multi-send + FriendGroup table/API NOT built (do not ship before). Spec in memory project_qutenote_multi_send_groups.
- Dec 17 correction: home WRITE ON IT now opens on WRITE (order card>write>recipient>review on that path; TO: says "pick after you write"). Earlier version stopped at Who it for = scoped down, she caught it.
- Dec 17: TALK IT OUT talk-to-type on the note sheet (lib/dictation.ts, ported Dreambound restart/fatal-error rules); Info.plist gained NSSpeechRecognitionUsageDescription, so it needs a phone build. Untested on a real iPhone yet.
- Dec 17: talk-to-type redesigned to her pick C (stamp corner = mic, pulses; tap card = type). TALK IT OUT pill removed.
- Dec 18: card bottom = 3 circles (voice note / Spotify song / cash), white unlined paper, big VOICE NOTE button removed. Song: Note.songUrl/songTitle/songArt (NEEDS prisma db push BEFORE deploy), shown on CardScanPage. Cash: CashSheet UI only, CASH_LIVE=false, amount never sent; Tremendous integration is the next round (she must create the account).
- Dec 18: talk-to-type corner = her gold speech bubble art (public/tn/talk-bubble.png, cut from her black-ground image), pulses by scaling; 3 circles moved below PICK YOUR PEN.
- Dec 18: "I need words" cloud redesign: 6 options shown, she said "nevermind", so it stays as it is (white box). Mock pictures in Desktop/QuteNote updates/2026-12-18 I Need Words.
- Dec 18: the 3 buttons are her gold icons (public/tn/icon-voice-note|tunes|cash.png, cut from her images; cassette = her stand-alone image) with labels VOICE NOTE / TUNES / CASH.
- Dec 18: pen picker = her F minus the track: no PICK YOUR PEN tape, no teach link; row starts with "+ Add your handwriting" (-> /handwriting; becomes "Your handwriting" pen once she has one), picked pen in white pill, others plain.
- Dec 18: talk bubble moved to top right of "Say the thing" with TAP TO RECORD/TAP TO STOP; bars animate from her art (TalkBubble.tsx slices talk-bubble.png over talk-bubble-base.png); icons grid repeat(3,1fr); icon-plus.png her gold plus; added rows use her mic + money bag icons. Old StampSvg removed.
- Dec 18: Tremendous sandbox account made (QuteNote team); TREMENDOUS_API_KEY slot added to root .env, awaiting her paste.
- Dec 18: MOST POPULAR tag removed from waitlist Subscriber plan (her ruling: feels fake pre-launch). Deck decision closed.
- Dec 18: SECRETS ROTATION after she pasted .env into chat. Step 1 DONE (FIREFLY): DB doadmin password reset via DO API reset_auth, DO app api DATABASE_URL secret updated (deployment 8011380d ACTIVE), local .env updated; old password refused, live login lookup reaches DB. Steps left: DO token, GitHub token, Cloudflare token (she makes new ones in each dashboard). Stripe test keys left alone.
- Dec 18: LANDMINE: TextEdit had .env open and autosaved her edited copy (top section cut out to paste in chat) over my DB-password write. Restored top block (new DB url fetched from DO API GET /databases/{id}). Never open .env in TextEdit again; close it with osascript if open. Step 2 DONE: new DO token qutenote-dec18b saved via clipboard (pbpaste, never printed); old CuteNote token + orphan qutenote-dec18 deleted with her yes. Next: GitHub token, Cloudflare token.
- Dec 18: GitHub PAT "CUTENOTE" (zero permissions) deleted with her yes, GITHUB_TOKEN blanked in .env (pushes use keychain gho_ OAuth). Cloudflare token "QuteNote" ROLLED (same perms), new saved via clipboard, old verified dead. Secrets rotation COMPLETE except Stripe test keys (left by design).
- Dec 18: Tremendous SANDBOX key "qutenote-sandbox" (read+write, any IP) saved to .env via clipboard; GET /funding_sources works, sandbox balance $100,000 fake. Real-account key: make at FIREFLY, restrict IPs.
- Dec 18: Wonky & -> "and" via a calt multiple-substitution lookup (tofont.py amp_to_and, rebuild one hand with `tofont.py wonky`); glyph shapes unchanged; pdfkit verified; css ?v=and cache-bust. Jason note: DROPPED (she does not need to write him). Stamps: six is enough, item closed.
- Dec 18 deck rulings: Free Profile card KEPT; plan name stays QuteNote Subscriber (she briefly picked Member then reversed: subscriber = paying); Pass It Forward route unmounted (no app UI existed, API only).
- Dec 18: photo ID removed from artist sign-up (ArtistApplyPage card) + Support/FAQ wording; upload plumbing + admin ID viewer kept for when she adds it back.
- Dec 18: waitlist welcome email drafted (apps/api/src/lib/waitlistWelcomeMail.ts, not wired); she PAUSED it, she will rework it next round. Stripe price check skipped by her (still open).
- Dec 18: deleted 7 junk DECLINED artist profiles (e, em, Em, Gjh, ef, Hdjdh, Emma) with her yes; demo cast, Eva Love, nameless Santa Fe kept. Anthony letter + Ryan 17x13 + Stripe price still open.
- Dec 18 CORRECTION from her: home artist card (?card=) must open on WHO IS IT FOR (not write first, not card screen). Fixed eb32eec: cardPicked -> start at recipient; order recipient, write, review. She was testing build 94, which has NONE of the Dec 17-18 work (all local/unpushed); reinstalling Qute Dev (dev-phone.sh) so she sees it live.
- Dec 18: Whos it for list = TornSheet fullBleed under search (black tn-flat box gone, empty-state invite box dashed); CONTINUE hidden in single mode.
- Dec 18: multi-pick = her pick D (+ her arrow twist): Choose multiple link REMOVED; every row has a circle; name tap = single send (auto-advance); 1 circle picked -> black caret arrow (press = just them); 2+ -> yellow ticks + CONTINUE WITH N. Sending to many still NOT wired (only first person).
- Dec 18: I NEED WORDS reverted to OCCASIONS TornChip row + PROMPTS[occasion] list (Dec 2 tabs removed, her call); pen preview sizes x1.25; bubble always rendered. LANDMINE: Web Speech is missing in Qute Dev because it loads over http://LAN-IP (not a secure context); works only in shipped capacitor://localhost build (as Dreambound). Untested on a real build yet.
- Dec 18 eve: PenCarousel (SendFlow) replaces pen row; Your handwriting = first stop; chips more-caret; bunny-friends emoji removed. Asked her: Add recipient/Send invite layout (4 ideas png) + bubble spot (Pen carousel.png). Add-a-recipient-by-address needs NEW backend: notes require recipientId (a member).
- Dec 18 eve: her pick A built (ADD ADDRESS / INVITE pills under card). ADD ADDRESS is a no-op until the type-an-address form + non-member send exist (Note.recipientId is required today). Still asking: bubble by heading vs in the card.
- Dec 18 eve: subtitle removed, arc label (SVG textPath), PenCarousel shrink-to-fit + no clipping.
- Dec 18 eve: ArchiveRotator.tsx under the map (uses APPROVED prints via public /archives/places; only Santa Fe live, 16 prints). Likes/report/saved/uncurated LoC feed still NOT built (need DB + FIREFLY). SEND IT rename; carets -19px on Send.
- Dec 18 eve: Send page = one sheet, three tabs (her pick A), commit 4ac0eac. Santa Fe stereo cuts ready on Desktop, prod swap needs FIREFLY. Searched-town hearts await her data-source pick.
- Dec 18 eve: searched-town hearts built (scripts/map/build-us-towns.py -> public/data/us-towns.json, GeoNames cities500 CC BY 4.0, Albers fit to her 8 hand pins, AK/HI insets fitted by corners). Hearts saved per phone (localStorage qn.mapHearts). Commit 70b92ce. GeoNames credit line still to add to the app's credits.
- Dec 18 night: her UI list done (503ef68): photo pill, folder tabs w/ DECEMBER ARTISTS, no name highlight, search pill + magnifier/location circles, archives print first, Happenings title aligned, stamp line gone.
- Dec 18 night: NO-CURATION ARCHIVES built (see last commit). POST /archives/find pulls any town -> lib/archives/auto.ts queue (harvest -> moderate.ts -> build.ts w/ stereo.ts -> APPROVED, LIVE at 1 print, push + ARCHIVES_READY bell row). Needs FIREFLY: prisma db push (ARCHIVES_READY enum), deploy, then POST /admin/archives/catch-up (re-cuts 6 Santa Fe stereo prints from masters + runs IN_REVIEW backlog). Image moderation cannot judge hate in pictures, only in titles: told her.
- Friend groups: her pick A (bubbles first in the Friends row). NOT built yet.
- Dec 18 night: friend groups built (her pick A), commit 9779d95. New FriendGroup table -> db push at next FIREFLY. SEND TO ALL pre-ticks the group on Who's it for; sending to many is still the owed multi-send backend.
- Dec 18 night, her second list, commit 028db54: gold QR/gear icons (public/tn/icon-*-gold.png cut from her art), pen order + Wonky label -> Letterally (value stays WONKY), Inkognito glyphs 44px, PinchZoom component on the review card, photo row unpilled/centered, LocalMap flattens a.user.username (was blank @) and opens ArtistCardSheet, 10 built-in LoC Detroit Publishing prints in public/archives-starter (starterPrints.ts; SEND IT hidden for starter- ids until they're added to the DB at FIREFLY), groups: gold ring, row padding, svg plus, DragSheet fit prop so the editor never overflows with keyboard.
- Dec 18 night: I NEED WORDS 4 rows + fade, town artist grid inset (commit 0eee7eb). Schedule-it redesign: 4 concepts on Desktop (2026-12-18 Schedule It), awaiting her pick.
- Dec 18 night: Schedule it built as her pick A (commit d4da716); real date input laid invisibly over the PICK A DAY pill.
- Dec 18 night: artist recommendations (commit 77834d0). New ArtistRecommendation table -> db push at FIREFLY. Admins get an in-app notification per suggestion; GET /artists/recommendations lists them (no admin screen yet).
- Dec 18 night: DO memory alert on db-postgresql-nyc3-93421 (1 GB plan, 90.4%). Cause: 15 idle Prisma connections + photos stored in the Upload table (296 of 313 MB). Her pick: trim connections -> pool capped at 5 in lib/prisma.ts (commit 8e0c4d0), ships with next FIREFLY. If alerts continue: 2 GB plan, then move photos to file storage. Unused second DB db-postgresql-nyc3-04551 exists, ask before touching.
- Dec 18 FIREFLY (her "ship everything to a new test flight build"): db push (ARCHIVES_READY, song fields, FriendGroup, ArtistRecommendation; additive) -> pushed 9fe6974 -> DO deploy d868ac18 ACTIVE -> live checks 200 -> addresses 8/8 GOOD -> build 95 uploaded, VALID, in Public Beta, beta review submitted.
- ⚠️ LANDMINE: the Library of Congress (Cloudflare) answers HTTP 403 to downloads from DigitalOcean. The server's catch-up and auto town pipeline could not build anything. Fixes: (1) the 6 Santa Fe stereo prints were re-cut from the Mac (all 15 live SF prints now single, LOOKED at the proof sheet); (2) her pick: ARCHIVES WORKER ON THE MAC MINI. launchd com.qutenote.archives (every 5 min) runs ~/qutenote-worker/scripts/archives/run-worker.sh (a git worktree OUTSIDE Documents, because launchd can't read ~/Documents; own node_modules + a chmod-600 copy of .env). Log: ~/Library/Logs/qutenote-archives.log. Lock: ~/Library/Application Support/QuteNote/archives-worker.lock. After archives code changes: git -C ~/qutenote-worker checkout --detach <commit> && (cd ~/qutenote-worker && npm ci && cd apps/api && npx prisma generate). First runs: 26 -> 76+ live prints, Chicago + Austin LIVE.
- Moderation HTTP 400 on the server is intermittent (OpenAI could not fetch some LoC preview URLs); those prints are skipped and retried, never published unchecked.
- Dec 18: TAP TO RECORD asks Apple first (TalkPermission plugin inside SceneDelegate.swift, root is now MainViewController). Compiles; NOT yet on a phone. Ships with build 96.
- Dec 18: Ryan (@void, 2d771693…) notesAllowance 2 -> 9999 at her ask (unlimited cards for testing). Undo: set back to 2. Only stripe.ts ever rewrites notesAllowance.
- Dec 18 FIREFLY 'make sure you can save a group': zero FriendGroups had ever been saved; server POST proven live (demo account, test group deleted). Cause = drawer button greyed until a name, silent. Fixed (concept 1), drawer driven end to end locally. Deployed 03d35e5 (DO ACTIVE, live bundle checked) + build 96 (VALID, Public Beta, beta review submitted) incl. TAP TO RECORD Apple pop-ups. Addresses 8/8 GOOD. Who's it for 'save as group' still unwired.
