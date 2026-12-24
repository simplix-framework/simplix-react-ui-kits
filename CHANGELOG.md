# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com),
and this project adheres to [Semantic Versioning](https://semver.org).

Every package of this repository is released together, under one version. The topmost section is
always the next version, marked `Unreleased`. The release workflow stamps it with the released
version and date, then opens a fresh `Unreleased` section for the following development version.

## [0.1.10] - Unreleased

### Changed

- A record whose read failed offers 「다시 시도」 beside the sentence that says so. `RecordNotices` gives the notice keyed `read-failed` (`READ_FAILED_NOTICE_KEY`, the key the generated `detail.hbs` writes) a retry that reads again every read on screen that failed, so every record window has it, the ones laid down before included, with no change to a generated file; an action the screen gives the notice itself stands, and outside a query client nothing is offered. `readFailureNotice(words, onRetry?)` builds the notice for a screen that holds the read, and `RecordReadFailure` draws a whole pane in place of a record that could not be read: its title and close, the failure and the retry. `useScreenWords` gains `retry` (`screen.retry`: 「다시 시도」, "Try again", 「再試行」).
- A `tree` or `treeMulti` field of `RecordForm` that is closed with nothing picked asks as the form's `reference` fields ask, with the framework's 「선택...」 ("Select...", 「選択...」), where it read the search box's 「검색...」. The prompt is the framework's (`field.selectOption`), so the pickers of one form read alike; a field's own `placeholder` still wins.
- A `referenceMulti` field of `RecordForm` keeps its list open while records are picked, where the list closed after every pick and was opened again for each record: a pick adds the record's chip and marks its row, a second press on a marked row takes the record back, and Escape, a press outside or the field's toggle close the list. `EntitySearchCombobox` takes `picked` for a caller that collects records itself.
- Korean: the shortcut list names a destination as 「{{name}} 화면으로 이동」 (`shortcuts.go` of the shell), where it wrote both forms of the particle in brackets after the name (「(으)로」). A test of the kits' Korean catalogs refuses that form.
- A stored file on a record (`{ file }` of `RecordValue`) states the name the file was stored under over its size and its description, beside the button that opens it, where it drew the button alone and the reader could not tell which file it was. The facts are read from the list of the file's group (`{basePath}/{entityId}/attachment/{group}/list`) when the value is drawn; the description is the one of the reader's language, else of the first language the file is described in. While the facts are read, and when they cannot be, the button stands alone. The viewer states the size in its footer (`viewer.size`, new in the attachment locales) and saves the file under its stored name when the value names none. `facts: false` on the value draws the button alone and reads nothing. `AttachmentFile`, `fetchAttachmentFacts` and `attachmentFactsOf` are exported from `/attachment`, and `AttachmentViewerButton` takes `facts`.
- A `number` field of `RecordForm` keeps a typed value outside its bounds and says the limit at once, where it changed the value without a word (501 became 500, 0 became 1 when focus left) and the reader believed the typed value was saved. `outOfRange` now defaults to `refuse` and one bound is enough: the field says 「1~500분 범위로 입력해 주세요」, or 「10분 이상으로 입력해 주세요」 and 「100% 이하로 입력해 주세요」 for a field with one bound (`recordForm.errors.belowMin`, `belowMinPlain`, `aboveMax`, `aboveMaxPlain`; en, ko, ja), and the form is not saved while the value stands. The field says it wherever it is drawn (a form, a repeat row, a form sheet cell), a repeat row that holds such a value is incomplete and a form sheet's transition is held by it; the spinner buttons still stop at the bounds, and a field the reader cannot change is not refused for its stored value. `outOfRange: "clamp"` brings the old behaviour back, which the score sheet's score box keeps. Needs `@simplix-react/ui` with `NumberField`'s `outOfRange`.

### Fixed

- `CrudPage` no longer opens an empty pane for an address that names a form the page was not handed. With no `renderNew`, `?mode=new` opens the list, and with no `renderEdit`, `?id=…&mode=edit` opens the record; the address is replaced to match, so Back does not return to it. The page tells the framework which forms it was handed (`useCrudNavigation`'s `forms`), so no generated screen changes. Needs `@simplix-react/ui` with `CrudNavigationOptions`.
- `SiteVideoPlayer` draws the play cover of a paused file over the video, where the video covered it: a source appended its element (the `<video>`, the YouTube holder, the Vimeo frame) at the end of the stage, after the cover React had drawn first, so on opening and on a source change the video was painted on top and a press on the middle of the video reached nothing. Every source now puts its element first in the stage, under whatever the player draws there.

## [0.1.9] - 2026-12-21

### Added

- `RecordFileRule` takes `typeRefusal`: the sentence a `file` or `image` record form field refuses a picked file of another type or ending with, in place of its own wording (the `file` field passes it to `FileFieldConfig.typeRefusalMessage` of `@simplix-react/ui`).
- `SiteVideoPlayer` (`/content`): a course video player for an uploaded file (`{ kind: "file", src }`), a YouTube video (`{ kind: "youtube", videoId, start }`, through the IFrame Player API with YouTube's controls and keyboard off) or a Vimeo video (`{ kind: "vimeo", videoId, hash }`, through `@vimeo/player`, a new dependency of site-core), all three under one dock drawn below the video in one row: play and pause, 10 seconds back, 10 seconds forward, the clock, one gauge of the watched part, the position and the rest taking the free width, the watched share alone at its end (`31%`), sound and full screen of the whole player. The play button takes presses on a 44px target like the other buttons and draws a smaller 36px disc in its middle, and the dock's side padding matches the frame's corner radius, so no visible shape reaches the rounded corners. While `restricted`, the gauge (press, drag, arrow keys), the buttons and the service's own controls move no further than the furthest point watched in real time, a move past it stops there and says `labels.seekBlocked`, the forward button is disabled at that edge and a rate other than 1 is put back; `restricted` false (a completed course) moves freely and shows no share. It pauses when the page is hidden, takes the share a server stores as watched (`storedPercent`, applied once the length is known, and the player then opens at the watched point when no start was asked), reports `onProgress` (`watchedSeconds`, `positionSeconds`, `durationSeconds`, `percent`, `playing`), calls `onEnded` only for an end reached by watching, and draws a play cover over a paused file alone. Below the narrow page tier of its own width the dock wraps into two tight rows, a thin gauge row directly under the video and a button row; the gauge keeps a 44px touch box in both. The counting rule is exported as `videoWatchRule`, so a product can hold its own copy to it. A page that plays a YouTube video allows `https://www.youtube.com` in its `script-src`. The clarity design draws it with the new `--site-player-*` variables, the dock on the dark band's surface (`--site-player-dock: var(--site-dark-surface)`) with a 1px ring under `.dark` (slots `site-video-player*`).

### Changed

- The `image` record form field draws a picture uploaded in the current edit from the picked file (an object address released when the picture changes or the field goes) instead of its thumbnail address, since the server makes a picture's thumbnails only once the record's save puts it in use; a picture the record brought is read from its thumbnail address as before.
- The `file` record form field holds a `RecordFormFile` in the form (new export): the file's id and, while the reader changed it and the form is not saved, the file's description per language (`descriptionI18n`). The declared `value` stays the stored file's id. The description dialog opens on the language the form edits in and offers the languages the form edits, as a multilingual text field does; saving it calls no description request, and the form's save sends the description with the file, so a form left unsaved drops it and counts as changed while it holds one.
- The `file` and `sealedFile` record form fields no longer delete a stored file when it is removed: the file the saved record named is only dropped from the field's value, without a confirmation, and the save removes it. A file uploaded in the current edit is still deleted at once (the `sealedFile` kind keeps its confirmation for it). The `image` field follows the same rule: removing the picture the saved record named only clears the value, and removing a picture uploaded in the current edit deletes it at once after a confirmation. The `recordForm.sealedFile.removeMessage` text is removed from the `features` locales.

### Fixed

- `init-mockup` writes a root outside a workspace with `packageManager` (`pnpm@10.12.4`, as a project the simplix-react CLI creates) and `pnpm.onlyBuiltDependencies: ["esbuild"]`, so `pnpm install` no longer fails with `ERR_PNPM_IGNORED_BUILDS` on a machine whose pnpm refuses an unapproved install script.
- `SiteVideoPlayer` opens a YouTube video given a start (`startSeconds`, a link's `start` or a stored share) paused, as a file and a Vimeo video open: a move made before the video first plays cues it at that point (`cueVideoById`) instead of seeking, which the IFrame API answers by starting the video. `YouTubePlayerLike` takes `cueVideoById`.

## [0.1.8] - 2026-12-19

### Added

- A `RecordTreeChoice` carries `icon` (drawn before its label, in the tree and the chosen value), `branch` (a folder even with nothing under it), `selectable` (`false`: it only opens on its name) and `disabled` (it is drawn shut; a string says why as its tooltip), so one `tree` or `treeMulti` field can offer the staff under their organizations. The `treeMulti` field kind takes `cascade` (checking a folder chooses every choosable node under it and only those are stored), `limit` (the most values at once, counted under the tree as `n / limit`) and `countUnit` (a fully chosen folder reads as one value with its count, 「영업1팀 3명」).

## [0.1.7] - 2026-12-17

### Added

- A `RecordDetail` tab takes `lists` (`RecordTabList`: key, label, list, count, verbs) and `defaultList`: several sub-collections under one tab, one drawn at a time under a segmented control that names each with its count, the chosen list's verbs beside the control. The tab counts the sum of its lists unless it gives its own `count` (`null` for no figure), and each list decides its compact or full form from its own rows, so a record with many collections keeps its tab strip short. On a phone the control spans the tab and lays its choices in two equal columns (slot `console-record-tab-lists-choice`), a name longer than its column breaking between words and the chosen one painted in place of the sliding thumb.
- A record form field takes `fullRow`: it takes the whole row of the grid it stands in (a repeated row's cells among them) while its neighbours keep their columns, for a value that can run long, such as an email or a phone with its country (slot `console-full-row-field`).

### Changed

- `RecordList` hands its quick filters to the filter bar as `chips`, so they stand with the applied filters, a rule between them, beside the count and the tools while the row holds them and on a line of their own under them otherwise. A narrow list keeps the count, the sort and the filter button on the first line, the search on the second and each kind of badge on a line of its own.

### Fixed

- `ConsolePhoneShell` marks the box between its two bars as the window body (`console-window-body`), as a wide window does, so an app that paints the page ground on that part shows the same ground on a phone.
- `ConsolePageHeader` on a phone whose bar carries the menu and the brand alone draws the page's description under the row of the title and its actions, 8px below it, across the whole width, where it dropped it.
- `ConsoleContentColumn` draws no spacer at its foot on a phone while nothing scrolls: a phone has no status strip to keep clear of, and the spacer with the column's gap left a 28px band under a record's footer. `RESTING_ROOM` names the spacer height `useScrollEndRoom` returns then.
- `ConsolePhoneShell` lays its screen out as a column, so the content column is bounded to the screen between the two bars: a form or a record on a phone scrolls its body and keeps its footer (cancel and save, or the record's actions) at the bottom of the viewport, where the footer used to end the page below the fold.

## [0.1.6] - 2026-12-17

### Added

- `ConsoleNotificationsDialog`: every message received, in a dialog with a read-state choice and, at the line's end, a period choice (no visible name), kind chips (one line that scrolls sideways on a phone, where each choice spans the dialog in equal parts), a removing press per message, and a foot with a note, the range the page holds and presses to the pages around it. `NotificationMessageRows` draws the messages the panel and the dialog share, the settling press at the end of the first day's heading.
- `TileTrend` takes `verdict` (`TileTrendVerdict`: `better`, `worse`, `neutral`), the screen's own reading of a movement. Given, it wins over the reading from the tile's tone, so a figure that warns because it fell (check-ins down on last month) is drawn as worse news.

### Changed

- `ConsoleNotificationsList` (and `ConsoleTopBarNotifications`) take `tabs`, `unread` and `showAll`: with `tabs` the messages and the waiting work stand on a tab each, the messages first, with 「모두 읽음」 at the end of the first day's heading and a press at their foot that opens them all. A message takes `icon`, `tone` and `group` (a heading per day) and draws its time at its end in the middle of the row, an unread message marked by a dot on the corner of its kind mark; a destination of the waiting work takes `icon`, `tone` and `description`. The head names the panel after a bell, and 「모두 읽음」 is an outlined button.
- `ConsolePhoneShell` and `ConsolePhoneBar` take `menu` (a menu button at the head of the bar), `more` and `moreLabel` (controls folded behind a 「⋮」 that grows downward into a column of them, rather than opening a window). With `menu` the bar centres the brand and carries no title, the page header draws the title on its phone row with the screen's actions beside it (every control 40px tall, the filled action last), and a shell given no `tabs` draws no bar along the bottom. `PhoneTitleInPage` tells the page header which of the two draws the title.
- The footers of `RecordDetail`, `RecordForm`, `ActionDialog`, the row dialog of a record's sub-list, the error dialog, the statute dialog, the help card, the attachment viewer and the peek dialog are the framework's `ActionBar`: the record's own actions lead, and delete, the commit (edit, save, register) and the way out (close, cancel) are one joined group at the end, in that order. `RecordDetail` takes `remove` and `edit` for that group, apart from `actions`, its own actions; the `detail.hbs` template generates them so. `RecordForm` takes `remove`, and a stepped form's 「이전」 and 「다음」 lead while its cancel stays at the end. `ActionDialog`'s `submit.role` (`action`, the default, `delete` or `save`) says whether the decision leads or is the standard group's. A row dialog hands its row's delete and edit to the standard group (`rowDialogVerbs` returns `remove` and `edit`). A `RecordVerb` marked `low` is the first a short footer folds into its 「⋯」 menu (`verbAsBarAction`, `verbAsBarStandard`). A record footer moves its `primary` verb to the head of its own actions. A generated form that creates a record commits with 「등록」 (`useScreenWords` `register`, `screen.register` in Korean, English and Japanese); an edit form keeps 「저장」.
- The time range region names the selector's calendar button and narrow preset menu (`time-range-range-button`, `time-range-preset-trigger`) as its controls.
- An approved step of the approval flow and the rule after it are drawn in the success colour, and only the step in hand in the accent, so a red brand's approved step no longer reads like the step in hand or a rejection.
- An empty stage of `StageBoard` stands its statement in the middle of the stage's column, where it sat at the column's top. An empty `WorkPage` body fills the page's body the same way.
- A record tab whose list holds nothing fills the record to its foot, with the empty state in the middle of the list's card: every box from the record's content to the state grows, and a box that holds no empty state keeps its size.
- A text filter of `RecordList` takes `required`, the framework's required filter: its chip has no remove button and clearing the filters keeps it.
- The search field at the foot of the menu and the top bar's search print the palette's keys as the reader's keyboard does: 「⌘K」 on Apple systems and 「Ctrl K」 elsewhere, where every system read 「⌘K」. The shortcut list opened with 「?」 names the palette's chord the same way, where it listed ⌘ K alone (the preview chrome) or ⌘ K and Ctrl K together (`useConsoleSearch`).
- A notice card's title line stands as tall as the controls at its right (28px beside the card's own button, 24px beside the close button alone) and centres its words, and the card's glyph moves down to the same middle, so the glyph, the title and the buttons share one centre. A one-line card keeps its height.
- A tabbed `RecordForm` counts on each tab the fields there the reader still has to see to, each field once: those required and unanswered, and those showing an error. The count stands after the tab's name in an 18px round badge on the danger's soft ground, the same before a submit and after it, and a screen reader hears the tab as 「기본 정보, 확인할 항목 2개」. It replaces the warning icon a tab with an erring field drew. The badge under the form's title counted the required fields for the whole form and did not say which tab held them. `CountedTab` takes `lacking` for it.
- `RecordForm` takes a `country` field: a country picked from a list searched by its name in the reader's language, its English name or its code, each drawn with its flag (the framework's `CountryField`). The value is the ISO 3166-1 alpha-2 code, `""` for none. A nationality drawn as a `select` listed some 250 countries with no search. `locatable: false` leaves out the button that picks the country of the reader's time zone.

### Fixed

- The bulk action bar of `RecordList` is as wide as its actions on a narrow window, where it was half the window wide and dropped its buttons to a second line.
- On a phone (767px and narrower) every control of a `RecordList`'s toolbar and pager is 40px tall: the chips, the sort, the filter, column and view buttons, an active filter's chip with its remove button (36x40, where it was 14x14), the search field, the page size and the page buttons (40x40). They kept their desktop sizes there, 24px to 32px.
- A `RecordList` card names by their columns the badges of its badge row that read alike: two 「경고」 from the verdict and the matched action read 「판정 경고」 and 「매치 조치 경고」. The row draws no labels, and the two could not be told apart. A badge no other badge of the row reads keeps its own label.
- A `RecordForm` the reader opened (one that takes `onCancel`) puts the focus on its first field when the field is first drawn, without scrolling. The dialog or panel that holds it put the focus on its first control as it opened, before the fields were drawn: the dialog's width handle at 768px, the opening button at 1280px. A form that stands as a page's own body takes no focus, and `openAt` still names the field to start at.
- The menu column keeps its current row in view, 8px from the scrolling body's edge, when the body is drawn, when the current row changes and when the body changes size. A bar the shell draws after the first paint took 28px off the body, and at 1280x800 the administration area's audit log row was left with 16px of its 44px showing above the menu's search.
- The top bar's account button is named after the account for a screen reader at every width (「Admin 계정 메뉴」, 「Admin account menu」). Below 1281px its name folds away beside a decorative avatar, and the button had no name.
- The command palette's dialog carries a description for a screen reader (what it finds and that Esc closes it), which stops the dialog's missing-description warning in the console.

## [0.1.5] - 2026-12-15

### Added

- The clarity design takes `--select-checked-text`, the colour a select's chosen option and its check are drawn in. It defaults to `--primary-text`, as the framework draws it, so nothing changes until a product theme names another colour (a red brand names its selection colour, where red reads as a warning).
- The site design takes `--site-select-check`, the colour of the check before a `SiteSelect`'s chosen option. It defaults to `--site-accent`, as before, and a product theme names another colour (a red brand names its ink).

### Changed

- The bell opens its own panel under it, aligned to its right edge and 26rem wide (never wider than the window), where it opened the side menu's flyout beside it at a menu's width and cut every message short. The panel heads the list with its name beside 「모두 읽음」, reads a message's body over two lines, marks an unread message by a dot and a strong title on the panel's own ground, shows a message's removing control on a hover or the focus (always on a screen with no hover), and says it is empty under a bell mark. A message is ruled off from the next, its body set in a softer ink than its title and its time after a clock mark in the lightest one, and the area a destination waits in names the group for a screen reader without a line of its own. A destination is drawn as the press it is, a framed row on the raised ground with its count and an arrow, its ground and line deepened and its arrow nudged on a hover, spanning what a message spans with its name where a message's title starts, and in a phone's sheet the list adds no padding of its own, so its rows start as far from the edge as in the wide panel. `ConsoleNotificationsList` takes `title`, and without one its head is the settling press alone; `ConsoleNotificationsSettleAll` draws that press where a sheet names the list itself, and `ConsolePhoneMenuSheet` takes `action`, a press on its title's line.
- A record form's `tick` field draws its box right after its label and its description under the row from the label's edge. The framework's checkbox default put the description in the box's column alone, indented from every other description of the form.
- A record form counts its required fields in a badge under its title, where its caption read 「필수 3칸 중 0칸 입력」: 「필수 1 / 3」 on the muted ground while fields are left, which moves the focus to the first of them (on its tab) when pressed, and 「필수 입력 완료」 with a check on the success ground once every one is answered. A screen reader reads 「필수 항목 3개 중 1개 입력」. The title's right is left to a record's own badges.
- A disabled record verb (`RecordVerbButton`, which an action dialog's submit and every other verb of a form or a record go through) shows its reason in a tooltip on a press as well as on a hover and the focus, since a press that runs nothing is the moment a reader asks why and a touch screen has no hover. A pressed reason stays up for three seconds or until the verb is pressed again. The tooltip is drawn on the popover's surface with a line, a soft shadow and a mark, in the `--reason-tip-bg`, `--reason-tip-fg`, `--reason-tip-line`, `--reason-tip-icon` and `--reason-tip-shadow` tokens, in place of the framework tooltip's inverted bubble.
- A refused `SiteAction` stays pressable and focusable, refused through `aria-disabled`: its press runs nothing and submits no form, and it shows its `reason` in a tooltip beside it on a hover, the focus and a press, held for three seconds after a press. The reason was drawn for a screen reader only. The tooltip is fixed to the window, so it moves nothing in the page, and is drawn in the `--site-reason-tip-*` tokens of the site design. A refused action is now a tab stop.

## [0.1.4] - 2026-12-15

### Added

- The `image` and `sealedFile` fields of a record form take a dropped file as well as a picked one, keep a failed upload as a row with a control to send it again, and let an upload on its way be stopped (the `image` field had no stop). A stored picture is opened large in place and saved from its row.
- `AttachmentViewerDialog` takes `facts`: what is known of the file beside its name (its size, a picture's measure), drawn at the start of the footer as a label and a value each. The `image` field passes the size and the measure of a picture it uploaded.
- The turning mark, the moving bar and the picking control of these fields are drawn in the framework's upload colour (`--upload`, `--upload-soft`), which a product theme overrides.
- `AttachmentThumbnail` takes the size `xs`, as tall as a file mark, which the `image` field draws its row with; a picture that cannot be read is an icon there, named by the sentence the larger boxes show.
- `useFieldBusy(key, busy)` lets a part of a record form that uploads on its own tell the form it is still at work; the form holds its save meanwhile, as it does for its own file fields.
- The site kits draw a waiting part as a skeleton: `SiteSkeleton` stands in the place of something still being read (`shape` line, title, block or round, `width` full, wide, half or narrow) and pulses unless the reader asked for less motion, and `SiteSkeletonGroup` holds the shapes of one part as one busy status a screen reader reads by its `label`. `SiteSpinner` stays for something that runs.

### Changed

- The `image` and `sealedFile` fields draw each file as one row: its mark (the small picture, a lock for a sealed file, the file's ending otherwise), its name over its type and size, and its controls as icon buttons named by tooltip. The picker is a dashed ground stating what the field takes. An upload turns a mark and moves a bar in the upload colour, apart from the primary and from the red of a failure. The slots `console-form-sealed-file` and `console-form-sealed-file-name` are replaced by the `console-form-file-*` slots.
- The Korean, English and Japanese wording of these fields is shortened: the hold line reads "Uploading · you can save when it finishes".

### Fixed

- A record form no longer saves while an `image` or a `sealedFile` field is still uploading the file just picked: the save is held, with a line beside the button saying so, and the Enter key is refused too. A save sent meanwhile wrote the record without the file.
- A failed upload of an `image` or a `sealedFile` field leads with the field's own sentence ("The file could not be uploaded.") and adds the server's, where it showed the server's sentence alone.

## [0.1.3] - 2026-12-14

### Added

- A foldable section of a record form takes `badgesWhenOpen`: its `badges` stay on the header while the section is open, so a count of changed fields is read while typing in it. Without it the badges are shown only while the section is folded, as before.

## [0.1.2] - 2026-12-11

### Added

- `RecordForm` takes `tabs`, and a section of a record form takes `tab`: the sections are drawn on a strip of tabs, those of the tab in hand at a time, with one submit for all of them and the values kept across tabs. A section that names no declared tab stands on the first. A tab holding a field that shows an error carries a warning mark naming how many, and a submit that finds a field missing, a refusal and the error count open the tab of the first field they name, as `openAt` does. Fewer than two tabs draw no strip, and a stepped form ignores them; a form without them draws as before.
- A value drawn as `badges` takes a `limit`: the badges past it fold into one `+N` badge that names them when it is pointed at or focused, so a cell of several values keeps one line; without it every badge is drawn and they wrap.
- `TargetBar` takes a `comparison` reading (the fill is a new value and the rule the value it replaces), a `tone` per row, figures written as old → new with a delta (`valueText`), an `inline` layout and a `legend`; without them it draws as before.
- A card of a `radio` field drawn with `cards` can be disabled (`RecordOption.disabled`; a string says why under the cards, and the arrow keys pass over it) and can carry a badge beside its label (`RecordOption.badge`), read as part of the card's description.
- A `number` field of a record form takes `units`: a unit the reader selects beside the amount, kept as a form value of its own, whose option gives the bounds; the screen's `derive` converts the amount when the unit changes.
- A section of a record form takes `rows`: each field is drawn as a settings row, its name and what it says of itself (`row.facts`) at the start, what it covers (`row.covers`) in the middle and the input at the end, the name bound to the input and the facts and covers describing it.
- A field of a record form takes `info`: a short explanation and the conditions its value meets, behind a button beside its name that opens on a press and closes on Escape; a function reads the values as they stand.
- `RecordForm` and `SettingsForm` take `markChanges`: a field whose value or unit differs from the one the form opened with is marked, its previous amount beside the input, and a field declares `changeMark: false` to stay out of the marks or `"reserved"` for a value set to change later.
- `RecordForm` takes `fieldErrors`, the screen's own check shown on its field as the values stand and holding the submit while one stands; a `number` field takes `outOfRange: "refuse"` to keep a value outside its bounds and say why, and a notice of `fieldNotices` may be a warning.
- `RecordForm` takes `footer: "sticky"` to hold its Save area at the bottom of the window on a flowing page, `submitWhen: "changed"` to hold Save until a value changed and while a live error stands, with a line beside it saying how many, and `submitDisabled` to hold it for a reason the screen gives.
- A section of a record form takes `badges` (shown on a foldable section while it is folded) and an `action` on its title line, and `RecordForm` takes `foldAll` to open or fold every foldable section at once.
- A record value's text takes `block: "prose"` beside `block: true`: a long text a person reads (a statute) drawn in the body face at the body size, its stored line breaks kept and its lines wrapped between words, in a box about 60% of the window's height that scrolls inside, on the same surface as the verbatim block, its text selected as ordinary text. In a detail field the box is a region named by the field's label and takes the keyboard to scroll while the text overflows; `RecordValueView` takes that `label`. `block: true` draws as before.
- A record value's text takes `block: "markdown"`: a document written in Markdown (a stored standard) drawn formatted, read-only, in the prose block's frame and region: headings levelled below the record's own title (`#` level 5, deeper levels 6) and sized on the kit's type scale, paragraphs, nested bullet and numbered lists, bold, italic, inline code, code blocks, block quotes, rules, links and GFM tables, each table scrolling sideways inside its own container named by the heading before it, with Korean kept whole in its cells. Column alignment, strikethrough, task lists, footnotes and bare addresses as links are not read. Nothing is written as HTML: HTML in the text is shown as the text it is, an image as its alternative text, and only an `http`, `https` or `mailto` address becomes a link, opening outside. `console-core` parses it with `mdast-util-from-markdown` 2.1.0, `micromark-extension-gfm-table` 2.1.2 and `mdast-util-gfm-table` 2.0.1 (catalog entries; a product that resolves the kits from its own catalog pins the three).
- A `RecordVerb` takes an `icon`, drawn before its label, and `iconOnly`, which draws the icon alone in the kit's icon-button form (the verb's own variant at `icon-sm`, as the record head's presentation controls), named by its label and showing it as a tooltip; a disabled icon-only verb's tooltip shows the label over its reason. Every place the kit draws a verb through `RecordVerbButton` honours both; a phone step's `primary` takes neither. A verb without them draws as before.
- `RecordForm` takes `titleHidden`: the title is not shown, for a form under a page title that says the same words, and stays a visually hidden heading where the form starts. The header row is drawn only for what else it holds (the required-fields line, a stepped form's step line, the close control), so a form with none of them has no header. A form without it draws its title as before.
- The `source` of a `file`, `image` or `sealedFile` field of a record form takes `directUpload`: the picked file is sent straight to the storage against a ticket the record's attachment endpoints issue (`upload-ticket`, then `upload-complete`), where it is posted to the server as multipart. It is handed to `createFileFieldApi` of `@simplix-react/ui` as it is, so it needs a framework version whose `FileFieldSource` takes `directUpload`. A source without it uploads as before.
- The `source` of a record form's file takes `directDownload`: a `file` field's download saves the file from an address the record's attachment endpoints name in a ticket (`download-ticket`), where the file is fetched through the server as a blob. It is handed to `createFileFieldApi` of `@simplix-react/ui` as it is, so it needs a framework version whose `FileFieldSource` takes `directDownload`. The `image` and `sealedFile` fields offer no download, so it changes nothing there. A source without it downloads as before.

### Changed

- The open-all and close-all controls `foldAll` draws above a record form's foldable sections are icon-only buttons (chevrons pointing apart, chevrons pointing together; outline at `icon-sm`, through `RecordVerbButton`'s `iconOnly`), named by the kit's words `recordForm.openAll` and `recordForm.closeAll`, which their tooltips show, instead of two outline buttons with those words. Every form with `foldAll` changes; the words are unchanged.

### Fixed

- A link the console draws follows the path the app is mounted at, read from the router adapter's `buildHref` (`RouterContext`): 「Go to page」 of a peek navigates through the adapter and closes every open peek, where it assigned the address and reloaded the app; a record value's link (`linkOf`, a reference's `href`) and the palette's ⌘ or Ctrl with Enter write and open the route under the mount path. An app mounted at the root, or one that provides no adapter, sees the addresses it saw before.
- A field of a record form keeps its input, and the focus in it, when what a change brings appears beside it: a `number` field without `units` in a form with `markChanges` (its previous amount), a clearable `time` field (its clear button) and a `reference` field with a peek (its peek button) are drawn from the start in the row that holds what appears, instead of moving the input into that row on the first change, which remounted it and left the reader able to type one digit. A field without these options draws as before.
- The amount of a `number` field with `units` keeps room for four digits and its unit select the width of its longest option, instead of the select taking the group's whole width and the group following the width of the hint under it. In a settings row the field fills the input column, its control sits at the column's end from a wide frame, a number box keeps room for four digits, and a fact's caption keeps its width beside a long value.
- The rows of an inline `TargetBar` lay their cells on the set's columns (CSS subgrid), so every track starts at the same edge and has the same width and one value draws one length down the set, instead of a row with longer figures (a changed value with its move) drawing a shorter track. The figures column is as wide as the widest row's figures, and each row's figures end at its end.
- The cards of a `radio` field drawn with `cards` take their widest column count from how many there are, so the last row is never a lone card: four cards go four across from a 56rem frame and two and two below it (instead of three and one), a single card takes the whole width, and two, three, five or more cards keep the columns they had.
- A `TargetBar` row whose `valueText` gives a `direction` and no `delta` draws the ▲ or ▼ mark alone and names the direction in the row's accessible name, instead of drawing no mark and saying nothing of the move. A row with a `delta` draws as before.
- The button beside a field's name that opens its `info` is drawn as the kit's info control, the one the page header draws for its `info` notices (a ghost icon button at `icon-sm` with the info glyph at its size), and a field showing an error tints its glyph at the `danger` tone as the header tints its `danger` control, instead of a round outlined button of its own with a red ring. The two are one component, so they cannot be drawn apart.

## [0.1.1] - 2026-11-30

### Added

- A record read in a peek whose dialog is titled by the record's name draws its head without the name: the status, the subtitle and the figures stay. Under a dialog titled by other words, or by none, the head keeps the name.
- A reference field's peek button stays enabled in a field that cannot be changed, since it opens the record and writes nothing.
- The area a `SiteTextAction` takes a press on is at least 24 by 24 CSS pixels, centred on its words, whatever the size of the text it stands in.
- `useScreenWords` takes the name a screen gives its records (`names.label`), for a screen that shows one side of an entity: the name stands for the entity's in every verb and message.
- A `treeMulti` field takes `reveal`, the value of a node the reader came for: the tree opens with the branches above it open and its row in view.
- A choice of a `tree` or `treeMulti` field takes `chosenLabel`: what the node is called once it is chosen, where its label in the tree leans on the rows above it.
- `RecordForm` takes `openAt`, the key of the field the form opens at: the field is scrolled into view and takes the focus once, when it is first drawn, for a reader another screen sent here to change that one field. A stepped form ignores it.
- `ConsoleCallStack` takes `clears`: with `menuSearch` the stack ends above the search a console holds at the foot of its menu (`ConsoleMenuSearch`), and with `menuSearchAndServices` above the search and the row of services under it, which the lowest card or the foot line would cover.
- An entity whose records stand under one another is generated as a tree. `tree.hbs` lays down the tree with its columns, its search and the parameters its read is asked with, and `tree-crud-page.hbs` the screen around it: a record added under a row (the form opens with that row as the parent), a row's place among its siblings where the contract has an order operation, a row moved under another parent or to the root, the record and its panels. `RecordTree` says that it is loading and what an empty tree means, `useRecordTreeMoves` holds the two dialogs, and `storedRecord` hands an edit read back as an update takes it.
- A row of `PermissionMatrix` takes an `action`: a verb of its own drawn after its cells, such as the way back from a row an account decides itself to one it leaves to its roles.
- The site kit draws what a person wrote or recorded, in a `content` segment: `SiteContentBody` (a formatted body in the reading size, the framework's viewer), `SiteScrollFrame` (a long body scrolling in a named frame the keyboard reaches) and `SiteMedia` (a video or an embedded page), with `SiteMediaFailed` for the place of a video that cannot be played and `SiteMediaProgress` for how far it was seen. `SiteSignature` in `form` frames the framework's signature pad.
- `SitePage` takes `width`: `wide` (as before), `medium` or `narrow` keep a page that is one column of fields or rows on every window to the medium or the narrow page tier. The design kits state the two tiers as `--site-page-medium` and `--site-page-narrow`.
- The site kit shows a stored phone number and a given signature for reading: `SitePhoneText` writes the number in the form written across countries (`+82 10 1234 5678`) on one line, and `SiteSignatureImage` draws the picture of a signature across a site frame.
- `SiteDialog` stands in the middle of the window and is as tall as what it holds at every width. On a phone's window the framework pins a dialog to the four edges, which drew a site's short question as a narrow frame as tall as the window.
- `SiteActionTile` in `action` is a choice that goes on at once: a tile pressed as a whole, with its glyph, its title and what it is for, which says the choice made on an earlier pass (`pressed`) and why it waits (`reason`). `SiteActionTiles` lays tiles one under the other.
- The site kit takes a day and a time of day: `SiteDateField` and `SiteDateControl` draw the framework date picker's trigger on the control line, and `SiteTimeField` and `SiteTimeControl` draw the framework time picker's row of boxes, as wide as the column and empty while no time is held.
- `SiteCheckbox` takes `note`: a line under the words that describes the box and is no part of its name.
- The site kit takes a phone number and a country: `SitePhoneField` draws the framework's phone number state (a calling code and the number in its country's form, kept as E.164) and `SiteCountryField` the framework's list of countries, with the way to take the country of the reader's time zone. An option of `SiteSelect` takes a `short` form for the trigger.
- A card of the site's `RadioCards` takes a `name`: the accessible name of a card whose title is a picture, read without being drawn beside the picture.
- A record form takes a `phone` field: a number written with the calling code of a country the reader picks.
- The `offer` of a text field takes a lookup as its value: the screen answers when the button is pressed (a postcode search in a dialog of its own), and an answer of nothing writes nothing. What the answer writes into other fields is the form's `derive`.
- A record form takes a `tree` field: one choice from a hierarchy, picked on its tree, with a node that cannot be chosen (a record cannot stand under itself).
- A record form takes a `treeMulti` field: several choices from a hierarchy (the organizations a person belongs to), picked on its tree, where a flat list of choices would lose which choice stands under which.
- A place on the map is a part of a record and of a form: the `place` value draws coordinates as a small map with a marker, and the `place` field picks them on a map. Coordinates of zero and zero are no place.
- `RecordForm` takes `derive`: what a change of one field writes into others, such as a code and a name that follow a number until the reader writes their own, or a choice dropped when the record it depends on changes.
- A `text` or `email` field of a record form takes an `offer`: a value the form already knows (the address the server sees the reader at), drawn as a button beside the input that writes it.

### Changed

- `console-core` and `site-core` publish their `src` without tests: a test of a part stands in the `__tests__` folder of its segment, and the package leaves those folders out.
- The templates, the documents and the scripts of this repository name the command of `@simplix-react/cli` as `simplix-react`, the name it takes from simplix-react 0.3.13. A file generated from a template that names the command is reported by `simplix-react generated` until it is regenerated

### Fixed

- A refusal the server names by one part of a field (`roleNameI18n.en`, one language of a localized text) is marked on that field of the form. It was told in the banner alone, as a field the form does not draw.
- A form writes `null` for a choice, a day, a time or a reference left empty. The control's empty string went into the request, where a server refuses it as an enum constant that does not exist and stores it as the key of a record that does not.
- A repeated field of a record form draws its cells at the row's width. The grid of a row sat directly in the row's flex line, where its container-query wrapper takes no width of its own, so every cell of a row was drawn at no width in a panel.

## [0.1.0] - 2026-11-26

### Added

- `@simplix-react-ui-kits/console-core`, `console-clarity` and `console-classic`: the console UI kit, its parts and its two designs.
- `@simplix-react-ui-kits/site-core` and `site-clarity`: the site UI kit and its design.
- `@simplix-react-ui-kits/mockup`: the Storybook preview and preset of a mockup root, the `simplix-mockup` checks, and the generator of a new root.
- A documentation site: `node scripts/build-docs.mjs` assembles the documents of both languages into a Docsify site, and the `Deploy Documentation` workflow publishes it to GitHub Pages with one folder for each version.
