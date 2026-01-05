import { useEffect, useRef } from "react";

type OcrStatus = "PENDING" | "PROCESSING" | "DONE" | "FAILED";

interface UseOcrPollingParams {
  attachmentId?: string;
  ocrStatus?: OcrStatus;
  fetchOcrStatus: (attachmentId: string) => Promise<void>;
  intervalMs?: number;
}

export function useOcrPolling({
  attachmentId,
  ocrStatus,
  fetchOcrStatus,
  intervalMs = 3000,
}: UseOcrPollingParams) {
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!attachmentId) return;
    if (!ocrStatus) return;

    if (ocrStatus === "DONE" || ocrStatus === "FAILED") {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = window.setInterval(() => {
      fetchOcrStatus(attachmentId);
    }, intervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [attachmentId, ocrStatus, fetchOcrStatus, intervalMs]);
}
