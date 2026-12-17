# Console Records and Search

How a record's detail names and orders what it draws, how a reference field chooses a record from a tree, and how the one console search finds a record or a screen.

## Record detail

`RecordDetail` draws its notices above the body, under the head, with or without tabs: a notice explains the fields beneath it, so it is read first. A head figure takes its name from the field it draws: `contract.headFigures(fields, row)` returns `{ key, label, value }` for each contract field, with the label the list's column and the page's tile use, so one value has one name in every language and a screen writes no catalogue key for it. A figure that is not a field of the record (a share over two fields, a meter) is written as a `RecordHeadFigure` with its own label. A section is named for what it adds to the head, not for the field it holds: a section called "Value" holding a field "Value", or "Cost" under a head figure "Cost", draws the same value twice.

A tab may hold several sub-collections of one subject instead of one: `lists` takes them, each with its key, its name, its list and its own verbs, and draws one at a time under the tab's sections, chosen on a segmented control that names each with its count. The tab's figure is then the sum of their counts unless the tab gives its own `count` (the requests that wait) or `null` for none, and `defaultList` names the list chosen first. A record whose collections would outgrow one strip of tabs keeps its strip short this way: a person's terms and signatures under one tab, their permits and documents under another.

## Choosing a record from a tree

A reference field whose records sort under a tree (the staff of an organization) takes `browse` beside its `search`: the field keeps its typing search and gains a button that opens `RecordBrowseDialog`. The dialog lists the records of the node chosen on the tree, the nodes under it included, and searches by text within that node. While the node holds nothing the text matches, it says how many rows match over every node and offers to look there; it never widens the search by itself. A row names its nodes with those under the chosen node first and the rest counted, every name in its tooltip, and can carry a detail, a note and why it cannot be chosen.

- **One or several**: `reference` confirms one row; `referenceMulti` checks rows and confirms them together, capped by `limit`, the choice shown as chips in the footer.
- **Where it opens**: on the node `initialScope` names for the values the field holds (the picked person's department), else on the whole tree.
- **The rows**: `useRows` answers a request of node and text with rows, a loading flag and, where the server pages, `hasMore` and `onMore`; `localBrowseRows` answers it from a list held whole (candidates the server judged at once).
- **On a phone** the tree is a step of its own: the rows pane opens with a button naming the chosen node, which leads back to the tree.
- **A generated form** hands it through `useRecordContract`'s `browses` (field → `RecordBrowse`), as it hands `searches`.

## Console search

The console has one search, a shell part rather than a routed screen. The top bar's search field, the phone bar's search glyph (`ConsolePhoneSearchButton` in `ConsolePhoneShell`'s `actions`) and ⌘K or Ctrl+K open one palette, `ConsoleCommandPalette`, wired by `useConsoleSearch` (`/shell`); the `app-shell` template mounts it once per window.

- **Who and what for**: an operator who knows a name, a code or a screen and wants that record or screen without walking the menu.
- **Reading order while typing**: the destinations the account may open (the menu after its gates, matched on the entry and its group, Hangul initials included), then one group per record source that matched, then the actions. Before anything is typed: the reader's recents (the last eight records and screens opened, per account in the browser), then the destinations and the actions.
- **A record group** is a list the account may open (`FederatedSearchSource`): its name, its mark, at most five rows (a title in the interface language, never an id, and a second line of one to three values), and a last row opening the list searched for the same text (`<route>?q=<text>`; `CrudPage` types `q` into the list's search box). A group still asking says so in its own line; a failed group says so in its own line while the others stand; a text no source holds names the text.
- **Asking**: two or more characters, 250 ms after the last key, every allowed source at once. A newer text cancels the older requests through their signal, and an older answer that arrives anyway is dropped. A rejected request, an envelope that is not a success, and a body that is not a list of rows are the source failing. A text of Hangul initials only matches commands locally and asks no source.
- **The header row** is the search glyph, the field and the Esc keycap, padded as the panel is and closed by one bottom rule. The field draws no border and no focus ring: it holds the keys while the palette stands open, and the panel and the caret say where focus is. The result rows show the keyboard's place with the selected row's fill.
- **Keys**: arrows move, Enter opens, ⌘ or Ctrl with Enter opens a record or a screen in a new tab (at the route under the path the app is mounted at, which the router adapter's `buildHref` gives), Esc closes and focus returns to the control that opened the palette; the field is a combobox over a listbox, and Tab stays in the dialog.
- **Where each part lives**: `createFederatedSearch` and `useFederatedSearch` (`/shell`) know no entity; a product declares its sources, one per list, from its generated search calls, and the shell's `search` parts hand them, the recents key and the product's actions to `useConsoleSearch`.

> **Previous:** [Console Lists](/en/core-concepts/console-lists.md) · **Next:** [Screen Templates](/en/core-concepts/screen-templates.md)

---

<p class="page-source"><a href="https://github.com/simplix-framework/simplix-react-ui-kits/blob/main/docs/en/core-concepts/console-records-and-search.md" target="_blank" rel="noopener noreferrer">Edit on GitHub</a></p>
