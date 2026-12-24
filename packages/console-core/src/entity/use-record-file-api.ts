import { useMemo, useRef } from "react";
import { createFileFieldApi, type FileFieldApi } from "@simplix-react/ui";

import type { RecordFileSource } from "./record-form-file";

/**
 * The attachment endpoints of a form's file source. The source's `onStored` is told after each
 * store and delete the server answered, by whichever callback the source carries at that moment,
 * so a screen that passes a new function each render keeps the same endpoints. A file is read
 * through the endpoints with the reader's sign-in unless the source says its files are public.
 */
export function useRecordFileApi(source: RecordFileSource): FileFieldApi {
  const { basePath, group, entityId, tempEntityId, directUpload, directDownload, publicRead } = source;
  const stored = useRef(source.onStored);
  stored.current = source.onStored;
  return useMemo(() => createFileFieldApi({ basePath, group, entityId, tempEntityId, directUpload, directDownload, authenticatedBlob: publicRead !== true, onMutated: () => stored.current?.() }), [basePath, group, entityId, tempEntityId, directUpload, directDownload, publicRead]);
}
