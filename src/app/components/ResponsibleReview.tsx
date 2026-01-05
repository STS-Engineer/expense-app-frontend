import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const API_BASE = "http://127.0.0.1:5002/api";

export const ResponsibleReview: React.FC = () => {
  const { token } = useParams();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/responsible/reports/${token}`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setReport)
      .catch(() => setError("Invalid or expired approval link"))
      .finally(() => setLoading(false));
  }, [token]);

  const decide = async (decision: "approve" | "reject") => {
    if (decision === "reject" && !comment.trim()) {
      alert("Comment is required when rejecting");
      return;
    }

    setBusy(true);

    const res = await fetch(
      `${API_BASE}/responsible/reports/${token}/decision`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, comment }),
      }
    );

    if (!res.ok) {
      alert("Decision failed");
      setBusy(false);
      return;
    }

    setDone(true);
  };

  if (loading) return <div className="p-10">Loading…</div>;
  if (error) return <div className="p-10 text-red-600">{error}</div>;
  if (!report) return null;

  if (done) {
    return (
      <div className="p-10 max-w-xl mx-auto text-center">
        <h2 className="text-2xl font-semibold mb-4">Decision recorded</h2>
        <p className="text-gray-600">
          Thank you. This expense report has been processed.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Expense Report Approval</h1>

      {/* HEADER */}
      <div className="border rounded p-4 space-y-2">
        <p><strong>Concerned person:</strong> {report.concerned_person}</p>
        <p><strong>Department:</strong> {report.plant_department}</p>
        <p>
          <strong>Period:</strong> {report.date_start} → {report.date_end}
        </p>
        <p className="text-xl font-bold">
          Total: {report.total_amount_eur.toFixed(2)} EUR
        </p>

        <a
          href={`${API_BASE}/responsible/reports/${token}/pdf`}
          className="inline-block mt-3 px-4 py-2 bg-blue-600 text-white rounded"
        >
          Download full report (PDF)
        </a>
      </div>

      {/* ITEMS */}
      <div className="space-y-6">
        {report.items.map((item: any) => (
          <div key={item.id} className="border rounded p-4 space-y-3">
            <div>
              <p className="font-semibold">
                {item.topic} — {item.type}
              </p>
              <p className="text-sm text-gray-600">
                {item.payment_type} | {item.date}
              </p>
              <p className="mt-1 font-medium">
                {item.amount_eur != null
                  ? `${item.amount_eur.toFixed(2)} EUR`
                  : "Amount pending"}
              </p>
            </div>

            {item.attachments.map((a: any) => (
              <div key={a.id} className="border rounded p-3 bg-gray-50 space-y-2">
                <p className="text-sm font-medium">
                  📎 {a.filename} — OCR: {a.ocr_status}
                </p>

                <a
                  href={`${API_BASE}${a.view_url}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 underline text-sm"
                >
                  View attachment
                </a>

                {a.ocr_json?.ui_summary && (
                  <div className="bg-blue-50 p-2 rounded text-sm">
                    <p><strong>OCR summary:</strong></p>
                    {a.ocr_json.ui_summary.name && (
                      <p>Name: {a.ocr_json.ui_summary.name}</p>
                    )}
                    {a.ocr_json.ui_summary.summary && (
                      <p>Summary: {a.ocr_json.ui_summary.summary}</p>
                    )}
                    {a.ocr_json.ui_summary.amount && (
                      <p>Amount: {a.ocr_json.ui_summary.amount}</p>
                    )}
                  </div>
                )}

                {a.ocr_text && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">
                      Raw OCR text
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap text-xs bg-white p-2 border rounded">
                      {a.ocr_text}
                    </pre>
                  </details>
                )}

                {a.ocr_json && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">
                      Full LLM output (JSON)
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap text-xs bg-white p-2 border rounded">
                      {JSON.stringify(a.ocr_json, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* DECISION */}
      <div className="border-t pt-4 space-y-4">
        <textarea
          placeholder="Comment (required if rejecting)"
          className="w-full border rounded p-2"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <div className="flex gap-4 justify-end">
          <button
            onClick={() => decide("reject")}
            disabled={busy}
            className="px-4 py-2 border rounded text-red-600"
          >
            Reject
          </button>

          <button
            onClick={() => decide("approve")}
            disabled={busy}
            className="px-4 py-2 bg-green-600 text-white rounded"
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
};
