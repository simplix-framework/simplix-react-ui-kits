import type { StorageArea } from "@simplix-react/headless";

/** The part of the Web Storage API the memories use, so a product or a story can hand in its own. */
export type PresentationStorage = Pick<StorageArea, "getItem" | "setItem" | "removeItem">;

/** The browser's local storage, or undefined where it cannot be reached (a private window, blocked site data); no call on it throws. */
export { browserStorage } from "@simplix-react/headless";
