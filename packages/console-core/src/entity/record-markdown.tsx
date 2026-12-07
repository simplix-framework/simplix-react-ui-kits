import { Fragment, useMemo, useRef, type ReactNode } from "react";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTable } from "micromark-extension-gfm-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@simplix-react/ui";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

import { TableCard } from "../layout/table-card";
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
 * hidden behind, so `JavaScript:` and `java\tscript:` are refused as `javascript:` is.
 */
function safeHref(address: string | undefined): string | undefined {
  if (!address) return undefined;
  try {
    return LINK_SCHEMES.has(new URL(address).protocol) ? address : undefined;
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

const HEADING_LEVEL = { 1: "1", 2: "2", 3: "3" } as const;

/**
 * Draws the parsed document with the kit's own elements. Each node becomes an element by its kind
 * and takes only its content: no attribute, class or style is read from the source. HTML in the
 * source (a block or an inline tag) is drawn as the text it is, an image as its alternative text,
 * and a link is an anchor only for a {@link safeHref} address.
 */
function drawNodes(nodes: readonly MarkdownNode[] | undefined, links: ReadonlyMap<string, string>, tight = false): ReactNode[] {
  return (nodes ?? []).map((node, index) => drawNode(node, index, links, tight));
}

function drawNode(node: MarkdownNode, key: number, links: ReadonlyMap<string, string>, tight: boolean): ReactNode {
  const children = (inTight = false) => drawNodes(node.children, links, inTight);
  switch (node.type) {
    case "heading": {
      const depth = Math.min(Math.max(node.depth ?? 1, 1), 6);
      const Tag = `h${depth}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      const level = depth <= 3 ? HEADING_LEVEL[depth as 1 | 2 | 3] : "4";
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
      const items = drawNodes(node.children, links, !node.spread);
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
          {children(tight && !node.spread)}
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
      return <MarkdownTable key={key} rows={node.children ?? []} links={links} />;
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
      const address = safeHref(node.type === "link" ? node.url : links.get(node.identifier ?? ""));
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

/** A GFM table: its first row the header, as `th`, the rest the body, in the kit's table card. */
function MarkdownTable({ rows, links }: { readonly rows: readonly MarkdownNode[]; readonly links: ReadonlyMap<string, string> }): ReactNode {
  const [head, ...body] = rows;
  return (
    <div {...slotAttributes(recordMarkdownTableStyle, {})}>
      <TableCard>
        <Table>
          {head ? (
            <TableHeader>
              <TableRow>
                {(head.children ?? []).map((cell, index) => (
                  // The cells of a row keep their order, so the position names each.
                  <TableHead key={index} scope="col">
                    {drawNodes(cell.children, links)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
          ) : null}
          <TableBody>
            {body.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {(row.children ?? []).map((cell, index) => (
                  <TableCell key={index}>{drawNodes(cell.children, links)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  );
}

/**
 * A Markdown document read inside a record (`block: "markdown"`), in the prose block's frame: a
 * region named by the field's label, focusable while the document overflows so the keyboard can
 * scroll it, and not a tab stop otherwise.
 *
 * <p>The text is parsed as CommonMark with GFM tables into a syntax tree and drawn through the kit's
 * own elements; nothing is written as HTML.
 */
export function MarkdownBlock({ text, label }: { readonly text: string; readonly label?: string }): ReactNode {
  const ref = useRef<HTMLDivElement | null>(null);
  const overflow = useOverflows(ref, text);
  const document = useMemo(() => {
    const tree: MarkdownNode = fromMarkdown(text, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });
    return drawNodes(tree.children, definitionsOf(tree));
  }, [text]);
  return (
    <div
      ref={ref}
      {...(label ? { role: "region", "aria-label": label } : {})}
      {...(overflow ? { tabIndex: 0 } : {})}
      {...partAttributes(noticeBoxStyle, { tone: "quiet" })}
      {...slotAttributes(recordMarkdownBlockStyle, {})}
    >
      {document}
    </div>
  );
}
