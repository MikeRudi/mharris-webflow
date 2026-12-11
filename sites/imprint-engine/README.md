# Imprint Engine

## Links

- Webflow: Imprint Engine v2
- Staging: https://imprint-engine-v2.webflow.io/

## Webflow loading

Production uses CSS and JavaScript exported as `.txt` files, uploaded to Webflow
and loaded through the site's custom code. The editable sources remain
`src/styles.css` and `src/script.js`.

For future custom-code changes:

1. Check which loader is active. Switch the testing site from uploaded snapshots
   to the GitHub development loader when needed, with Michael's authorization
   for any Webflow settings edits.
2. Edit the source files, push to GitHub, and review the changes.
3. Export fresh `custom-css.txt` and `custom-js.txt` copies to
   `C:/Users/miker/OneDrive/Desktop/imprint exports/`.
4. Michael uploads the new files and reconnects the uploaded URLs in site settings.
   Use one loading method at a time; never execute both script copies.

`webflow-custom-code.txt` retains the development head/footer setup. Its loader
resolves GitHub `main` once and fetches CSS and JS from that same commit, executing
after the deferred libraries and Webflow's jQuery are ready. Keep the existing
library scripts and page-specific embeds when switching the custom-code source.
Uploaded `.txt` assets should be fetched as text and injected as style/script
elements, as in the development loader, rather than relying on their MIME type
for direct stylesheet or script loading.

## Notes

- Desktop Safari and Firefox use soft CSS radial gradients on the homepage,
  keeping the existing desktop choreography without live blur filters.
  `homeSoftGradients()` fades the bottom glow, side colour pools and drop glow
  on the existing scroll clock. Only the drop uses two pre-blurred WebP images,
  embedded in the CSS so the uploaded text files remain self-contained.
  Chrome and tablet/phone behavior stay unchanged.

- Success Stories now uses the same Finsweet 2.7.1 search/topic filtering and
  responsive sidebar as Blog. Search stays above the dropdown in the same form.
  Each CMS card wrapper has native `success-stories-item` positioning so its
  absolute link cannot cover the sidebar or neighbouring cards. See
  [success-stories-filter-notes.md](success-stories-filter-notes.md) for setup and checks.

- Blog filters on tablet and phones use the existing native Webflow dropdown as
  an overlay. The filter wrapper stays sticky at 7rem; the absolute panel has
  its own vertical scroll area capped at `calc(100dvh - 10rem)`. Scroll isolation
  (`data-lenis-prevent`) belongs on the dropdown panel, not the whole wrapper.
  Opening and closing the filter keeps the results in the same document position.
  These styles are authored in Webflow at the medium breakpoint. Staging checks
  on 7 December 2026 at 991 and 390px confirmed internal panel scrolling without
  moving the page, stable results when toggling, and normal downward page scrolling.
  Search now sits above the toggle inside the same form and hides while the
  dropdown is open. Keep `fs-list-emptyfacet="hide"` on each topic checkbox
  CMS item wrapper, never on the whole form: Finsweet otherwise hides the form during
  result updates and interrupts typing by removing focus from the search input.
  Hide the CMS row rather than its inner label so empty rows do not leave gaps.
  The desktop sidebar has a native 18rem width and cannot shrink as results change;
  tablet and phones retain their full-width layout.

- SEO headings: add `seo-heading="h1"` through `seo-heading="h6"` to an
  individual text block. `seoHeadings()` runs wherever the attribute is present and changes
  its tag before site animations initialize, keeping attributes and child content.
  Existing matching headings are left intact; blank text, invalid values and nested headings
  are skipped. Heading size still comes from existing typography classes.
  Publish attribute changes in Webflow, then refresh staging. The converted tags
  appear in the rendered DOM, not the original HTML source.
  All 45 Solutions pages (Product, Service, Team, Industry and Use Case) use
  component-bound SEO heading props. Existing native heading-tag props remain preserved, while the new
  string props drive custom attributes (Webflow does not allow changing prop types).
  New controls live in each component's SEO group; their tooltip is exactly
  `h1, h2, h3, h4, h5, h6`. Split 6 pairs each item's label and heading in order.
  The original hidden text blocks replace the native headings in Page Header 01,
  Page Header Full Background and Accordion 04, keeping the original content bindings.
  Staging checks on 7 December 2026 confirmed one rendered H1 per Product page
  and unchanged heading typography, spacing and dimensions at 1440, 768 and 390px.
  The remaining 36 Solutions pages add 87 controls across 27 more components.
  Accordion 01 - Single uses the same item label/heading pairing as Split 6.
  Image + Copy Split, Image Cards 4, Page Header - Gifting, Teams and Page Header
  Form also use their original text blocks in place of native heading blocks.
  Teams reconnects its section title to the original Heading content prop and
  uses the native `teams-heading-spacing` utility to preserve its former H2
  margins (1.25rem above, 0.625rem below).
  The 36-page staging check also confirmed one rendered H1 per page, successful
  attribute conversions, no JavaScript errors, and unchanged heading typography,
  spacing and dimensions across 108 page/viewport combinations. The asynchronous
  HubSpot catalogue form title was checked separately after its form loaded.
  The next static-page pass covers 22 published pages: Home, Company, Resources,
  Wall of Love, Product and Contact/Support. Blog, Success Stories and all
  collection template pages are excluded. It adds 118 SEO controls across 33
  components and attributes to 19 headings authored directly on pages. Existing
  native Integration card H3s remain native, preserving their default margins.
  The homepage Stage 1 heading is its H1; later stages use H2s. Security &
  Compliance and the Rebate Calculator retain their instance-specific H1s.
  Decorative numbers, prices, rates, body descriptions and hidden icons are
  kept as non-heading text. Original content props, bindings and animation hooks
  are preserved. Checks covered 66 page/viewport combinations plus the homepage
  scrub forward/back at 1440, 768 and 390px and the asynchronous Contact form title.

- Navigation uses its own breakpoint: mobile through 1150px, desktop from 1151px.
  `src/styles.css` extends the native tablet nav styles into 992–1150px, while
  `src/script.js` uses the same cutoff for menu initialization, dropdowns and
  search. Other site breakpoints stay at 991/992px. Future native tablet nav
  style changes should also be reflected in the extension rules.

- All three Accordion 01 components have ten Item groups. A blank Label hides
  that item's selector and reveal on the published site through `accordionLabels()`.
  New items start with empty content. No separate Show Item toggle is needed.

- Accordion 01 – Single and Split now share the same one/two/three-image behavior.
  Each Item group has Card 1, Card 2, and Card 3 Heading/Paragraph/Image props.
  Use Single Image replaces the cards with the separate Single Image prop.
  With that toggle off and Card 2/3 Heading blank, the separate Single Image shows.
  Card 1 Image is used only inside the split cards, with at least two cards showing.
  Each item has one `ac-1-img-single` wrapper, bound only to Single Image.
  Filling either optional heading enables that card and the split layout. Native
  Webflow flex styles give two or three equal columns, stacked from tablet down.
  Existing component identities and prop IDs are retained. `accordionImageCards()`
  handles only visibility through `accord-gallery-panel`, `accord-gallery`,
  `accord-gallery-card`, `accord-gallery-heading`, `accord-gallery-override`,
  and the boolean prop binding `accord-use-single`.

- Accordion 01 – Split 6 has six Card Heading/Image pairs plus Use Single Image
  and Single Image in each Item group. Item 4 retains its existing image/default mode.
  A blank card heading removes that card; desktop counts 2/3 use one equal-width
  row, 4 uses two columns/two rows, and 6 keeps three columns/two rows. Tablet and
  phones retain the native two-column layout. Native Webflow owns card styling,
  the grid minimum height, and image ratio/padding; `accordionSplitCards()` only
  filters blank cards and switches between the native image and split grid.
  Hooks: `accord-split-panel`, `ac-1-split-6-grid`, `accord-split-card`,
  `accord-split-heading`, and `ac-1-img-single`.

- Typography is edited only in Webflow's **Hidden Classes** component. Its
  `typography-embed` controls `h-1` through `h-9` on desktop (992px and up).
  Native styles on `h-1`–`h-9`, `p-1`–`p-4`, and `b-1`–`b-2` control the other
  type settings and tablet/phone sizes. Tablet sizes are in rem; phone
  breakpoints inherit them unless a native phone override is set. Do not add
  font-size overrides to this site's head code, runtime CSS, or `mobile-type`
  hooks. The body's existing em layout scale is separate from these rem-based
  typography classes.
  Component/variant sizes must not override elements carrying these classes;
  the old text, FAQ, form, homepage, gallery and product-card overrides were
  cleared when consolidating typography on 24 November 2026.
- `gradientAnimations()` implements `gradient-animate="horizontal"`, `vertical`
  and `float`, plus `horizontal-2`, `vertical-2` and `float-2`, inside
  `gradient-animate="wrap"`. `vertical-2` and `float-2` double directional travel
  while keeping breathing and timing the same. `horizontal-2` has been reduced to the base horizontal travel range
  because its doubled viewport movement was too large.
  Gradients start without stagger and pause/resume together based on their
  wrapper's visibility, keeping horizontal colours and glows in sync.
  All travel is in viewport units: X uses `vw`, Y uses `vh`.
  Horizontal sweeps from -16vw to 30vw; vertical from -16vh to 30vh.
  Float uses -11vw to 13vw on X and 9vh to -12vh on Y. Viewport units remain in
  the animated transforms so they follow viewport resizing automatically.
  Vertical uses the Y axis. Float drifts independently
  on X (13 seconds each way) and Y (17 seconds), breathing from 90% to 110% on
  both axes.
  The earlier `gradient-animate-1` and
  `gradient-animate-wrap` hooks remain compatibility aliases while existing
  elements are renamed. GSAP animates the existing Webflow gradient elements
  through individual CSS translate/scale properties and motion custom properties.
  Code creates no elements, copies no backgrounds and never hides the authored
  gradients. Native backgrounds, blur, width, ratio, position and transforms
  (including -50% Y) remain authored in Webflow. An independent
  breath scales horizontal/vertical artwork from 72% to 135% over 7.5 seconds each
  way, using `sine.inOut`. Colours and
  fades stay in the authored gradient styles. Motion pauses when its wrapper
  is offscreen or the tab is hidden. Reduced motion keeps the native artwork
  static; cleanup restores original inline styles.
- `videoPlayMagnet()` adds a desktop cursor pull to `.initial-play` (or the
  existing `.video-initial-play`) inside `.video-wrap`. Its center follows the
  cursor directly over 0.35s, returning to its native position over 0.55s with
  `power2.out`. The same two axis tweens handle both directions from the current
  rendered position, so rapid leave/re-entry does not snap or restart from home.
  It resets on leave/click and skips touch pointers and reduced motion. Remove
  its desktop initializer to undo the trial. The matching `video-wrap` and
  `initial-play` attribute hooks also work.
- Flowplay opens in a fullscreen popup via `videoPopupAnimation()`. Add
  `video-popup-open="about-video"` to `.video-initial-play`. The fixed popup has
  `video-popup="about-video"` and `f-data-video="wrapper"`; its close control has
  `video-popup-close="true"`. Keep the video embed and existing Flowplay controls
  inside it, with their existing Flowplay attributes. Remove `video-intro` and
  `f-data-video="poster-button"` from the external initial play button.
  Set the popup's native position to fixed, inset 0, z-index above navigation,
  background and flex alignment in Webflow, then display None. Code opens it as
  Flex, fading in over 0.3s and out over 0.2s (`power1.in`). Controls are visible
  throughout playback and pause; keep their native display enabled. Play requests
  true browser fullscreen for the whole player, with navigation UI hidden where
  supported. Missing or rejected fullscreen support keeps the same fixed popup
  as the fallback. Closing exits fullscreen; Escape or the browser's fullscreen
  exit also closes the popup. All exits pause without rewinding and restore page
  scrolling and trigger focus.
  While open, the entire player wrapper moves to body to escape transformed
  ancestors, then returns to its original position. Use standalone popup styles.
  Use matching, unique hook values for additional players.
- IEX Feature Comparison uses native Webflow layout and a sticky four-plan header
  for every category, including Eco System (the existing `stores` filter hook).
  Its native Collection List reads IEX Pricing Tables. `featureComparison()`
  filters categories, moves the underline, highlights columns and syncs horizontal
  scrolling. Runtime hover colours match the plan cards: Free purple, Starter
  orange, Growth cyan and Partnership violet. Eco System accepts the CMS labels
  `Eco System`, `Ecosystem` and the legacy `IEX Stores (Add-On)`.
  `featureDetails()` opens the native popup from CMS Feature Details. Empty
  details leave the feature name unlinked, matching the old Stores table.
  See `iex-pricing-table.md` for CMS fields and the source-data audit.
- Careers benefits no longer needs a component embed. `careerBenefits()` uses
  `.career-benefits`, `.career-benefits-track` and `.career-benefit-card`, creates
  the draggable scrollbar on desktop only, and keeps the normal vertical page scroll active.
  Tablet and phones stack full-width cards vertically without stepped offsets,
  custom dragging or a generated scrollbar. Both overflow axes are hidden.
  Switching to mobile resets the track's scroll position.
  Its migrated CSS includes glass cards, stepped offsets and 2.6rem scrollbar
  side margins. Cards move by dragging or the range control, without wheel handling.
- Custom Products uses native reusable components and instant category/decoration
  filters. See `custom-products-notes.txt` for the component IDs, props and checks.
- Keep this site's custom code inside this site folder.
- Copy snippets into this site before adapting them.
- Custom code selects elements by attributes; see `attribute-hooks.md` when
  adding or duplicating elements in Webflow. Keep state classes for styling.
- Edit `homeMotion` inside `homeAnimation()` to tune the home scroll sequence.
  See [home-animation.md](home-animation.md) for percentages, linked starts,
  grouped controls, and the local staging preview.
- The 13 lander card positions use native lists from **Homepage Lander Cards**.
  Edit the collection's Name and Image fields, then publish. Each position selects
  one record; adding a CMS item alone does not add another animated position.
  See `webflow-notes.md` for the list structure and item mapping.

## Homepage mobile — 20 October 2026

The supplied `Website.png` and `Frame 2147236654/6655/6656.png` are the mobile
references. The original `homeAnimation()` now runs below 992px as well as on
desktop. It retains its percentage scrub controls, separate entrance and idle
card rotation; the static mobile card slider has been removed.

`homeMobile` at the top of `homeAnimation()` owns mobile framing in rem:
opening/scene heights, logo clearance, artwork framing, card placement and final
drop size. It measures the actual text/logo heights so short screens can scroll
through the opening content before scrubbing. Mobile/tablet scrolling is no longer
speed-limited by the lander; the custom swipe cap was removed on 1 December 2026.
Breakpoint cleanup restores the desktop SVG geometry and attributes.

Layout, spacing, gradients and image positioning are native Webflow styles.
The homepage uses one original Accordion 01 - Single and one original Teams
component at every breakpoint, preserving their props and instance overrides.
The separate mobile copies and their responsive wrappers were removed on
21 October. Adapt components internally; do not duplicate them for mobile.
Mobile dimensions use rem. The lander uses the stable large viewport (`100lvh`)
for its scene height and overlap, so it fills the screen when browser chrome
collapses without locking in the smaller visible height. Only actual large-
viewport resizing refreshes framing. The menu uses the dynamic viewport independently.
The opening copy fits its buttons against `100svh` without changing its animation.
Mobile gradients use three fixed states: a bottom glow, a soft colour pool and
the finished drop. They crossfade on the existing scroll clock; gradient orbit,
shape morphing, drop travel/scale and blur animation remain desktop-only.
On mobile/tablet, the final transition fades the hero instead of animating its
clip path; desktop keeps the wipe. Timing remains in `homeMotion.finish.clip`.

Teams uses the original floating-circle layout and physics, with persona photos
only. The November review restored its four circle groups and breakpoint-specific
visibility. Touch holds reveal connected photos until release, retaining the
existing drag and release fade. The mobile team list is one full-width column. Accordion
03 switches instantly on mobile; desktop keeps its existing animation.

## Homepage — 3 November 2026

The November 3 Figma homepage is implemented for review on Webflow staging.
See `homepage-november-3-report.txt` for component IDs, editable content and QA.

- Teams preserves its component and original content props, binds persona image
  props to the restored circles, and has six content items in a three-column
  desktop grid. Item 6 uses Lorem ipsum for review.
- Country Tiles is a native component with six image, heading and rich-text
  prop groups. It follows the lander and adapts to three, two and one columns.
- `compareGradientAnimation()` changes the cursor gradient between the original
  turquoise on the right and red on the left in 0.1 seconds.
- `testimonialEnvelopeAnimation()` starts with the red, grey and white notes
  inside the open envelope, then spreads into 15 editable cards. The envelope is
  absolute behind the carousel and stays fixed while cards scroll over it. The
  scrub starts at section top at 70% and ends with the carousel centered in the
  viewport. Swipe, arrows and dragging loop in both directions by recycling the
  original 15 cards. The reveal never reverses while visible; leaving the viewport
  resets the letter instantly so it opens forward again on entry from either side.
  Arrows are always available; an early click finishes the reveal first.
  The heading, paragraph and CTA sit above the envelope and stay visible from
  the start; arrows retain their position beside the carousel.
  No duplicate props or progress bar are added.
- `homeOutroAnimation()` reverses the lander's drop/clip/line sequence within a
  native sticky layout on desktop. Tablet/phones use a content-height column,
  with copy above the artwork and both drop versions sharing the artwork's centre.
  A visibility observer starts a 0.65s background/text fade and 0.45s drop crossfade
  when half the artwork is visible. Mobile skips viewport-based scene heights,
  sticky pinning, ScrollTrigger scrubbing, line retraction and blurred ripples;
  its transition plays once per page load. Cleanup restores the original gradient
  parent and native styles when returning to desktop.
  Mobile uses one readable copy layer; desktop
  clips a white copy layer over the original black copy. Both copies share props
  and sit on the left. The gradient drop includes the lander's star reflection.
  The line lives inside the black clip, so it is hidden on the white background.
  The FAQ overlaps the section tail and enters near the end of the clip reveal.
- Both homepage clip sections span the viewport on wide screens: the opening
  lander removes its width cap and the closing section extends outside page-content.
  Their clip measurements continue to use the actual expanded scene dimensions.
- Accordion 04 has a Black Background variant, applied to the homepage instance.
  Its background extends to both viewport edges outside the capped content wrapper.
- `navigationSearch()` expands the desktop input to 8rem and groups existing
  navigation links by page category. Close clears the query and collapses search.
  Desktop search locks page scrolling; mobile reuses the menu's existing lock.
  Only the results panel scrolls while search is open.

The additional testimonial slots repeat the supplied examples as editable
defaults. This implementation does not record Michael's final tracker approval.

Tablet (991px and below) is the first mobile layer. The lander uses the same
centred card arrangement on tablet and phone. Tablet uses larger tile images,
wider `text-ch` copy and eight logos per row at the viewport bottom; phones
retain four logos per row. `homeMobile.tablet` owns the tablet copy and logo controls.
The shared nav opens as a full-screen white, single-column menu. Submenus cover
the main options and have a Back control; all mobile menu changes are instant.
While open, the original nav temporarily moves outside the hero clip, then
returns to its component position on close. Links and props are never cloned.

As of 16 November 2026, CSS and JavaScript use Webflow's native breakpoints:
991px and below for tablet/mobile, and 992px and above for desktop. The generated
tablet extension has been removed; no synchronization step is needed.
The menu header stays white above scrolling items, with inset dividers and
bottom-aligned actions. Smaller mobile tiles keep readable labels and fade out
at the back; their stacking order stays fixed on desktop and mobile to avoid snaps.

`mobileHomepageDetails()` handles the mobile footer Submit label, with cleanup.
The separate drop-text section retains its desktop outlined drop on mobile. The home animation retains
the desktop outlined drop and proportionate brackets at a smaller native size.
Both ripple positions follow their drop; the final scene aligns with the clip
and completes before Form 1 enters. The small `[mobile-type]`
CSS rules select saved typography sizes where the existing body typography
embed otherwise overrides native breakpoint sizes. Text wrapping continues to
use `text-ch`; short drop headings retain their authored character limits.

Webflow's original Gilroy 700 face resolves to ExtraBold. The separate native
Gilroy Mobile font family uses the actual Regular, SemiBold and Bold files,
leaving the desktop registration intact.

The existing process photograph and current CMS logo records are retained.
The exported mobile reference shows a different laptop photograph, which is
not in the available page assets. Final mobile approval remains with Michael;
Mobile is unchecked in the tracker.

Published checks: `node sites/imprint-engine/tests/home-mobile-staging.browser.mjs`.
Set `PLAYWRIGHT_MODULE` if Playwright is outside local node_modules and
`HOME_TEST_OUTPUT` to choose the screenshot/report folder. The test uses a
headless Chrome touch context and checks native swipe scrolling, reversible
scrub, short phones, tablet/desktop transitions, navigation, tabs, cards,
process accordion, FAQ and envelope. It does not submit forms.

## Solutions by Product mobile — 21 October 2026

Page Header 01 stacks its artwork above the existing content below 992px.
The optional `Mobile Image` and `Use Mobile Image` content props select square
assets on Product overview, Merchandise, Kits, Events, Print and Packaging.
Apparel also uses a square mobile reframe. Signage and Custom Products have text-only
headers. All existing content props remain shared.
The square asset is saved in the overview's local `webflow-ready` asset folder
as `product-header-mobile-square.png`; Webflow serves its optimized WebP version.
The five additional reframes and their image-editing prompts are saved in each
page's `webflow-ready` folder as `<page>-header-mobile-square.png` and the sibling
`-prompt.txt`. The parent Solutions by Product export folder also holds
`mobile-hero-updates-2026-10-21.json`, with asset IDs and the prior instance values.
These were made with the built-in image editor and compressed to WebP in Webflow.
Only mobile image props changed; the desktop image props retain their originals.

Native mobile styles give Logo List six columns / three rows, Split 6 two equal
columns of three evenly spaced cards, Shop Slider two visible cards plus part of the third, Hoodie
a rem-sized contained image, and Tiles 1 landscape 3:2 images with matching content
insets. Sections use 1.25rem side padding; the Split 6 tab strip stays edge-to-edge,
with that padding applied only to its content below. The main 18px paragraphs opt into the
saved 16px p-2 mobile size. Desktop section geometry was unchanged in staging.
Phone and tablet staging checks passed; mobile approval remains with Michael.
Shop Slider's mobile background uses contain sizing inside the section height,
positioned behind the cards, rather than enlarging the artwork to cover a tall frame.

Accordion 06 uses the Product overview's pale tab background and single horizontally
scrolling row below 992px. Its native `accord-06-marker` reuses the existing
`active-marker` behavior; the desktop underlines remain on desktop. Tab labels
and content bindings remain on the original component.

## Services and Apparel mobile — 21 October 2026

Apparel, the Services overview and all five Service detail pages now select their
own square artwork through Page Header 01's existing Mobile Image and Use Mobile
Image props. Desktop image props are unchanged. The built-in image editor reframed
the existing artwork; originals, square PNGs and prompts are saved in each page's
`webflow-ready` folder. Webflow serves optimized WebP files. The Services export
folder contains `mobile-updates-2026-10-21.json` with asset IDs and prior prop values.

Accordion 01 - Services reuses the Split 6 mobile content padding and typography.
Its horizontal tab strip has the pale background and no outer page inset. Its
three-item panels stack evenly, including the separate Photography benefits panel.
Native responsive overrides keep Service headers consistent with Page Header 01
on phones and tablets. The detail-page Accordion 06 instances retain their shared
horizontal mobile tabs. Mobile approval remains unchecked for Michael's review.

## Wall of Love CMS — 24 November 2026

Wall of Love Grid uses the Testimonials CMS collection for image, label and author.
Its native `Testimonials` selection prop controls which cards appear and their order
on each component instance. The initial selection is 01–29; newly created CMS items
must be added to that selection. The original individual card props were removed;
the section Heading and Description props remain.

`wallCmsLayout()` applies a repeatable desktop composition through `wall-cms-grid`
and `wall-cms-card` hooks. It varies each row's left inset within the available space
and staggers cards vertically where a row has multiple cards. Image loading and
resizing recalculate the rows. At tablet and phone sizes it restores native margins.
Card styling and image sizing remain editable in Webflow.

## Animation regression checks

See [homepage-design.md](homepage-design.md) for native Webflow styling,
reference matching and the page-specific FAQ. Run
`node sites/imprint-engine/tests/homepage-design.browser.mjs` for its desktop,
tablet, mobile and keyboard checks.

See [animation-controls.md](animation-controls.md) for the other functions'
control groups, timing units, footer rendering and keyboard behavior.

Run `node --test sites/imprint-engine/tests/*.test.mjs` from the repo
root. The tests use GSAP 3.15.0 (fetched from the pinned CDN if not installed)
to check grouped percentage timing, linked starts and stagger, reversal,
responsive em-based gradient-droplet sizing, clip geometry, and the independent
drop-text ripple trigger, purple settling, reversal, and cleanup. Flex-grow gallery checks
cover initial active state, hover interruption, keyboard/tap selection, scoped
class changes, animation timing, and cleanup.
Run `node sites/imprint-engine/tests/home-scroll.browser.mjs` with Playwright
and Chrome for the home animation's browser checks. These cover pauses,
forward/reverse/jump consistency, fast scrolling, sticky boundaries, responsive
sizes, breakpoint cleanup, and changes to timing controls. See
[home-animation.md](home-animation.md) for setup and report options.

Run `node sites/imprint-engine/tests/home-polish.browser.mjs` for continuous
card motion/opacity, nav clipping and footer themes, end-drop alignment, and
gallery image sizing through desktop/mobile expansion and resize.

Run `node sites/imprint-engine/tests/home-cards.browser.mjs` for card placement,
logo clearance, stable resize, scroll-accelerated rotation and fade/reverse.

Run `node sites/imprint-engine/tests/site-interactions.browser.mjs` for keyboard
and rapid-selection checks, repeated initialization, footer visibility/idle
work, reduced motion, breakpoint changes, and complete cleanup.
