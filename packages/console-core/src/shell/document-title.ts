import { useEffect, useRef } from "react";

/**
 * The title the document had before any page named itself: the title its HTML gives, which is the
 * product's own. Read once, so a title this module wrote is never mistaken for the product's.
 */
let productTitle: string | undefined;

/**
 * The document title for a page: its heading followed by the product's title (`Users - Back Office`),
 * or the product's title alone where the page has no heading or the heading is the product's title.
 *
 * @param product the title the document had before any page named itself
 * @param heading the page header's title, or `undefined` while the page publishes none
 */
export function documentTitleOf(product: string, heading: string | undefined): string {
  const name = heading?.trim() ?? "";
  if (name === "" || name === product) return product;
  return product === "" ? name : `${name} - ${product}`;
}

/**
 * The headers on screen, in the order they named themselves. The tab follows the last one, and when
 * it closes the one beneath it names the tab again, so two headers open at once (a page and a panel
 * over it) never leave the tab on the product's name while one is still showing.
 */
const openHeadings: { heading: string | undefined }[] = [];

/** The heading the tab follows: the header that named itself last, or none. */
const currentHeading = (): string | undefined => openHeadings[openHeadings.length - 1]?.heading;

/** Names the tab after the current heading and the product's title. */
function retitle(): void {
  const next = documentTitleOf(productTitle ?? "", currentHeading());
  if (document.title !== next) document.title = next;
}

/**
 * Sets the product's title the pages append to, replacing the title the HTML gave. A product whose
 * name arrives after the first screen (a deployment's branding) calls this once the name is known;
 * the tab is named again at once, after the heading of the page on screen if it has one.
 *
 * @param title the product's title
 */
export function setDocumentProductTitle(title: string): void {
  productTitle = title;
  retitle();
}

/**
 * Keeps the tab, the bookmark and the history entry named after the page the console is showing:
 * the page header's title is what a screen publishes, so the document title follows it instead of
 * staying on the product's name for every route. The product's title comes back when the header
 * has none, or goes away.
 *
 * @param heading the page header's title
 */
export function useDocumentTitle(heading: string | undefined): void {
  // One place per header for as long as it is on screen: a header that renames itself keeps its
  // place, so it does not climb over a header opened after it.
  const entry = useRef<{ heading: string | undefined }>({ heading });
  useEffect(() => {
    productTitle ??= document.title;
    const own = entry.current;
    openHeadings.push(own);
    return () => {
      openHeadings.splice(openHeadings.indexOf(own), 1);
      retitle();
    };
  }, []);
  useEffect(() => {
    entry.current.heading = heading;
    retitle();
  }, [heading]);
}
