import { describe, expect, it } from "vitest";

import { callCardActionStyle, callCardHeadEndStyle } from "../call-stack.style";
import { phoneBarMoreItemsStyle } from "../phone-shell.style";

/** What a finger presses on a phone, read from the style tables the shipped stylesheet is written from: jsdom lays nothing out. */
const utilities = (style: { readonly base: string }): string[] => style.base.split(/\s+/);

describe("the controls folded behind the phone bar's 「⋮」", () => {
  it("are rows a finger high that draw the name each has for a screen reader", () => {
    const named = "[&_:is(button,a)[aria-label]]:";
    expect(utilities(phoneBarMoreItemsStyle)).toEqual(expect.arrayContaining([`${named}!min-h-11`, `${named}!w-full`, `${named}after:content-[attr(aria-label)]`]));
  });
});

describe("a staff call's card on a phone", () => {
  it("answers across the card, a finger high, and is put away by a control as wide as a finger at its other end", () => {
    expect(utilities(callCardActionStyle)).toEqual(expect.arrayContaining(["max-md:[&_button]:!h-11", "max-md:[&_button]:!w-full"]));
    expect(utilities(callCardHeadEndStyle)).toEqual(expect.arrayContaining(["max-md:[&_button]:!size-11"]));
  });
});
