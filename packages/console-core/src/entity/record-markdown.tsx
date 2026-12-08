import { Fragment, useMemo, useRef, type ReactNode } from "react";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTable } from "micromark-extension-gfm-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { noticeBoxStyle } from "../notice/notice-box.style";

import {
  recordMarkdownBlockStyle,
  recordMarkdownCodeBlockStyle,
  recordMarkdownCodeStyle,
  recordMarkdownHeadingStyle,
  recordMarkdownLinkStyle,
  recordMarkdownListItemStyle,
  recordMarkdownListStyle,
  recordMarkdownParagraphStyle,
  recordMarkdownQuoteStyle,
  recordMarkdownRuleStyle,
  recordMarkdownTableStyle,
} from "./record-markdown.style";
import { useOverflows } from "./use-overflows";

/**
 * A node of the parsed document, as far as it is drawn: the syntax tree's own nodes (`mdast`)
 * carry more, and only these fields are read.
 */
interface MarkdownNode {
  readonly type: string;
  readonly value?: string;
  readonly depth?: number;
  readonly ordered?: boolean | null;
  readonly start?: number | null;
  readonly spread?: boolean | null;
  readonly url?: string;
  readonly alt?: string | null;
  readonly identifier?: string;
  readonly children?: readonly MarkdownNode[];
}

/** The schemes an address in the document may have to become a link; any other stays text. */
const LINK_SCHEMES: ReadonlySet<string> = new Set(["http:", "https:", "mailto:"]);

/**
 * The address a link of the document opens, or `undefined` when it is not an absolute `http`,
 * `https` or `mailto` address (a script, a data address, a relative path): such a link is drawn as
 * its text. The URL parser lower-cases the scheme and drops the tabs and line breaks a scheme can be
 * hidden behind, so `JavaScript:` and `java\tscript:` are refused as `javascript:` is. The address
 * returned is the parsed one (`http:evil.com` opens as `http://evil.com/`), so the page opens the
 * address that was checked and never one the browser resolves against the page.
 */
function safeHref(address: string | undefined): string | undefined {
  if (!address) return undefined;
  try {
    const parsed = new URL(address);
    return LINK_SCHEMES.has(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** The addresses the document's reference links (`[text][name]`) stand for, by their name. */
function definitionsOf(node: MarkdownNode, found: Map<string, string> = new Map()): Map<string, string> {
  if (node.type === "definition" && node.identifier && node.url !== undefined && !found.has(node.identifier)) found.set(node.identifier, node.url);
  for (const child of node.children ?? []) definitionsOf(child, found);
  return found;
}

const HEADING_SIZE = { 1: "1", 2: "2", 3: "3" } as const;

/**
 * The heading level a document's headings start under: the record's own title is a level-4
 * heading (`RecordDetail`), and the document is part of the record, so its `#` is level 5, its `##`
 * and every deeper heading level 6 (HTML has no level 7). The size follows the source depth instead
 * ({@link recordMarkdownHeadingStyle} `level`), so the document keeps its visual outline.
 */
const HEADING_BASE = 4;

/** What every node of one document is drawn with: the reference links' addresses and the tables' names. */
interface DrawContext {
  readonly links: ReadonlyMap<string, string>;
  readonly tableNames: ReadonlyMap<MarkdownNode, string>;
}

/**
 * A name for each table's sideways scroll region, so a document of several tables gives each region
 * its own name: the text of the nearest heading before the table, or the block's label before any
 * heading, with its ordinal after it where that name is already taken (`표 제목 (2)`). Without a
 * heading or a label the table keeps the framework's generic name.
 */
function tableNamesOf(root: MarkdownNode, label: string | undefined): Map<MarkdownNode, string> {
  const names = new Map<MarkdownNode, string>();
  const used = new Map<string, number>();
  let heading = label;
  const walk = (node: MarkdownNode) => {
    if (node.type === "heading") heading = plainText(node).trim() || heading;
    if (node.type === "table") {
      if (heading) {
        const seen = (used.get(heading) ?? 0) + 1;
        used.set(heading, seen);
        names.set(node, seen === 1 ? heading : `${heading} (${seen})`);
      }
      return;
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  return names;
}

/** The text a reader sees of a node: its text, inline code and image alternatives. */
function plainText(node: MarkdownNode): string {
  if (node.type === "image" || node.type === "imageReference") return node.alt ?? "";
  if (node.type === "html") return node.value ?? "";
  if (typeof node.value === "string" && !node.children) return node.value;
  return (node.children ?? []).map(plainText).join("");
}

/**
 * Draws the parsed document with the kit's own elements. Each node becomes an element by its kind
 * and takes only its content: no attribute, class or style is read from the source. HTML in the
 * source (a block or an inline tag) is drawn as the text it is, an image as its alternative text,
 * and a link is an anchor only for a {@link safeHref} address.
 */
function drawNodes(nodes: readonly MarkdownNode[] | undefined, context: DrawContext, tight = false): ReactNode[] {
  return (nodes ?? []).map((node, index) => drawNode(node, index, context, tight));
}

function drawNode(node: MarkdownNode, key: number, context: DrawContext, tight: boolean): ReactNode {
  const children = (inTight = false) => drawNodes(node.children, context, inTight);
  switch (node.type) {
    case "heading": {
      const depth = Math.min(Math.max(node.depth ?? 1, 1), 6);
      const Tag = `h${Math.min(6, HEADING_BASE + depth)}` as "h5" | "h6";
      const level = depth <= 3 ? HEADING_SIZE[depth as 1 | 2 | 3] : "4";
      return (
        <Tag key={key} {...slotAttributes(recordMarkdownHeadingStyle, { level })}>
          {children()}
        </Tag>
      );
    }
    case "paragraph":
      // A tight list's item holds its text without a paragraph around it, as the item's own line.
      return tight ? <Fragment key={key}>{children()}</Fragment> : <p key={key} {...slotAttributes(recordMarkdownParagraphStyle, {})}>{children()}</p>;
    case "list": {
      // One loose item makes the whole list loose, as CommonMark reads it.
      const loose = Boolean(node.spread) || (node.children ?? []).some((item) => Boolean(item.spread));
      const items = drawNodes(node.children, context, !loose);
      if (node.ordered) {
        const start = typeof node.start === "number" && node.start !== 1 ? node.start : undefined;
        return (
          <ol key={key} start={start} {...slotAttributes(recordMarkdownListStyle, { ordered: true })}>
            {items}
          </ol>
        );
      }
      return (
        <ul key={key} {...slotAttributes(recordMarkdownListStyle, { ordered: false })}>
          {items}
        </ul>
      );
    }
    case "listItem":
      return (
        <li key={key} {...slotAttributes(recordMarkdownListItemStyle, {})}>
          {children(tight)}
        </li>
      );
    case "blockquote":
      return (
        <blockquote key={key} {...slotAttributes(recordMarkdownQuoteStyle, {})}>
          {children()}
        </blockquote>
      );
    case "code":
      return (
        <pre key={key} {...slotAttributes(recordMarkdownCodeBlockStyle, {})}>
          {node.value ?? ""}
        </pre>
      );
    case "thematicBreak":
      return <hr key={key} {...slotAttributes(recordMarkdownRuleStyle, {})} />;
    case "table":
      return <MarkdownTable key={key} rows={node.children ?? []} name={context.tableNames.get(node)} context={context} />;
    case "strong":
      return <strong key={key}>{children()}</strong>;
    case "emphasis":
      return <em key={key}>{children()}</em>;
    case "inlineCode":
      return (
        <code key={key} {...slotAttributes(recordMarkdownCodeStyle, {})}>
          {node.value ?? ""}
        </code>
      );
    case "break":
      return <br key={key} />;
    case "link":
    case "linkReference": {
      const address = safeHref(node.type === "link" ? node.url : context.links.get(node.identifier ?? ""));
      if (!address) return <Fragment key={key}>{children()}</Fragment>;
      return (
        <a key={key} href={address} target="_blank" rel="noopener noreferrer" {...slotAttributes(recordMarkdownLinkStyle, {})}>
          {children()}
        </a>
      );
    }
    // No picture is loaded from the document: an image is its alternative text.
    case "image":
    case "imageReference":
      return node.alt ?? null;
    // A reference link's target is read where the link is drawn, and draws nothing of its own.
    case "definition":
      return null;
    // Text, and HTML in the source shown as the text it is.
    case "text":
    case "html":
      return node.value ?? "";
    default:
      return node.children ? <Fragment key={key}>{children()}</Fragment> : (node.value ?? null);
  }
}

/**
 * A GFM table: its first row the header, as `th`, the rest the body, as `td`. It is the framework's
 * table without a card around it, as a table inside another surface is drawn in the kit (the mail
 * preview's wording tables), since the block's own frame already bounds it. Its sideways scroll
 * region takes `name`. The column alignment of the delimiter row (`:---:`) is not applied.
 */
function MarkdownTable({ rows, name, context }: { readonly rows: readonly MarkdownNode[]; readonly name?: string; readonly context: DrawContext }): ReactNode {
  const [head, ...body] = rows;
  return (
    <div {...slotAttributes(recordMarkdownTableStyle, {})}>
      <Table scrollLabel={name}>
        {head ? (
          <TableHeader>
            <TableRow>
              {(head.children ?? []).map((cell, index) => (
                // The cells of a row keep their order, so the position names each.
                <TableHead key={index} scope="col">
                  {drawNodes(cell.children, context)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
        ) : null}
        <TableBody>
          {body.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {(row.children ?? []).map((cell, index) => (
                <TableCell key={index}>{drawNodes(cell.children, context)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * A Markdown document read inside a record (`block: "markdown"`), in the prose block's frame: a
 * region named by the field's label, focusable while the document overflows so the keyboard can
 * scroll it, and not a tab stop otherwise.
 *
 * <p>The text is parsed as CommonMark with GFM tables into a syntax tree and drawn through the kit's
 * own elements; nothing is written as HTML. A heading of depth d is a heading of level
 * `min(6, 4 + d)` under the record's level-4 title (`#` → 5, `##` and deeper → 6), sized by d. Not
 * drawn: column alignment, strikethrough, task lists, footnotes and bare addresses as links (only
 * the GFM table extension is read; their source shows as written).
 */
export function MarkdownBlock({ text, label }: { readonly text: string; readonly label?: string }): ReactNode {
  const ref = useRef<HTMLDivElement | null>(null);
  const overflow = useOverflows(ref, text);
  const drawn = useMemo(() => {
    const tree: MarkdownNode = fromMarkdown(text, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });
    return drawNodes(tree.children, { links: definitionsOf(tree), tableNames: tableNamesOf(tree, label) });
  }, [text, label]);
  return (
    <div
      ref={ref}
      {...(label ? { role: "region", "aria-label": label } : {})}
      {...(overflow ? { tabIndex: 0 } : {})}
      {...partAttributes(noticeBoxStyle, { tone: "quiet" })}
      {...slotAttributes(recordMarkdownBlockStyle, {})}
    >
      {drawn}
    </div>
  );
}
