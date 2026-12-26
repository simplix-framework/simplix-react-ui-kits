import { useState, type ComponentProps } from "react";
import { FormFields } from "@simplix-react/ui";

type EmailFieldProps = Omit<ComponentProps<typeof FormFields.TextField>, "type">;

/**
 * An email address. A Japanese input method types it in full-width characters, which look like the address and are
 * refused as none, so the form is told the half-width characters they stand for. While the input method still composes
 * the text stays as it types it, since a value rewritten under a composition breaks it.
 */
export function EmailField({ value, onChange, inputProps, ...rest }: EmailFieldProps) {
  const [composing, setComposing] = useState<string | null>(null);
  return (
    <FormFields.TextField
      {...rest}
      type="email"
      value={composing ?? value}
      onChange={(text) => (composing === null ? onChange(text.normalize("NFKC")) : setComposing(text))}
      inputProps={{
        ...inputProps,
        onCompositionStart: (event) => setComposing(event.currentTarget.value),
        onCompositionEnd: (event) => {
          setComposing(null);
          onChange(event.currentTarget.value.normalize("NFKC"));
        },
      }}
    />
  );
}
