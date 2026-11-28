import { SignaturePad } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import { siteSignatureImageStyle, siteSignatureStyle } from "./signature.style";

/** Props for {@link SiteSignature}. */
export interface SiteSignatureProps {
  /** `drawn` is written by hand on the pad; `typed` draws {@link typedName} as the signature. */
  readonly mode: "drawn" | "typed";
  /** The name drawn as the signature in the `typed` mode. */
  readonly typedName?: string;
  /** Called with the signature as a PNG data address, or with `null` while there is none. */
  readonly onValueChange?: (dataUrl: string | null) => void;
  readonly disabled?: boolean;
  /** The frame's accessible name ("Signature"). */
  readonly label: string;
}

/**
 * A signature written by hand or drawn from a typed name: the framework's signature pad (its
 * canvas, its pointer handling and the picture it gives) in a site frame.
 */
export function SiteSignature({ mode, typedName, onValueChange, disabled, label }: SiteSignatureProps) {
  return (
    <div {...slotAttributes(siteSignatureStyle, {})} role="group" aria-label={label}>
      <SignaturePad mode={mode} typedName={typedName} onChange={onValueChange} disabled={disabled} />
    </div>
  );
}

/** Props for {@link SiteSignatureImage}. */
export interface SiteSignatureImageProps {
  /** The address of the signature's picture. */
  readonly src: string;
  /** What the picture is, for a reader who does not see it ("My signature"). */
  readonly alt: string;
}

/** A signature that was given, for reading: its picture across a site frame. */
export function SiteSignatureImage({ src, alt }: SiteSignatureImageProps) {
  return (
    <div {...slotAttributes(siteSignatureImageStyle, {})}>
      <img src={src} alt={alt} />
    </div>
  );
}
