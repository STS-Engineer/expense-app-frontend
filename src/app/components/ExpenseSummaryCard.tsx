import React from "react";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { FileText, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import type { ApiExpenseItem } from "../types/expense";
import { Button } from "./ui/button";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://127.0.0.1:5002/api";

interface Props {
  item: ApiExpenseItem;
  canEdit: boolean;
  onRemove?: (itemId: string) => void;
}

export const ExpenseSummaryCard: React.FC<Props> = ({ item, canEdit, onRemove }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const { authFetch } = useAuth();

  const att = item.attachments?.[0];
  const ocrStatus = att?.ocr_status;

  // ✅ NEW: OCR UI SUMMARY
  const ui = att?.ocr_json?.ui_summary;

  const hasOriginal = item.amount != null && item.currency;
  const hasEur = item.amount_eur != null;

  // ✅ EXISTING amount line (UNCHANGED)
  const amountLine =
    hasEur
      ? `${Number(item.amount_eur).toFixed(2)} EUR`
      : hasOriginal
      ? `${item.currency} ${Number(item.amount).toFixed(2)} (conversion pending)`
      : "Amount required (OCR or manual)";

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  {item.topic}
                </Badge>
                <span className="text-sm text-gray-500">•</span>
                <span className="text-sm text-gray-600">{item.type}</span>
              </div>

              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-2xl font-semibold text-gray-900">{amountLine}</span>
                <span className="text-sm text-gray-500">
                  {new Date(item.date).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Payment: {item.payment_type}</span>

                {att && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <FileText className="h-4 w-4" />
                      {att.filename}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      OCR:
                      {ocrStatus === "PROCESSING" || ocrStatus === "PENDING" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processing
                        </>
                      ) : (
                        ocrStatus
                      )}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canEdit && onRemove && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRemove(item.id)}
                  className="text-red-600"
                >
                  Remove
                </Button>
              )}

              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  {isOpen ? <ChevronUp /> : <ChevronDown />}
                </Button>
              </CollapsibleTrigger>
            </div>
          </div>

          {/* =====================================================
              EXPANDED CONTENT
             ===================================================== */}
          <CollapsibleContent className="mt-4 pt-4 border-t border-gray-200">

            {/* ✅ OCR SUMMARY (FINAL) */}
            {ui && (
              <div className="mb-4 bg-blue-50 rounded-md p-3 text-sm">
                <p className="font-medium text-gray-700 mb-1">OCR Summary</p>

                {ui.name && (
                  <p>
                    <strong>Name:</strong> {ui.name}
                  </p>
                )}

                {ui.summary && (
                  <p>
                    <strong>Summary:</strong> {ui.summary}
                  </p>
                )}

                {ui.amount && (
                  <p>
                    <strong>Amount:</strong> {ui.amount}
                  </p>
                )}
              </div>
            )}

            {/* ✅ EXISTING OCR DETAILS (UNCHANGED) */}
            {att && (
              <div className="mb-3 bg-gray-50 rounded-md p-3 text-sm">
                <p className="font-medium text-gray-700 mb-1">OCR details</p>

                {hasOriginal ? (
                  <p className="text-gray-600">
                    Detected: {item.currency} {Number(item.amount).toFixed(2)}
                  </p>
                ) : (
                  <p className="text-orange-600">
                    OCR did not detect amount or currency — manual input required
                  </p>
                )}

                {hasEur && (
                  <p className="text-gray-600">
                    Converted: {Number(item.amount_eur).toFixed(2)} EUR
                  </p>
                )}

                {ocrStatus === "FAILED" && (
                  <p className="text-red-600">
                    OCR failed — please fill amount and currency manually
                  </p>
                )}
              </div>
            )}

            {/* ✅ EXISTING COMMENT (UNCHANGED) */}
            {item.comment && (
              <div className="bg-gray-50 rounded-md p-3">
                <p className="text-sm font-medium text-gray-700 mb-1">Comment:</p>
                <p className="text-sm text-gray-600">{item.comment}</p>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
};
