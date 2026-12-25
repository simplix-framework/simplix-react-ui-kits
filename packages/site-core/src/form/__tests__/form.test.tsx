import { renderToStaticMarkup } from "react-dom/server";
import { Dialog } from "@simplix-react/ui";
import { describe, expect, it } from "vitest";

import { bySlot, silentRefusals, tabStops, tagsOf, unmarked } from "../../testing/markup";
import { RadioCards, SiteCheckbox, SiteSwitch } from "../choices";
import { CodeField, focusFirstCell } from "../code-field";
import { ConfirmByTyping, typedConfirms } from "../confirm-by-typing";
import { SiteDialogFrame } from "../dialog";
import { siteDialogStyle } from "../dialog.style";
import { FieldNote, FormField, SiteInput, SiteTextarea } from "../fields";
import { radioKeyTarget, radioTabStop } from "../radio-keys";
import { SiteDateField, SiteTimeField } from "../date-time";
import { SiteSelect } from "../select";
import { SiteSignature, SiteSignatureImage } from "../signature";
import { phoneCountryLabel, SitePhoneControl, SitePhoneText } from "../phone-field";
import { countrySelectOptions, SiteCountryControl } from "../country-field";

import { SiteToastList } from "../toasts";
import { siteCheckboxStyle } from "../choices.style";

const byPart = (html: string, part: string) => tagsOf(html).filter((tag) => tag.attributes["data-part"] === part);
// A framework part draws its own glyph and, for a form, a hidden native control beside it.
const frameworkOwned = (html: string) =>
  new Set(tagsOf(html).filter((tag) => tag.name === "svg" || (["input", "select", "option"].includes(tag.name) && (tag.attributes["aria-hidden"] === "true" || tag.attributes.value === ""))).map((tag) => `<${tag.name}>`));
const ownUnmarked = (html: string) => unmarked(html).filter((tag) => !frameworkOwned(html).has(tag));

describe("fields", () => {
  it("draws a field's name over its control, muted on request, with a note under it", () => {
    const html = renderToStaticMarkup(
      <FormField label="Email" muted>
        <SiteInput value="a@b.c" readOnly />
        <FieldNote tone="bad">Enter an email address</FieldNote>
      </FormField>,
    );
    const field = bySlot(html, "site-field")[0];
    expect(field?.name).toBe("label");
    expect(field?.attributes["data-muted"]).toBe("true");
    expect(bySlot(html, "site-field-note")[0]?.attributes["data-tone"]).toBe("bad");
    expect(bySlot(html, "site-field-note")[0]?.name).toBe("small");
    expect(ownUnmarked(html)).toEqual([]);
  });

  it("draws a text input at the control height by default and reports a refused value", () => {
    const plain = bySlot(renderToStaticMarkup(<SiteInput value="" readOnly />), "site-input")[0];
    expect(plain?.attributes["data-size"]).toBe("md");
    expect(plain?.attributes.type).toBe("text");
    expect(plain?.attributes["aria-invalid"]).toBeUndefined();
    const refused = bySlot(renderToStaticMarkup(<SiteInput value="x" readOnly invalid size="sm" />), "site-input")[0];
    expect(refused?.attributes["aria-invalid"]).toBe("true");
    expect(refused?.attributes["data-size"]).toBe("sm");
    expect(bySlot(renderToStaticMarkup(<SiteTextarea value="" readOnly />), "site-textarea")).toHaveLength(1);
  });
});

describe("choices", () => {
  it("draws the framework checkbox as a site part inside a label, the badge for the eye only", () => {
    const html = renderToStaticMarkup(<SiteCheckbox checked onCheckedChange={() => {}} label="I agree to the terms" required badge="Required" />);
    const box = byPart(html, "site-checkbox")[0];
    expect(box?.name).toBe("button");
    expect(box?.attributes.role).toBe("checkbox");
    expect(box?.attributes["data-state"]).toBe("checked");
    expect(box?.attributes["aria-required"]).toBe("true");
    expect(bySlot(html, "site-checkbox-row")[0]?.name).toBe("label");
    expect(bySlot(html, "site-checkbox-badge")[0]?.attributes["aria-hidden"]).toBe("true");
    expect(ownUnmarked(html)).toEqual([]);
  });

  it("names a checkbox without words by its name", () => {
    const html = renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} name="Select all" />);
    expect(byPart(html, "site-checkbox")[0]?.attributes["aria-label"]).toBe("Select all");
    expect(bySlot(html, "site-checkbox-row")).toHaveLength(0);
  });

  it("names the line that says why a disabled checkbox cannot be changed", () => {
    const html = renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} label="Attach the record" disabled describedBy="why" />);
    expect(byPart(html, "site-checkbox")[0]?.attributes["aria-describedby"]).toBe("why");
    expect(byPart(renderToStaticMarkup(<SiteCheckbox checked={false} onCheckedChange={() => {}} label="Attach" />), "site-checkbox")[0]?.attributes["aria-describedby"]).toBeUndefined();
  });

  it("draws a checked or partly checked box's mark in the site's ink on the accent, over the framework checkbox's own ink", () => {
    expect(siteCheckboxStyle.base).toContain("data-[state=checked]:text-(--site-on-accent)");
    expect(siteCheckboxStyle.base).toContain("data-[state=indeterminate]:text-(--site-on-accent)");
  });

  it("draws the framework switch as a site part", () => {
    const html = renderToStaticMarkup(<SiteSwitch checked onCheckedChange={() => {}} label="Marketing mail" />);
    const control = byPart(html, "site-toggle")[0];
    expect(control?.attributes.role).toBe("switch");
    expect(control?.attributes["data-state"]).toBe("checked");
    expect(bySlot(html, "site-toggle-row")[0]?.name).toBe("label");
  });

  it("makes a radio group one tab stop on the chosen card, or on the first open one when none is", () => {
    const options = [
      { value: "a", title: "A", body: "first", disabled: true },
      { value: "b", title: "B" },
      { value: "c", title: "C" },
    ] as const;
    const chosen = renderToStaticMarkup(<RadioCards label="Plan" value="c" options={options} onValueChange={() => {}} />);
    expect(tabStops(chosen).map((tag) => tag.attributes["data-value"])).toEqual(["c"]);
    expect(bySlot(chosen, "site-radio-dot")).toHaveLength(1);
    const none = renderToStaticMarkup(<RadioCards label="Plan" value={null} options={options} onValueChange={() => {}} />);
    expect(tabStops(none).map((tag) => tag.attributes["data-value"])).toEqual(["b"]);
    expect(radioTabStop(options, null)).toBe("b");
    expect(ownUnmarked(chosen)).toEqual([]);
  });

  it("names a card whose title is a picture by the words given for it", () => {
    const options = [
      { value: "a", title: <img src="/exit.png" alt="" />, name: "A green running figure" },
      { value: "b", title: "B" },
    ] as const;
    const html = renderToStaticMarkup(<RadioCards label="Sign" value={null} options={options} onValueChange={() => {}} />);
    const cards = html.match(/<button[^>]*role="radio"[^>]*>/g) ?? [];
    expect(cards).toHaveLength(2);
    expect(cards[0]).toContain('aria-label="A green running figure"');
    expect(cards[1]).not.toContain("aria-label");
  });

  it("walks the arrows past disabled options and wraps", () => {
    const options = [{ value: "a" }, { value: "b", disabled: true }, { value: "c" }];
    expect(radioKeyTarget(options, "a", "ArrowRight")).toBe("c");
    expect(radioKeyTarget(options, "c", "ArrowDown")).toBe("a");
    expect(radioKeyTarget(options, "a", "End")).toBe("c");
    expect(radioKeyTarget(options, "a", "Enter")).toBeNull();
  });
});

describe("SiteSelect", () => {
  const options = [
    { value: "KR", label: "Korea" },
    { value: "US", label: "United States" },
  ] as const;

  it("draws the framework trigger as a site part showing the chosen option's words", () => {
    const html = renderToStaticMarkup(<SiteSelect label="Country" options={options} value="US" onValueChange={() => {}} block />);
    const trigger = byPart(html, "site-select")[0];
    expect(trigger?.name).toBe("button");
    expect(trigger?.attributes["aria-label"]).toBe("Country");
    expect(trigger?.attributes["data-part-block"]).toBe("true");
    expect(html).toContain("United States");
    expect(bySlot(html, "site-select-value")[0]?.attributes["data-placeholder"]).toBe("false");
  });

  it("shows the placeholder in the muted ink while nothing is chosen", () => {
    const html = renderToStaticMarkup(<SiteSelect label="Reason" placeholder="Choose one" options={options} value={null} onValueChange={() => {}} />);
    expect(html).toContain("Choose one");
    expect(bySlot(html, "site-select-value")[0]?.attributes["data-placeholder"]).toBe("true");
  });
});

describe("CodeField", () => {
  it("draws six cells marked as the site's cells, all marked refused for a refused code", () => {
    const html = renderToStaticMarkup(<CodeField label="Code" value="12" onValueChange={() => {}} invalid cellLabel={(at, of) => `${at}/${of}`} />);
    expect(byPart(html, "site-code")).toHaveLength(1);
    const cells = byPart(html, "site-code-cell");
    expect(cells).toHaveLength(6);
    expect(cells.every((cell) => cell.attributes["data-part-invalid"] === "true" && cell.attributes["aria-invalid"] === "true")).toBe(true);
    expect(cells[0]?.attributes.value).toBe("1");
    expect(cells[0]?.attributes["aria-label"]).toBe("1/6");
  });

  it("is described by the refusal line it names, and by nothing without one", () => {
    const refused = renderToStaticMarkup(<CodeField label="Code" value="" onValueChange={() => {}} invalid describedBy="code-error" />);
    expect(byPart(refused, "site-code")[0]?.attributes["aria-describedby"]).toBe("code-error");
    const plain = renderToStaticMarkup(<CodeField label="Code" value="" onValueChange={() => {}} />);
    expect(byPart(plain, "site-code")[0]?.attributes["aria-describedby"]).toBeUndefined();
  });

  it("is named by the visible title it points at, in place of its own label, and by the label without one", () => {
    const titled = renderToStaticMarkup(
      <>
        <span id="code-title">Authenticator code</span>
        <CodeField label="Code" labelledBy="code-title" value="" onValueChange={() => {}} />
      </>,
    );
    const group = byPart(titled, "site-code")[0];
    expect(group?.attributes["aria-labelledby"]).toBe("code-title");
    expect(group?.attributes["aria-label"]).toBeUndefined();
    const plain = renderToStaticMarkup(<CodeField label="Code" value="" onValueChange={() => {}} />);
    expect(byPart(plain, "site-code")[0]?.attributes["aria-label"]).toBe("Code");
    expect(byPart(plain, "site-code")[0]?.attributes["aria-labelledby"]).toBeUndefined();
  });

  it("takes the group's id from the caller, and generates one otherwise", () => {
    const named = renderToStaticMarkup(<CodeField label="Code" id="otp-row" value="" onValueChange={() => {}} />);
    expect(byPart(named, "site-code")[0]?.attributes.id).toBe("otp-row");
    const generated = renderToStaticMarkup(<CodeField label="Code" value="" onValueChange={() => {}} />);
    expect(byPart(generated, "site-code")[0]?.attributes.id).toBeTruthy();
  });

  it("puts the focus in the first cell of the row, and does nothing for a row with no cell", () => {
    const focused: string[] = [];
    focusFirstCell({ querySelector: ((selector: string) => (selector === "input" ? { focus: () => focused.push("first") } : null)) as ParentNode["querySelector"] });
    expect(focused).toEqual(["first"]);
    expect(() => focusFirstCell({ querySelector: (() => null) as ParentNode["querySelector"] })).not.toThrow();
    expect(() => focusFirstCell(null)).not.toThrow();
  });
});

describe("ConfirmByTyping", () => {
  const actions = { confirm: { id: "delete", label: "Delete", reason: "Type DELETE to delete" }, cancel: { id: "cancel", label: "Cancel" } };

  it("confirms only on the word, ignoring the space around it", () => {
    expect(typedConfirms(" DELETE ", "DELETE")).toBe(true);
    expect(typedConfirms("delete", "DELETE")).toBe(false);
    expect(typedConfirms("", "")).toBe(false);
  });

  it("keeps the deletion disabled until the word is typed, as an alert dialog on the danger ground", () => {
    const waiting = renderToStaticMarkup(<ConfirmByTyping title="Delete my voice" body="It cannot be undone." label="Type DELETE" word="DELETE" value="DEL" onValueChange={() => {}} {...actions} />);
    const root = bySlot(waiting, "site-confirm")[0];
    expect(root?.attributes.role).toBe("alertdialog");
    // Named by its title, and the target of the focus when it opens, never a Tab stop.
    expect(bySlot(waiting, "site-confirm-title")[0]?.attributes.id).toBe(root?.attributes["aria-labelledby"]);
    expect(bySlot(waiting, "site-confirm-title")[0]?.attributes.id).toBeTruthy();
    expect(root?.attributes.tabindex).toBe("-1");
    const confirm = bySlot(waiting, "site-action").find((tag) => tag.attributes["data-action"] === "delete");
    expect(confirm?.attributes["aria-disabled"]).toBe("true");
    expect(confirm?.attributes["data-tone"]).toBe("danger");
    const ready = renderToStaticMarkup(<ConfirmByTyping title="Delete my voice" label="Type DELETE" word="DELETE" value="DELETE" onValueChange={() => {}} {...actions} />);
    expect(bySlot(ready, "site-action").find((tag) => tag.attributes["data-action"] === "delete")?.attributes["aria-disabled"]).toBeUndefined();
    expect(ownUnmarked(waiting)).toEqual([]);
  });

  it("describes the waiting deletion by its reason, and drops the reason once the word is typed", () => {
    const waiting = renderToStaticMarkup(<ConfirmByTyping title="Delete my voice" label="Type DELETE" word="DELETE" value="" onValueChange={() => {}} {...actions} />);
    const confirm = bySlot(waiting, "site-action").find((tag) => tag.attributes["data-action"] === "delete");
    expect(confirm?.attributes["aria-describedby"]).toBe(bySlot(waiting, "site-action-reason")[0]?.attributes.id);
    expect(waiting).toContain(">Type DELETE to delete</span>");
    expect(silentRefusals(waiting)).toEqual([]);
    const ready = renderToStaticMarkup(<ConfirmByTyping title="Delete my voice" label="Type DELETE" word="DELETE" value="DELETE" onValueChange={() => {}} {...actions} />);
    expect(bySlot(ready, "site-action-reason")).toEqual([]);
    // @ts-expect-error the deletion carries the reason it waits for
    expect(<ConfirmByTyping title="T" label="L" word="W" value="" onValueChange={() => {}} confirm={{ id: "delete", label: "Delete" }} cancel={{ id: "cancel", label: "Cancel" }} />).toBeDefined();
  });

  it("draws a plain card with its points as a list and the field's name muted", () => {
    const html = renderToStaticMarkup(
      <ConfirmByTyping tone="plain" title="Delete the account" points={[{ key: "a", text: "Voices go" }, { key: "b", text: "Receipts stay" }]} label="Type your email" word="t@example.com" value="" onValueChange={() => {}} {...actions} />,
    );
    expect(bySlot(html, "site-confirm")[0]?.attributes.role).toBe("group");
    expect(bySlot(html, "site-confirm")[0]?.attributes["aria-labelledby"]).toBe(bySlot(html, "site-confirm-title")[0]?.attributes.id);
    expect(bySlot(html, "site-confirm-point")).toHaveLength(2);
    expect(bySlot(html, "site-field")[0]?.attributes["data-muted"]).toBe("true");
  });

  it("draws what else it asks between the points and the typed field", () => {
    const html = renderToStaticMarkup(
      <ConfirmByTyping tone="plain" title="Delete the account" points={[{ key: "a", text: "Voices go" }]} label="Type your email" word="t@example.com" value="" onValueChange={() => {}} {...actions}>
        <p data-slot="site-caption">Deleted after a waiting period</p>
        <span data-slot="site-field" data-reason="true" />
      </ConfirmByTyping>,
    );
    const order = [...html.matchAll(/data-slot="(site-confirm-body|site-caption|site-field)"/g)].map((match) => match[1]);
    expect(order).toEqual(["site-confirm-body", "site-caption", "site-field", "site-field"]);
    expect(html.indexOf("data-reason")).toBeLessThan(html.lastIndexOf('data-slot="site-field"'));
  });
});

describe("SiteDialogFrame", () => {
  it("names the dialog by the framework title and description, with a close button named for it", () => {
    const html = renderToStaticMarkup(
      <Dialog open>
        <SiteDialogFrame title="Change plan" description="Pro+ from today" close={{ name: "Close Change plan", glyph: <svg data-slot="glyph" /> }} footer={<button data-slot="site-action" type="button">Change</button>} />
      </Dialog>,
    );
    expect(byPart(html, "site-dialog-title")[0]?.name).toBe("h2");
    expect(byPart(html, "site-dialog-description")).toHaveLength(1);
    expect(bySlot(html, "site-dialog-close")[0]?.attributes["aria-label"]).toBe("Close Change plan");
    expect(bySlot(html, "site-dialog-foot")).toHaveLength(1);
  });
});

describe("SiteToastList", () => {
  it("draws each toast on one line with a dot in its tone and at most one action", () => {
    const html = renderToStaticMarkup(
      <SiteToastList
        toasts={[
          { id: "1", type: "success", message: "Plan changed" },
          { id: "2", type: "error", message: "Not sent", action: { label: "Try again", run: () => {} } },
        ]}
      />,
    );
    expect(bySlot(html, "site-toasts")[0]?.attributes.role).toBe("status");
    expect(bySlot(html, "site-toast").map((tag) => tag.attributes["data-action"])).toEqual(["false", "true"]);
    expect(bySlot(html, "site-toast-dot").map((tag) => tag.attributes["data-tone"])).toEqual(["good", "bad"]);
    expect(bySlot(html, "site-toast-action")).toHaveLength(1);
    expect(ownUnmarked(html)).toEqual([]);
  });
});

describe("phone and country", () => {
  const phone = {
    options: [
      { code: "KR", localName: "South Korea", callingCode: "82" },
      { code: "US", localName: "United States", callingCode: "1" },
    ],
    country: "KR",
    national: "010-1234-5678",
    setCountry: () => {},
    setNational: () => {},
  } as unknown as Parameters<typeof SitePhoneControl>[0]["state"];

  it("writes a calling code before its country in the list and alone on the trigger", () => {
    expect(phoneCountryLabel({ callingCode: "82", localName: "South Korea" })).toBe("+82 South Korea");
    const html = renderToStaticMarkup(<SitePhoneControl state={phone} countryLabel="Country calling code" numberLabel="Phone number" />);
    expect(bySlot(html, "site-select-value")).toHaveLength(1);
    expect(/data-slot="site-select-value"[^>]*>\+82</.test(html)).toBe(true);
    expect(html).not.toContain(">+82 South Korea<");
    expect(byPart(html, "site-select")[0]?.attributes["aria-label"]).toBe("Country calling code");
    // The code keeps its width beside the number: the number field gives, and the code is not cut.
    expect(byPart(html, "site-select")[0]?.attributes["data-part-fit"]).toBe("true");
  });

  it("draws the number in the country's form as a telephone field with its own name", () => {
    const html = renderToStaticMarkup(<SitePhoneControl state={phone} countryLabel="Country calling code" numberLabel="Phone number" invalid />);
    const input = bySlot(html, "site-input")[0];
    expect(input?.attributes.type).toBe("tel");
    expect(input?.attributes.value).toBe("010-1234-5678");
    expect(input?.attributes["aria-label"]).toBe("Phone number");
    expect(input?.attributes["aria-invalid"]).toBe("true");
    expect(bySlot(html, "site-field-inline")).toHaveLength(1);
    expect(ownUnmarked(html)).toEqual([]);
  });

  it("shows the option's short form on the trigger of any select that gives one", () => {
    const options = [{ value: "a", label: "Alpha, the first letter", short: "A" }, { value: "b", label: "Beta" }] as const;
    const short = renderToStaticMarkup(<SiteSelect label="Letter" options={options} value="a" onValueChange={() => {}} />);
    expect(short).toContain(">A<");
    expect(short).not.toContain("Alpha, the first letter");
    const plain = renderToStaticMarkup(<SiteSelect label="Letter" options={options} value="b" onValueChange={() => {}} />);
    expect(plain).toContain(">Beta<");
  });

  const countries = [
    { code: "KR", localName: "대한민국", englishName: "South Korea" },
    { code: "JP", localName: "일본" },
  ];

  it("lists the countries by code under their names, found by the English name and the code too", () => {
    expect(countrySelectOptions(countries)).toEqual([
      { value: "KR", label: "대한민국", keywords: ["South Korea", "KR"] },
      { value: "JP", label: "일본", keywords: ["JP"] },
    ]);
    const html = renderToStaticMarkup(<SiteCountryControl countries={countries} value="JP" onValueChange={() => {}} label="Nationality" />);
    expect(html).toContain(">일본<");
    expect(byPart(html, "site-combobox")).toHaveLength(1);
    expect(bySlot(html, "site-field-inline")).toHaveLength(0);
  });

  it("offers the country of the reader's time zone only where it is known and the field can change", () => {
    const detect = { name: "Use my country", glyph: <svg aria-hidden="true" /> };
    const offered = renderToStaticMarkup(<SiteCountryControl countries={countries} value={null} onValueChange={() => {}} label="Nationality" detect={detect} detected="KR" />);
    expect(offered).toContain('aria-label="Use my country"');
    expect(bySlot(offered, "site-field-inline")).toHaveLength(1);
    const unknown = renderToStaticMarkup(<SiteCountryControl countries={countries} value={null} onValueChange={() => {}} label="Nationality" detect={detect} />);
    expect(unknown).not.toContain("Use my country");
    const locked = renderToStaticMarkup(<SiteCountryControl countries={countries} value={null} onValueChange={() => {}} label="Nationality" detect={detect} detected="KR" disabled />);
    expect(locked).not.toContain("Use my country");
  });
});

describe("signature", () => {
  it("frames the framework's pad as a named group", () => {
    const html = renderToStaticMarkup(<SiteSignature mode="typed" typedName="Jane Doe" label="Signature" />);
    const frame = bySlot(html, "site-signature")[0];
    expect(frame?.attributes.role).toBe("group");
    expect(frame?.attributes["aria-label"]).toBe("Signature");
    expect(html).toContain("<canvas");
  });
});

describe("date and time", () => {
  it("names the day's trigger by its field and says what stands for no day", () => {
    const html = renderToStaticMarkup(<SiteDateField label="Visit day" value={null} onValueChange={() => {}} placeholder="Choose a day" />);
    expect(bySlot(html, "site-date")).toHaveLength(1);
    const trigger = bySlot(html, "date-picker-trigger")[0];
    expect(trigger?.attributes["data-empty"]).toBe("true");
    // The label stands beside the control: around it, the button that clears the day was read as part of the name.
    const label = tagsOf(html).find((tag) => tag.name === "label");
    expect(label?.attributes.for).toBe(trigger?.attributes.id);
    expect(trigger?.attributes["aria-labelledby"]?.split(" ")[0]).toBe(label?.attributes.id);
    expect(html).toContain("Choose a day");
  });

  it("names the boxes of a time by its field and leaves them empty while there is none", () => {
    const html = renderToStaticMarkup(<SiteTimeField label="Start" value={null} onValueChange={() => {}} />);
    expect(bySlot(html, "site-time")).toHaveLength(1);
    const labelId = html.match(/<span id="([^"]+)">Start<\/span>/)?.[1];
    expect(labelId).toBeDefined();
    expect(bySlot(html, "time-select-control")[0]?.attributes["aria-labelledby"]).toBe(labelId);
    const boxes = bySlot(html, "time-spinner-input");
    expect(boxes).toHaveLength(2);
    for (const box of boxes) expect(box.attributes.value).toBe("");
  });

  it("draws the time it holds", () => {
    const html = renderToStaticMarkup(<SiteTimeField label="Start" value={{ hours: 15, minutes: 5 }} onValueChange={() => {}} hour12={false} />);
    expect(bySlot(html, "time-spinner-input").map((box) => box.attributes.value)).toEqual(["15", "05"]);
  });
});

describe("site dialog placement", () => {
  it("states its own place, so the framework's frame for a phone's window does not stretch it", () => {
    const base = siteDialogStyle.base.split(/\s+/);
    // The framework pins a dialog to the four edges below its phone tier (inset, no translate, no
    // ceiling). Each of these takes one of those back.
    for (const name of ["inset-auto", "top-1/2", "left-1/2", "-translate-x-1/2", "-translate-y-1/2", "h-auto", "max-h-11/12", "max-w-11/12"]) expect(base).toContain(name);
    // A question is narrow; what is looked at takes the window's width up to its own.
    expect(siteDialogStyle.variants.size).toEqual({ md: "w-80", wide: "w-180" });
    expect(siteDialogStyle.defaultVariants.size).toBe("md");
  });
});

describe("a stored phone number and a given signature, for reading", () => {
  it("draws what stands for a number while there is none, and the number on one line", () => {
    expect(renderToStaticMarkup(<SitePhoneText value={null} empty="-" />)).toBe("-");
    expect(renderToStaticMarkup(<SitePhoneText value="" empty="-" />)).toBe("-");
    // Before the phone library has loaded the stored value stands; the framework's phone state
    // writes the international form once it has (its own test holds the form).
    const html = renderToStaticMarkup(<SitePhoneText value="+821012345678" />);
    expect(bySlot(html, "site-phone-text")).toHaveLength(1);
    expect(html).toContain("+821012345678");
  });

  it("frames the picture of a signature and says what it is", () => {
    const html = renderToStaticMarkup(<SiteSignatureImage src="/files/signature.png" alt="My signature" />);
    expect(bySlot(html, "site-signature-image")).toHaveLength(1);
    expect(html).toContain('src="/files/signature.png"');
    expect(html).toContain('alt="My signature"');
  });
});
