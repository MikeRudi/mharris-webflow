# Success Stories filters — 7 December 2026

Page: https://imprint-engine-v2.webflow.io/customers/success-stories

Webflow page ID: `6ace1d5360f44fc0dab413e8`.

## Root cause

The absolute `.success-stories-card-link` was a sibling of the positioned inner
card, inside an unpositioned CMS item. Its hit area covered the page, including
the sidebar. Native `success-stories-item` now positions each outer CMS item
relatively, containing its link. Existing content, URLs, CMS bindings and hover
hooks are preserved.

## Filter setup

- Page head loads the same Finsweet Attributes 2.7.1 module as Blog.
- The root no longer has `article-list`, so the old `articleListing()` behaviour
  does not compete with Finsweet. Other legacy article attributes are inert.
- The form has `fs-list-element="filters"`. Its existing search and dropdown
  stay inside that one form. Search sits above the dropdown and hides when open.
- Search targets `name,author,topic`; each story title, author and topic has the
  corresponding field attribute.
- Topic checkbox `fs-list-value` is bound to the Topics CMS Name field. The
  checkbox uses `fs-list-field="topic"`.
- `fs-list-emptyfacet="hide"` belongs on the whole topic CMS item, not the form
  or inner label, preserving focus and avoiding blank topic rows.
- The story grid has `fs-list-element="list"`, `fs-list-load="all"`,
  `fs-list-showquery="true"` and `fs-list-debounce="200"`.
- All eight current stories display together. The obsolete separate More
  control is hidden. Revisit native pagination if the collection grows beyond
  the current native CMS query limit.
- The existing custom empty message and Clear all links use Finsweet attributes.

## Shared responsive behaviour

The sidebar uses native `blog-filter`, `blog-filter-form`, `blog-filter-list`
and `int-dir-search` styles. The Success Stories desktop grid reserves 18rem
for the sidebar, with a single stacked column from tablet down.

Existing shared runtime CSS/JS provides the borderless full-width open dropdown,
180-degree arrow rotation, fixed label/arrow alignment, 70% white backdrop with
5px background blur, navigation above the backdrop, and automatic alignment to
the native sticky top before the open panel paints. Phone panel height follows
the visible viewport bottom. Tablet retains its natural capped panel height.

Cards retain `line-hover-item`, `line-hover` and `btn-2-arrow`, matching the blog
underline and arrow hover animation.

## Staging verification

Checked at 1440, 991, 768, 390 and 320px:

- Pointer interaction reaches search and checkbox controls.
- Typing Walmart keeps focus and returns the two matching stories.
- Logistics returns the two matching stories based on their CMS topics.
- Clear all restores eight stories; an unmatched query shows the empty state.
- Desktop sidebar width remains 288px before and after searching.
- Tablet/phone opening aligns the toggle to its native 80px sticky top and hides
  search. The 70%/5px backdrop and navigation layering are present.
- Phone panels end at the viewport bottom.
- No page JavaScript errors were recorded.

Michael's tracker/mobile approval status was not changed.
