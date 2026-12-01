# Home animation controls

Edit `homeMotion` near the beginning of `src/script.js` → `homeAnimation()`.
The numbered comment headings follow the animation from the first scene through
the final water rings. Each step has its own `start`, `duration`, and `ease`.

## Scroll distance and percentages

The animation starts when `[layout-start]` reaches the top of the viewport and
finishes when its bottom reaches the bottom of the viewport. Webflow owns the
authored section height and the two overlapping sticky layers. JavaScript trims
the unused tail from that height so the next section follows the completed finish.

`1` means the original authored scroll distance. `duration: 0.2` means 20% of that distance,
even inside a group. For a `450vh` section and a `100vh` viewport, the available
scroll distance is `350vh`.

The scroll clock ends with the last scrubbed step, currently `0.6085`. The section
keeps 60.85% of its original scrub distance, preserving the opening scene's pace.
The viewport and any mobile introduction overflow remain full-size. Refreshes
remeasure native sizing before trimming, and breakpoint cleanup restores it.
Keep endpoints at or before `1`; overruns warn and are cut off at that limit.

## Start positions and animation trains

A group's numeric `start` is a percentage of the full scroll. A step's numeric
`start` is an offset from its group's start, using the same units. For example,
a group at `0.3` with a step at `0.1` starts that step at 40% of the full scroll.

| Step position | Meaning |
| --- | --- |
| `0` | Start with the group |
| `"enter"` | Start with the named enter step |
| `"enter:end"` | Start after enter finishes |
| `"enter:end+=0.02"` | Start after enter, with a 2% scroll delay |
| `"<"` | Start with the previously added step |
| `">"` | Start after the previously added step |
| `">+=0.02"` | Start after the previous step, with a 2% delay |

Use a specific step name when movement and fading overlap. For example,
`"enter:end"` follows the movement even if the fade is shorter. Stagger is also
measured against the full scroll; it adds time across elements. `:end` includes
that stagger, so the next step waits for the whole step to finish.

To link groups, prefix the step with its group name. The finish group starts at
`"line:end"`; the line starts at `"drop.land:end"`. Changing the landing duration
moves the line and its following finish sequence together.

Example: make the clip take 20% of the authored scroll. The brackets start at
80% of the clip's duration and the content follows that start automatically:

```js
finish: {
  start: "line:end",
  clip: { start: 0, duration: 0.2, ease: "power1.in" },
  leftBracket: { start: "clip", clipProgress: 0.8, duration: 0.045, ease: "power1.in" },
  // Other finish steps remain here.
  content: { start: "leftBracket", duration: 0.04, ease: "power1.in" },
}
```

## Mobile scroll speed

The mobile/tablet lander no longer caps scroll speed or queued movement.
The former `homeMobile.scroll` controls and `limitHomeScrollSpeed()` controller
were removed on 1 December 2026. Touch scrolling uses the normal site setup;
the hero timeline remains directly scrubbed.

## Mobile outro

`homeOutroAnimation()` uses the native Webflow sticky layout and section height.
Its mobile timeline scrubs from `top top` to `bottom bottom`: the first 15% stays
light, the background fades to black through 75%, and the final 25% holds black
before the sticky frame releases. Scrolling back reverses the transition.
The existing drop crossfade follows that same scroll range. Artwork and button
positions remain authored in Webflow; the runtime does not move their elements.
Reduced motion shows the finished state without the sticky scroll sequence.

## Starting choreography

The opening scene/drop sequence reaches the clip at 42.8% of the authored range;
the finish completes at 60.85%. The opening cards, copy and logos rise together over the first 9% and
fade out together by 7%, when the second scene begins. There is no scroll-exit
stagger. Most movements and the opening fades use `power1.in`; the gradient
orbit and star rotation use `none` for a constant rate.

| Group | Initial start | Main behavior |
| --- | --- | --- |
| `firstScene` | 0% | Text and card framing rise through 9%; text clears by 7% |
| `cards`, `logos` | With the first scene, 0% | Rise through 9%; both clear by 7% |
| `secondScene` | After the opening fade, 7% | Enter through 13.5%, hold for 1.5%, then leave |
| `thirdScene` | After the second scene fades, 19% | Enter through 24% and remain until the clip |
| `gradientDots` | 2% | Form the ring, rotate, rise, merge |
| `drop` | When dots start fading | Form, land, then resize the drop |
| `landingRipple`, `line` | After landing, currently 30.8% | Water ripple and line drawing |
| `dropColours` | After resizing, currently 34.95% | Fill the drop and sharpen it |
| `finish` | After the line, currently 42.8% | Clip through 59.9%; brackets start at 56.48%, everything settles by 60.85% |
| `homeEndRipple` | When the clipped layer finishes fading, currently 59.33% | Play independently in seconds, adding no scroll distance |

`homeEndRipple.expand` controls growth from `fromScale: 0.08` to the native size
(`scale: 1`), over 1.2 seconds with 0.08-second stagger. Its reveal takes 0.35
seconds, with outer/middle/inner opacity 0.4/0.4/0.6. It keeps playing when the
user stops scrolling. Scrolling back before the layer fade completes resets it for the next entry;
it is killed on breakpoint cleanup. `finish.layerFade` starts with the brackets
and lasts 2.85% of the authored range, finishing before their 4.275% closing movement.
Desktop keeps the clip while this layer fades; mobile uses only the opacity transition.
The earlier landing ripple remains scrubbed. The flattened
ellipse dimensions, vertical offsets, thick borders and blur are authored in
Webflow, matching the selected Figma ellipses; JS does not replace that artwork
with shadows.

The page entrance uses the separate `homeEntrance` controls in seconds. Idle
card rotation and pointer dragging use `homeCardMotion`: the idle rate is 360
degrees per 48 seconds, with a 45-degree axis. `idle.scrollSpeedMultiplier: 3`
gradually triples rotation speed across the opening 9%, including while scrolling
or holding that scroll position. Idle advances directly; drag smoothing only
affects pointer input. Rotation stops after the existing card fade finishes.
`opacity.back/front/ease` defines
one continuous depth curve for every card, replacing fixed opacity tiers.
`layout.horizontalSpread: 1.12` spreads card positions left, keeping the right
edge anchored. `layout.verticalSpread: 0.6` raises the lower rows while keeping
the top anchored, clearing space above the logos. These change card positions,
not the shape of the cards. The layout is remeasured on ScrollTrigger refresh.
`framing.riseYRem: -18` adds a straight upward movement over the same 9%; there
is no scroll-driven move toward the viewport centre. `framing.scale` retains
the gradual reduction to 0.78. The scene transitions and landing ripple follow
scroll in both directions; only the final ripple plays independently.

`homeAlignment.endDropOffsetRem` positions the end mark relative to the gradient
line; `-0.75` raises its centre slightly above the line. The surrounding content
moves with it. Alignment is measured on refresh, without moving either sticky
wrapper or changing the section height.

Home Staged has a white-text nav inside the dark hero and a dark-text page nav.
The hero clip reveals the page nav naturally. `navTheme()` keeps the hero's theme
fixed and applies section themes (including the footer) to the page nav.

The final mark uses the exact paths from `logo-mark-source.svg` in matched
`0 0 304 271` SVG viewBoxes. The drop and brackets share one coordinate frame;
the drop settles from scale 2 to 1 so its final proportions match the supplied
logo. Native Webflow sizing scales the complete mark uniformly at each breakpoint.

## Preview and regression checks

Run the unit checks from the repo root:

```sh
node --test sites/imprint-engine/tests/*.test.mjs
```

Preview the published Webflow markup with local source changes:

```sh
node sites/imprint-engine/tests/preview-server.mjs
```

Open `http://127.0.0.1:4173`, then refresh after editing. This local server does
not publish or alter Webflow. `HOME_PREVIEW_HTML` can point to a saved staging
HTML response for repeatable offline-markup tests; linked libraries/assets still
load from their original CDNs.

The browser suite requires Playwright and Chrome:

```sh
node sites/imprint-engine/tests/home-scroll.browser.mjs
node sites/imprint-engine/tests/home-polish.browser.mjs
node sites/imprint-engine/tests/home-cards.browser.mjs
node sites/imprint-engine/tests/content-pop.browser.mjs
```

Use `PLAYWRIGHT_MODULE` for a separately installed Playwright module,
`HOME_TEST_CHROME` for a browser executable, and `HOME_TEST_OUTPUT` for reports
and screenshots. The suite checks reverse/jump consistency, fixed percentage
timing, pauses, fast wheel scrolling, sticky boundaries, responsive drop sizing,
breakpoint cleanup, and edits to chained timings. The polish suite additionally
checks card motion/opacity, actual nav hit-testing during the clip, end alignment,
and full-size gallery artwork during desktop and mobile expansion.
The card suite compares top/right anchors and logo clearance, checks resize
stability, measures rotation speed, and tests wheel scrolling and fade/reverse.

The second scene starts at `firstScene.fade:end`, immediately after all three
opening groups fade. Its entry and the third scene's entry expose `fromY`,
`fromScale` and `scale`; text enters from 0.9 and leaves toward 0.9. The final
scene's exit scale is `finish.textLeave`. Card upward travel is
`homeCardMotion.framing.riseYRem` (currently -18rem), eased over
`firstScene.sphere` while rotation continues and accelerates. The second scene
holds for 1.5% after entering; the third starts at `secondScene.hide:end`, without
waiting for the last invisible part of its upward movement.
