import { createContext, useContext, type ReactNode } from "react";

/**
 * What a product hands the kit: the values the kit draws with and knows nothing about.
 *
 * <p>The kit names no product, so the permission subjects its parts check and the mark its sign-in
 * chrome shows arrive here, once per app, rather than as imports of one product's tables.
 */
export interface ConsoleProduct {
  /** Permission subjects by key, as the product registers them with its access policy. */
  readonly subjects: Readonly<Record<string, string>>;
  /** The mark the sign-in chrome shows above the form. */
  readonly brand: ReactNode;
  /**
   * How a boolean field is drawn in list cells, cards and detail fields: `"badge"` (the default) as
   * a badge worded yes or no, `"mark"` as a round check or cross in the same tone, the same words
   * kept as its accessible name.
   */
  readonly booleans?: ConsoleBooleanLook;
  /**
   * How a reference to another record that opens its peek is drawn in list cells, cards and detail
   * fields: `"link"` (the default) as the name drawn as a link, `"open"` as the name in body text
   * followed by the peek trigger the detail panel draws, named 「<name> open」.
   */
  readonly references?: ConsoleReferenceLook;
  /**
   * How the chips of a list's chip row are drawn: `"plain"` (the default) as the label alone,
   * `"tone"` with a small dot in the tone the value's badge takes before the label, where that tone
   * is not neutral. The dot is decoration; the chip keeps its label as its name.
   */
  readonly chips?: ConsoleChipLook;
}

/** How a boolean field is drawn: a worded badge, or a round check or cross mark. */
export type ConsoleBooleanLook = "badge" | "mark";

/** How a reference that opens its record's peek is drawn: a linked name, or a name with an open button. */
export type ConsoleReferenceLook = "link" | "open";

/** How a chip row's chips are drawn: the label alone, or a dot in the value's tone before it. */
export type ConsoleChipLook = "plain" | "tone";

const ConsoleProductContext = createContext<ConsoleProduct | null>(null);

/** Props for {@link ConsoleProductProvider}. */
export interface ConsoleProductProviderProps extends ConsoleProduct {
  readonly children: ReactNode;
}

/** Supplies the product's values to every kit part beneath it. Mount once at the app root. */
export function ConsoleProductProvider({ subjects, brand, booleans, references, chips, children }: ConsoleProductProviderProps) {
  return (
    <ConsoleProductContext.Provider value={{ subjects, brand, ...(booleans ? { booleans } : {}), ...(references ? { references } : {}), ...(chips ? { chips } : {}) }}>
      {children}
    </ConsoleProductContext.Provider>
  );
}

function useConsoleProduct(): ConsoleProduct {
  const product = useContext(ConsoleProductContext);
  // Thrown rather than defaulted: a kit part that drew without the product's values would check no
  // permission or show no mark, and nothing on the screen would say why.
  if (!product) throw new Error("No ConsoleProductProvider is mounted. Wrap the app root in <ConsoleProductProvider>.");
  return product;
}

/** The permission subject the product registered under `key`. */
export function useConsoleSubject(key: string): string {
  const subject = useConsoleProduct().subjects[key];
  if (subject === undefined) throw new Error(`ConsoleProductProvider has no permission subject "${key}".`);
  return subject;
}

/** The product's mark for the sign-in chrome. */
export function useConsoleBrand(): ReactNode {
  return useConsoleProduct().brand;
}

/**
 * How the product draws a boolean field. A part drawn with no provider above it (a test, a story)
 * draws the worded badge, so a boolean never needs the product's values to be drawn.
 */
export function useConsoleBooleans(): ConsoleBooleanLook {
  return useContext(ConsoleProductContext)?.booleans ?? "badge";
}

/**
 * How the product draws a reference that opens its record's peek. A part drawn with no provider above
 * it (a test, a story) draws the linked name, so a reference never needs the product's values to be drawn.
 */
export function useConsoleReferences(): ConsoleReferenceLook {
  return useContext(ConsoleProductContext)?.references ?? "link";
}

/**
 * How the product draws a chip row's chips. A part drawn with no provider above it (a test, a story)
 * draws the label alone, so a chip row never needs the product's values to be drawn.
 */
export function useConsoleChips(): ConsoleChipLook {
  return useContext(ConsoleProductContext)?.chips ?? "plain";
}
