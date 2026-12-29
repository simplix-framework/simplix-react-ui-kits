// Side-effect: register the failure screens' own translations
import "./locales";

export { ErrorDialog } from "./error-dialog";
export type { ErrorDialogProps } from "./error-dialog";
export {
  AccessDeniedPage,
  AuthRequiredPage,
  FailurePage,
  NotFoundPage,
  ScreenErrorPage,
  ServerErrorPage,
  ServiceUnavailablePage,
} from "./error-pages";
export type { AccessDeniedPageProps, FailurePageProps } from "./error-pages";
export { useErrorsLeaveWithRoute } from "./errors-of-route";
export { holdFailedScreenLoads, ScreenLoadErrorPage } from "./screen-load";
export type { ScreenLoadErrorPageProps } from "./screen-load";
export { WindowScreen } from "./window-screen";
export { dismissAllErrors, dismissError, dispatchError, useErrorStore } from "@simplix-react/ui";
