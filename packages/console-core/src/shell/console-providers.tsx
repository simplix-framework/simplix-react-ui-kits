import { ConsoleProductProvider, type ConsoleProduct } from "../identity/console-product";
import { useEffect, type ReactNode } from "react";
import { I18nProvider } from "@simplix-react/i18n/react";
import { AuthProvider } from "@simplix-react/auth/react";
import { AccessProvider } from "@simplix-react/access/react";
import { ToastContainer, TooltipProvider, UIProvider } from "@simplix-react/ui";
import { CLASSIC_DESIGN, type Design } from "@simplix-react/ui/design";
import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";

import { ErrorDialog, type ErrorDialogProps } from "../error";
import { TilesCollapseProvider } from "../layout/tiles-collapse";
import { PreferenceNamespaceContext } from "../layout/preference-namespace";
import { ConsoleDesignContext, ConsoleDesignsContext } from "./console-design";
import { useAppliedFill, useDisplayPreferences } from "./display-preferences";
import { useTheme } from "./use-theme";

/** Props for {@link ConsoleProviders}. */
export interface ConsoleProvidersProps {
  /**
   * The app's own name, under which its operator preferences are stored.
   *
   * <p>Required rather than defaulted: a default would be one key three apps quietly shared, which
   * is exactly what the navigation column's preference did before each app was made to say its own
   * name. A missing one is a compile error here and a silent agreement there.
   */
  readonly namespace: string;
  /** The app's locale adapter. */
  readonly i18nAdapter: Parameters<typeof I18nProvider>[0]["adapter"];
  /** The app's auth stack. */
  readonly auth: Parameters<typeof AuthProvider>[0]["auth"];
  /** What this app's operator may see, read from the server. */
  readonly accessPolicy: Parameters<typeof AccessProvider>[0]["policy"];
  /** The client the console's two caches were built into. */
  readonly queryClient: QueryClient;
  /** The product's values the kit parts read: permission subjects, the sign-in mark and how a boolean, a reference and a chip are drawn. */
  readonly product: ConsoleProduct;
  /**
   * The design this console draws in until the reader picks another in the display settings.
   * A design kit passes its own; the classic design when absent.
   */
  readonly design?: Design;
  /**
   * The designs the reader may pick in the display settings, the kit's own first. A design kit
   * passes the designs it ships; only `design` when absent, and the display settings then offer no
   * choice.
   */
  readonly designs?: readonly Design[];
  /**
   * The installation's UI defaults (frontend invariant #69): how a record's detail appears, and
   * any other `UIProvider` default the product sets once at its root. The reader's density
   * preference still wins over a density named here.
   */
  readonly defaults?: UIDefaults;
  /**
   * Whether the stack mounts the console's toast surface (the framework's `ToastContainer`).
   *
   * <p>A product that draws the framework's toast store with a surface of its own, such as a
   * customer site's toast list, passes `false`: with both mounted every toast is drawn twice, once
   * in each look. The console apps leave it at its default and keep the surface.
   */
  readonly drawToasts?: boolean;
  /**
   * Whether the stack mounts the console's error dialog, which draws the framework's error store
   * (`dispatchError`, fed by the console query client).
   *
   * <p>A product that draws the error store with a dialog of its own, such as a customer site's,
   * passes `false`: with both mounted every failure is told twice, once in each look. The console
   * apps leave it at its default and keep the dialog.
   */
  readonly drawErrors?: boolean;
  /**
   * What the product adds under the reason in the console's error dialog, for a failure whose
   * answer carries more than its sentence (the dialog's `detail`).
   */
  readonly errorDetail?: ErrorDialogProps["detail"];
  /**
   * Whether a change of the interface language reads every cached query and the signed-in reader's
   * own access read again. On by default: text the server localizes (a product's name, a role's)
   * is chosen by the request's language, so without it a name stays in the old language.
   */
  readonly refreshOnLocaleChange?: boolean;
  /** Whatever the app mounts inside its own providers — a router, a shell. */
  readonly children: ReactNode;
}

/** What {@link refreshOnLocaleChange} reads again and listens on. */
export interface LocaleRefreshTargets {
  readonly i18nAdapter: { onLocaleChange(handler: (locale: string) => void): () => void };
  readonly queryClient: Pick<QueryClient, "invalidateQueries" | "getQueryCache">;
  readonly auth: { isAuthenticated(): boolean; getAccessToken(): string | null };
  readonly accessPolicy: { update(authData: unknown): Promise<void> };
}

/**
 * Reads the localized text again whenever the interface language changes: every cached query, whose
 * answers the server wrote in the language just left, and, while someone is signed in, the access
 * policy's own read of them, which carries their role and position names.
 *
 * A read that has not answered once is read again when it ends. An invalidation joins such a read
 * instead of repeating it, so the names of a page opened just before the change (the account's own
 * language applied at its start) stayed in the language left. It is never cancelled: a caller that
 * joined it, a route's guard among them, would be rejected with the cancellation.
 *
 * @param targets the locale adapter listened on and what is read again
 * @returns the function that stops listening
 */
export function refreshOnLocaleChange({ i18nAdapter, queryClient, auth, accessPolicy }: LocaleRefreshTargets): () => void {
  return i18nAdapter.onLocaleChange(() => {
    const unanswered = queryClient.getQueryCache().findAll({ fetchStatus: "fetching" }).filter((query) => query.state.data === undefined);
    void queryClient.invalidateQueries();
    for (const query of unanswered) {
      void query.fetch().then(
        () => queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true }),
        () => {},
      );
    }
    if (auth.isAuthenticated()) void accessPolicy.update(auth.getAccessToken());
  });
}

/** The defaults `UIProvider` takes. */
export type UIDefaults = NonNullable<Parameters<typeof UIProvider>[0]["defaults"]>;

/** Writes the card fill the reader's theme and choices name onto the document element. */
function AppliedFill() {
  const { colorTheme } = useTheme();
  useAppliedFill(colorTheme);
  return null;
}

/**
 * The provider stack every app in this installation mounts, in the order it has to be mounted in.
 *
 * <p>Locale outside auth outside access outside the query client: a screen renders against an
 * identity, an identity is read in a language, and every read is cached per client. Written per
 * app the order was written three times, and an order that is wrong in one of them shows up as a
 * screen that renders before its grants arrive — an affordance flashing into view and then
 * disappearing, with the reader's press already spent on it.
 *
 * <p><b>`UIProvider` takes no `actionVariant` here on purpose</b>: the scaffold's shape is this
 * product's shape (frontend invariant #67). An override was once set on the evidence that fifteen
 * of sixteen literals in the tree said `ghost` — but those sixteen were hand-typed onto screens
 * that never went through the generator, so counting them measured the drift rather than the
 * standard. A list whose columns genuinely cannot spare the width still says `actionVariant` for
 * itself.
 */
export function ConsoleProviders({
  namespace,
  i18nAdapter,
  auth,
  accessPolicy,
  queryClient,
  product,
  design = CLASSIC_DESIGN,
  designs = [design],
  defaults: installationDefaults,
  drawToasts = true,
  drawErrors = true,
  errorDetail,
  refreshOnLocaleChange: refreshesOnLocaleChange = true,
  children,
}: ConsoleProvidersProps) {
  // Registered once per stack and removed with it, so a remount (StrictMode mounts twice) leaves one listener.
  useEffect(
    () => (refreshesOnLocaleChange ? refreshOnLocaleChange({ i18nAdapter, queryClient, auth, accessPolicy }) : undefined),
    [refreshesOnLocaleChange, i18nAdapter, queryClient, auth, accessPolicy],
  );
  const { prefs } = useDisplayPreferences();
  const chosen = designs.find((d) => d.id === prefs.design) ?? design;
  const defaults =
    installationDefaults || prefs.density
      ? { ...installationDefaults, ...(prefs.density ? { density: prefs.density } : {}) }
      : undefined;
  return (
    <I18nProvider adapter={i18nAdapter}>
      <AuthProvider auth={auth}>
        <AccessProvider policy={accessPolicy} auth={auth}>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <UIProvider design={chosen} defaults={defaults}>
                <AppliedFill />
                {/* Inside the UI provider and above the router: the figure row's fold is one
                    choice the operator makes once and every route reads, so it cannot live in a
                    layout a navigation remounts. */}
                <PreferenceNamespaceContext.Provider value={namespace}>
                <TilesCollapseProvider namespace={namespace}>
                  <ConsoleProductProvider subjects={product.subjects} brand={product.brand} booleans={product.booleans} references={product.references} chips={product.chips}>
                    <ConsoleDesignContext.Provider value={design}>
                      <ConsoleDesignsContext.Provider value={designs}>{children}</ConsoleDesignsContext.Provider>
                    </ConsoleDesignContext.Provider>
                  </ConsoleProductProvider>
                </TilesCollapseProvider>
                </PreferenceNamespaceContext.Provider>
                {drawErrors ? <ErrorDialog detail={errorDetail} /> : null}
                {drawToasts ? <ToastContainer /> : null}
              </UIProvider>
            </TooltipProvider>
          </QueryClientProvider>
        </AccessProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
