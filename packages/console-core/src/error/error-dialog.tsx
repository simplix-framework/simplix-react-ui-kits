import { AlertCircle, AlertTriangle, Lock, ServerOff, WifiOff, type LucideIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";

import { PACKAGE_NAMESPACE } from "./locales";
import { useOptionalTranslation } from "../i18n";
import {
  ActionBar,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Flex,
  Stack,
  Text,
} from "@simplix-react/ui";
import { isServerBreakdown, unansweredRequest, type ErrorCategory, type ServerErrorEvent } from "@simplix-react/api";
import type { ReactNode } from "react";
import {
  useErrorStore,
  dismissError,
  dismissAllErrors,
} from "@simplix-react/ui";
import { BoundedDialogContent } from "../layout";
import { errorGlyphStyle, errorIconStyle } from "./error-dialog.style";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";

const categoryConfig: Record<
  ErrorCategory,
  {
    Glyph: LucideIcon;
    kind: string;
    titleKey: string;
  }
> = {
  server: { Glyph: AlertTriangle, kind: "server", titleKey: "error.serverErrorShort" },
  client: { Glyph: AlertTriangle, kind: "client", titleKey: "error.clientErrorShort" },
  network: { Glyph: WifiOff, kind: "network", titleKey: "error.networkErrorShort" },
  auth: { Glyph: Lock, kind: "auth", titleKey: "error.accessDeniedShort" },
  validation: { Glyph: AlertCircle, kind: "validation", titleKey: "error.validationErrorShort" },
  unknown: { Glyph: AlertTriangle, kind: "unknown", titleKey: "error.unknownErrorShort" },
};

/**
 * Gateway/unavailable responses (dev-proxy 502 while the backend restarts, LB
 * 503/504) reach a mutation as a bare HTTP shell — no envelope, so the raw
 * message is just "HTTP 502". They are transient infrastructure hiccups, not a
 * rejected request, so the dialog names them calmly and tells the user to retry.
 */
const GATEWAY_STATUSES = new Set([502, 503, 504]);
const gatewayConfig = {
  Glyph: ServerOff,
  kind: "gateway",
  titleKey: "error.serviceUnavailableShort",
};

/**
 * The sentence under the dialog's title: the server's own message, else the text of the error code,
 * else a sentence for the kind of failure, so the band under the title is never drawn empty.
 *
 * <p>A server that broke (a 5xx that names no refusal) and a server out of reach are worded by the
 * kind alone. What the first says is one generic sentence for every breakdown, and the second's
 * is the browser's own, in English: neither tells the reader what became of their work or what
 * to do next.
 *
 * @param message the server's message, which names the rule that rejected the request
 * @param generic the text of the error code, or `""` where there is none
 * @param fallback the sentence for the kind of failure
 * @param unstated whether the failure states no rule: the server broke or was not reached
 */
export function errorReason(message: string | undefined, generic: string, fallback: string, unstated = false): string {
  if (unstated) return fallback;
  const stated = message?.trim();
  if (stated) return stated;
  return generic.trim() || fallback;
}

/** Props for {@link ErrorDialog}. */
export interface ErrorDialogProps {
  /**
   * What the product adds under the reason for a failure whose answer carries more than a
   * sentence, such as the whole set of dates a rule refused when the sentence names the first.
   * Returns nothing for a failure it has nothing to add to. Not asked for a gateway failure, whose
   * answer came from no server.
   */
  readonly detail?: (event: ServerErrorEvent) => ReactNode;
}

export function ErrorDialog({ detail }: ErrorDialogProps) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const { tOr } = useOptionalTranslation("common");
  const errors = useErrorStore();
  const current = errors[0];

  if (!current) return null;

  const isGateway = current.status !== undefined && GATEWAY_STATUSES.has(current.status);
  const config = isGateway ? gatewayConfig : categoryConfig[current.category];
  // The server message names the actual rule that rejected the request ("not enough leave
  // balance"); the per-code text only describes the code class ("conflicts with existing
  // data — check for duplicates"), which contradicts the real reason as often as it explains
  // it. So the generic line is a fallback for a message-less error, never a companion to one.
  const codeKey = current.errorCode ? `error.codes.${current.errorCode}` : null;
  const generic = codeKey ? tOr(codeKey, "") : "";
  // A gateway error's raw message is just "HTTP 502" — replace it with an actionable
  // "temporarily unavailable, retry" line rather than surfacing the status shell.
  // A POST that met no answer may have been carried out: sent again unseen, it can stand twice.
  const kind = current.category === "network" && unansweredRequest(current.raw)?.method === "POST" ? "networkSend" : config.kind;
  const reason = isGateway ? t("error.serviceUnavailable") : errorReason(current.message, generic, t(`error.detail.${kind}`), current.category === "network" || isServerBreakdown(current.raw ?? current));
  // A rejected request answers "which field, and by which rule" one level below the envelope's
  // own message, which mostly says no more than that validation failed: those lines are what tells
  // somebody what to change. A server that refuses one field by one rule may state that rule as its
  // own message as well: it is then said once.
  const fieldReasons = isGateway ? undefined : current.validationErrors?.filter((field) => field.message.trim() !== reason.trim());
  const stated = isGateway ? undefined : detail?.(current);

  return (
    <Dialog open onOpenChange={() => dismissError()}>
      <BoundedDialogContent>
        <DialogHeader>
          <Flex align="center" gap="sm">
            {/* The circle's tint is the slot's. */}
            <Flex
              align="center"
              justify="center"
              className="size-8"
              {...partAttributes(errorIconStyle, { kind: config.kind })}
            >
              <config.Glyph size={20} {...slotAttributes(errorGlyphStyle, { kind: config.kind })} />
            </Flex>
            <DialogTitle>{t(config.titleKey)}</DialogTitle>
          </Flex>
          <DialogDescription>{reason}</DialogDescription>
        </DialogHeader>

        {stated ? <Stack gap="xs">{stated}</Stack> : null}

        {fieldReasons && fieldReasons.length > 0 && (
          <Stack gap="xs">
            {fieldReasons.map((fieldReason) => (
              <Text key={`${fieldReason.field}:${fieldReason.message}`} size="sm">
                {fieldReason.message}
              </Text>
            ))}
          </Stack>
        )}

        <DialogFooter>
          <ActionBar
            actions={errors.length > 1 ? [{ key: "dismiss-all", label: `${t("error.dismissAll")} (${errors.length})`, onClick: dismissAllErrors }] : []}
            exit={{ label: t("error.close"), onClick: dismissError }}
          />
        </DialogFooter>
      </BoundedDialogContent>
    </Dialog>
  );
}
