import { useState } from "react";
import { useTranslation } from "@simplix-react/i18n/react";

import { PACKAGE_NAMESPACE } from "./locales";
import { uploadFailureText } from "./record-form-busy";
import { isSessionExpiry } from "./session-expiry";
import { useSignedOutRefusal } from "./submit-refusal";

/** What a file field says under itself of the file it was given, and how it comes to say it. */
export interface FileMessage {
  /** The sentence that stands now, or an empty text. */
  readonly message: string;
  /** Says a sentence of the field's own; an empty text takes the one that stands away. */
  readonly say: (message: string) => void;
  /**
   * Called as the field asks the server for something, with its sentence for a failure of that. The answer tells such
   * a failure, and says whether it did: one of a session the reader has renewed since is not told.
   */
  readonly ask: (own: string) => (cause: unknown) => boolean;
}

/**
 * The sentence a file field says under itself. The one that asks to sign in again goes as the reader is signed in
 * again over the form, as the form's own does (`useSignedOutRefusal`).
 *
 * @param onSignedIn runs where such a sentence stood and went, for a field that has to ask the server again
 */
export function useFileMessage(onSignedIn?: () => void): FileMessage {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const [said, setSaid] = useState({ message: "", signedOut: false });
  const say = (message: string) => setSaid({ message, signedOut: false });
  const sentNow = useSignedOutRefusal(said.signedOut, () => {
    say("");
    onSignedIn?.();
  });
  const ask = (own: string) => {
    const over = sentNow();
    return (cause: unknown) => {
      if (over(cause)) return false;
      setSaid({ message: uploadFailureText(cause, own, t), signedOut: isSessionExpiry(cause) });
      return true;
    };
  };
  return { message: said.message, say, ask };
}
