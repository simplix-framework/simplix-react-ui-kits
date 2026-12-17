import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Checkbox, Dialog, DialogFooter, DialogHeader, DialogTitle, Input, RadioGroup, RadioGroupItem, useMediaQuery } from "@simplix-react/ui";
import { useDebouncedValue } from "@simplix-react/headless";
import { useTranslation } from "@simplix-react/i18n/react";
import { partAttributes } from "@simplix-react/ui/design";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";

import { BoundedDialogContent } from "../layout/bounded-dialog-content";
import { PHONE_WINDOW } from "../layout/window-size";
import { PACKAGE_NAMESPACE } from "./locales";
import { indexScopes, orderedScopeNames, scopePath, toggledValues, type RecordBrowse, type RecordBrowseRow } from "./record-browse";
import type { RecordTreeChoice } from "./record-tree-choice";
import {
  recordBrowseBodyStyle,
  recordBrowseChipsStyle,
  recordBrowseEmptyStyle,
  recordBrowseNodeStyle,
  recordBrowsePanesStyle,
  recordBrowseRowStyle,
  recordBrowseRowsStyle,
  recordBrowseScopeStepStyle,
  recordBrowseTreeStyle,
} from "./record-browse-dialog.style";

/** How long the typed text rests before it is asked for. */
const SETTLE_MS = 300;

/** Props for {@link RecordBrowseDialog}. */
export interface RecordBrowseDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly browse: RecordBrowse;
  /** The dialog's title where the browse names none: the field's label. */
  readonly title: string;
  /** Whether several rows are chosen (checkboxes) or one (a radio). */
  readonly multiple?: boolean;
  /** The values chosen when the dialog opens. */
  readonly value: readonly string[];
  /** The names of the values chosen when the dialog opens, for those no row read yet names. */
  readonly names?: ReadonlyMap<string, string>;
  /** The choice confirmed, with the rows read for its values. */
  readonly onConfirm: (values: readonly string[], rows: readonly RecordBrowseRow[]) => void;
}

/**
 * A dialog that lists records by the node chosen on a tree beside them: the staff of an
 * organization and of the organizations under it, searched by name within it. A choice is made in
 * the dialog and taken by its confirm button; a cancel leaves the field as it was.
 *
 * <p>While the chosen node holds nothing the typed text matches, the dialog says how many rows it
 * matches over every node and offers to look there. On a phone the tree is a step of its own,
 * reached from the button that names the chosen node.
 */
export function RecordBrowseDialog(props: RecordBrowseDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <BoundedDialogContent width="xl" {...partAttributes(recordBrowseBodyStyle, {})}>
        {props.open ? <RecordBrowseBody {...props} /> : null}
      </BoundedDialogContent>
    </Dialog>
  );
}

function RecordBrowseBody({ browse, title, multiple, value, names, onConfirm, onOpenChange }: RecordBrowseDialogProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const phone = useMediaQuery(PHONE_WINDOW);
  const index = useMemo(() => indexScopes(browse.scopes), [browse.scopes]);
  const [scope, setScope] = useState<string | undefined>(() => browse.initialScope?.(value));
  const [typed, setTyped] = useState("");
  const query = useDebouncedValue(typed.trim(), SETTLE_MS);
  const [picked, setPicked] = useState<readonly string[]>(value);
  const [step, setStep] = useState<"rows" | "scopes">("rows");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(scopePath(index, scope)));
  const result = browse.useRows({ scope, query });
  // A choice outlives the page it was made on, so the rows read are kept by value.
  const seen = useRef(new Map<string, RecordBrowseRow>());
  for (const row of result.rows) seen.current.set(row.value, row);

  // A tree read after the dialog opened still opens down to the node it opened on.
  useEffect(() => {
    const path = scopePath(index, scope);
    if (path.length > 0) setExpanded((open) => (path.every((node) => open.has(node)) ? open : new Set([...open, ...path])));
    // Only a new tree is a reason to open the path again; a node chosen later was reached by hand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const scopeName = scope === undefined ? t("recordBrowse.all") : (index.get(scope)?.node.label ?? scope);
  const scopeLabel = browse.scopeLabel ?? t("recordBrowse.scope");
  const nameOf = (id: string) => seen.current.get(id)?.label ?? names?.get(id) ?? id;
  const choose = (node: string | undefined) => {
    setScope(node);
    setStep("rows");
  };
  const press = (row: RecordBrowseRow) => {
    if (row.disabled) return;
    setPicked((current) => (multiple ? toggledValues(current, row.value, browse.limit) : [row.value]));
  };
  const confirm = (values: readonly string[]) => {
    onConfirm(values, values.map((id) => seen.current.get(id)).filter((row): row is RecordBrowseRow => row !== undefined));
    onOpenChange(false);
  };
  const full = multiple === true && browse.limit !== undefined && picked.length >= browse.limit;

  const tree = (
    <nav aria-label={scopeLabel} {...partAttributes(recordBrowseTreeStyle, { phone })}>
      <ScopeNode label={t("recordBrowse.all")} chosen={scope === undefined} depth={0} onChoose={() => choose(undefined)} />
      {browse.scopesLoading ? <p {...partAttributes(recordBrowseEmptyStyle, {})}>{t("recordBrowse.loading")}</p> : null}
      <ScopeLevel
        nodes={browse.scopes}
        depth={1}
        scope={scope}
        expanded={expanded}
        onToggle={(node) => setExpanded((open) => {
          const next = new Set(open);
          if (next.has(node)) next.delete(node);
          else next.add(node);
          return next;
        })}
        onChoose={choose}
      />
    </nav>
  );

  const rows = (
    <section aria-label={t("recordBrowse.rowsOf", { scope: scopeName })} {...partAttributes(recordBrowseRowsStyle, {})}>
      {phone ? (
        <Button type="button" variant="outline" onClick={() => setStep("scopes")} {...partAttributes(recordBrowseScopeStepStyle, {})}>
          <span>{scopeLabel}</span>
          <strong>{scopeName}</strong>
          <ChevronRightIcon aria-hidden />
        </Button>
      ) : (
        <p data-heading="">{scope === undefined ? scopeName : t("recordBrowse.within", { scope: scopeName })}</p>
      )}
      <Input type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={t("recordBrowse.search")} aria-label={t("recordBrowse.search")} autoFocus={!phone} />
      {/* An empty list would take the pane's height and push what the rows lack to its foot. */}
      {result.loading || result.rows.length > 0 ? (
        <RowList
          result={result}
          multiple={multiple === true}
          picked={picked}
          full={full}
          index={index}
          scope={scope}
          onPress={press}
          onConfirmOne={(row) => (row.disabled ? undefined : confirm([row.value]))}
        />
      ) : null}
      {!result.loading && result.rows.length === 0 ? (
        <div {...partAttributes(recordBrowseEmptyStyle, {})}>
          <p>{query ? t("recordBrowse.emptyIn", { scope: scopeName, query }) : t("recordBrowse.empty")}</p>
          {result.outside !== undefined && result.outside > 0 ? (
            <>
              <p>{t("recordBrowse.outside", { count: result.outside })}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => choose(undefined)}>{t("recordBrowse.showAll")}</Button>
            </>
          ) : null}
        </div>
      ) : null}
      {result.hasMore && result.onMore ? (
        <Button type="button" variant="ghost" size="sm" disabled={result.loading} onClick={result.onMore}>{t("recordBrowse.more")}</Button>
      ) : null}
      {result.hasMore && !result.onMore ? <p {...partAttributes(recordBrowseEmptyStyle, {})}>{t("recordBrowse.narrow")}</p> : null}
    </section>
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {phone && step === "scopes" ? (
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("recordBrowse.back")} onClick={() => setStep("rows")}>
              <ChevronLeftIcon />
            </Button>
          ) : null}
          {phone && step === "scopes" ? t("recordBrowse.chooseScope", { scope: scopeLabel }) : (browse.title ?? title)}
        </DialogTitle>
      </DialogHeader>
      <div {...partAttributes(recordBrowsePanesStyle, { phone })}>
        {phone ? (step === "scopes" ? tree : rows) : (
          <>
            {tree}
            {rows}
          </>
        )}
      </div>
      <DialogFooter>
        {multiple ? (
          <div {...partAttributes(recordBrowseChipsStyle, {})}>
            <span>
              {browse.limit !== undefined ? t("recordBrowse.pickedOfLimit", { count: picked.length, limit: browse.limit }) : t("recordBrowse.picked", { count: picked.length })}
            </span>
            {picked.map((id) => (
              <Badge key={id} variant="secondary">
                {nameOf(id)}
                <Button type="button" size="icon-xs" variant="ghost" aria-label={t("recordBrowse.unpick", { name: nameOf(id) })} onClick={() => setPicked((current) => current.filter((other) => other !== id))}>
                  <XIcon />
                </Button>
              </Badge>
            ))}
          </div>
        ) : null}
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("recordBrowse.cancel")}</Button>
        <Button type="button" disabled={!multiple && picked.length === 0} onClick={() => confirm(picked)}>{t("recordBrowse.confirm")}</Button>
      </DialogFooter>
    </>
  );
}

function ScopeLevel({ nodes, depth, scope, expanded, onToggle, onChoose }: {
  readonly nodes: readonly RecordTreeChoice[];
  readonly depth: number;
  readonly scope: string | undefined;
  readonly expanded: ReadonlySet<string>;
  readonly onToggle: (node: string) => void;
  readonly onChoose: (node: string) => void;
}) {
  return (
    <>
      {nodes.map((node) => {
        const branch = (node.children?.length ?? 0) > 0;
        const open = expanded.has(node.value);
        return (
          <div key={node.value}>
            <ScopeNode
              label={node.label}
              chosen={scope === node.value}
              depth={depth}
              branch={branch}
              open={open}
              onToggle={() => onToggle(node.value)}
              onChoose={() => onChoose(node.value)}
            />
            {branch && open ? <ScopeLevel nodes={node.children!} depth={depth + 1} scope={scope} expanded={expanded} onToggle={onToggle} onChoose={onChoose} /> : null}
          </div>
        );
      })}
    </>
  );
}

/**
 * One node of the tree. Opening a branch and choosing a node are two sibling controls, never one
 * inside the other, so a key press belongs to one of them.
 */
function ScopeNode({ label, chosen, depth, branch, open, onToggle, onChoose }: {
  readonly label: string;
  readonly chosen: boolean;
  readonly depth: number;
  readonly branch?: boolean;
  readonly open?: boolean;
  readonly onToggle?: () => void;
  readonly onChoose: () => void;
}) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  return (
    <div {...partAttributes(recordBrowseNodeStyle, { chosen })} style={{ paddingInlineStart: depth * 16 }}>
      {branch ? (
        <button type="button" data-toggle="" aria-expanded={open} aria-label={t(open ? "recordBrowse.collapse" : "recordBrowse.expand", { scope: label })} onClick={onToggle}>
          {open ? <ChevronDownIcon aria-hidden /> : <ChevronRightIcon aria-hidden />}
        </button>
      ) : (
        <span data-toggle="" aria-hidden />
      )}
      <button type="button" data-choose="" aria-current={chosen ? "true" : undefined} onClick={onChoose}>
        {label}
      </button>
    </div>
  );
}

function RowList({ result, multiple, picked, full, index, scope, onPress, onConfirmOne }: {
  readonly result: ReturnType<RecordBrowse["useRows"]>;
  readonly multiple: boolean;
  readonly picked: readonly string[];
  readonly full: boolean;
  readonly index: ReturnType<typeof indexScopes>;
  readonly scope: string | undefined;
  readonly onPress: (row: RecordBrowseRow) => void;
  readonly onConfirmOne: (row: RecordBrowseRow) => void;
}) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  if (result.loading && result.rows.length === 0) return <p {...partAttributes(recordBrowseEmptyStyle, {})}>{t("recordBrowse.loading")}</p>;
  const line = (row: RecordBrowseRow) => {
    const scopes = orderedScopeNames(index, row.scopes, scope);
    const unavailable = row.disabled ?? (multiple && full && !picked.includes(row.value) ? t("recordBrowse.limitReached") : undefined);
    return (
      <>
        <span data-name="">
          <strong>{row.label}</strong>
          {row.detail ? <span data-detail="">{row.detail}</span> : null}
        </span>
        {scopes.length > 0 ? (
          <span data-scopes="" title={scopes.join(", ")}>
            {scopes.length > 1 ? t("recordBrowse.moreScopes", { first: scopes[0], count: scopes.length - 1 }) : scopes[0]}
          </span>
        ) : null}
        {row.note ? <span data-note="">{row.note}</span> : null}
        {unavailable ? <span data-unavailable="">{unavailable}</span> : null}
      </>
    );
  };
  if (multiple)
    return (
      <ul>
        {result.rows.map((row) => {
          const checked = picked.includes(row.value);
          const disabled = row.disabled !== undefined || (full && !checked);
          return (
            <li key={row.value} {...partAttributes(recordBrowseRowStyle, { picked: checked, disabled })}>
              <label>
                <Checkbox checked={checked} disabled={disabled} onCheckedChange={() => onPress(row)} />
                <span data-text="">{line(row)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    );
  return (
    <RadioGroup value={picked[0] ?? ""} onValueChange={(next) => {
      const row = result.rows.find((candidate) => candidate.value === next);
      if (row) onPress(row);
    }}>
      <ul>
        {result.rows.map((row) => (
          <li key={row.value} {...partAttributes(recordBrowseRowStyle, { picked: picked[0] === row.value, disabled: row.disabled !== undefined })} onDoubleClick={() => onConfirmOne(row)}>
            <label>
              <RadioGroupItem value={row.value} disabled={row.disabled !== undefined} />
              <span data-text="">{line(row)}</span>
            </label>
          </li>
        ))}
      </ul>
    </RadioGroup>
  );
}
