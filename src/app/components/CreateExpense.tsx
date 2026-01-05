import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { ArrowLeft, Plus, Send } from "lucide-react";
import { AddExpenseModal } from "./AddExpenseModal";
import { ExpenseSummaryCard } from "./ExpenseSummaryCard";
import type { ApiExpenseReport, ReferenceData, NewItemDraft, ApiExpenseItem } from "../types/expense";
import avoLogo from "./assets/avo-logo.png";

const API_BASE = "http://127.0.0.1:5002/api";

export const CreateExpense: React.FC = () => {
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reportIdFromUrl = params.get("reportId");

  const [reference, setReference] = useState<ReferenceData | null>(null);
  const [report, setReport] = useState<ApiExpenseReport | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Header form state (matches backend fields)
  const [concernedPerson, setConcernedPerson] = useState("");

  // ✅ FIX: this is a PERSON (free text), not a plant dropdown
  const [hierarchicalPlant, setHierarchicalPlant] = useState("");

  // ✅ Plant/Department is where the PLANTS list belongs (combined list)
  const [plantDepartment, setPlantDepartment] = useState("");

  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");

  const isLocked = report?.status && report.status !== "draft";

  const loadReference = async () => {
    const res = await authFetch(`${API_BASE}/reference-data`);
    if (!res.ok) throw new Error(await res.text());
    setReference((await res.json()) as ReferenceData);
  };

  const loadReport = async (id: string) => {
    const res = await authFetch(`${API_BASE}/expense-reports/${id}`);
    if (!res.ok) throw new Error(await res.text());
    const r = (await res.json()) as ApiExpenseReport;
    setReport(r);

    // hydrate header form
    setConcernedPerson(r.concerned_person);
    setHierarchicalPlant(r.hierarchical_plant); // ✅ PERSON
    setPlantDepartment(r.plant_department);
    setDateStart(r.date_start);
    setDateEnd(r.date_end);
  };

  useEffect(() => {
    setError("");
    loadReference()
      .then(() => {
        if (reportIdFromUrl) return loadReport(reportIdFromUrl);
      })
      .catch((e: any) => setError(e?.message || "Failed to load data"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ Build Plant/Department options:
  // plants + departments (deduped), because plants must appear here
  const plantDepartmentOptions = useMemo(() => {
    const plants = reference?.plants || [];
    const deps = reference?.departments || [];
    const all = [...plants, ...deps].map((x) => (x || "").trim()).filter(Boolean);
    return Array.from(new Set(all));
  }, [reference]);

  const headerValidForDraftCreate = useMemo(() => {
    if (!concernedPerson.trim()) return false;
    if (!hierarchicalPlant.trim()) return false; // ✅ person required
    if (!plantDepartment) return false;
    if (!dateStart || !dateEnd) return false;
    return true;
  }, [concernedPerson, hierarchicalPlant, plantDepartment, dateStart, dateEnd]);

  const createDraftIfNeeded = async (): Promise<ApiExpenseReport> => {
    if (report) return report;

    if (!headerValidForDraftCreate) {
      throw new Error("Please fill report details (including responsible person) before adding expenses.");
    }

    const payload: any = {
      concerned_person: concernedPerson.trim(),
      hierarchical_plant: hierarchicalPlant.trim(), // ✅ person
      hierarchical_plant_other: null, // keep backend field but unused here
      plant_department: plantDepartment,
      date_start: dateStart,
      date_end: dateEnd,
    };

    const res = await authFetch(`${API_BASE}/expense-reports`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(await res.text());
    const r = (await res.json()) as ApiExpenseReport;
    setReport(r);

    // Update URL so refresh keeps the draft
    navigate(`/create-expense?reportId=${r.id}`, { replace: true });

    return r;
  };

  const updateDraftHeader = async () => {
    if (!report || report.status !== "draft") return;

    const payload: any = {
      concerned_person: concernedPerson.trim(),
      hierarchical_plant: hierarchicalPlant.trim(),
      hierarchical_plant_other: null,
      plant_department: plantDepartment,
      date_start: dateStart,
      date_end: dateEnd,
    };

    const res = await authFetch(`${API_BASE}/expense-reports/${report.id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(await res.text());
    const updated = (await res.json()) as ApiExpenseReport;
    setReport(updated);
  };

  const pollOcr = async (attachmentId: string, reportId: string, maxMs = 20000) => {
    const start = Date.now();

    while (Date.now() - start < maxMs) {
      const res = await authFetch(`${API_BASE}/attachments/${attachmentId}/ocr`);
      if (!res.ok) return;

      const data = await res.json();
      const st = (data?.status || "").toUpperCase();

      if (st === "DONE" || st === "FAILED") {
        // OCR finished → reload report to get amount_eur + total
        await loadReport(reportId);
        return;
      }

      await new Promise((r) => setTimeout(r, 1200));
    }
  };

  const addExpense = async (draft: NewItemDraft) => {
    setError("");
    setBusy(true);

    try {
      const r = await createDraftIfNeeded();

      // keep header in sync (draft autosave)
      await updateDraftHeader();

      const finalTopic = draft.topic === "Other" ? (draft.topicOther || "Other") : draft.topic;
      const finalType = draft.type === "Other" ? (draft.typeOther || "Other") : draft.type;

      // 1) create item
      const itemRes = await authFetch(`${API_BASE}/expense-reports/${r.id}/items`, {
        method: "POST",
        body: JSON.stringify({
          topic: finalTopic,
          type: finalType,
          date: draft.date,
          payment_type: draft.payment_type,
          currency: draft.currency || null,
          amount: draft.amount ?? null,
          comment: draft.comment || null,
        }),
      });

      if (!itemRes.ok) throw new Error(await itemRes.text());
      const createdItem = (await itemRes.json()) as ApiExpenseItem;

      // 2) upload attachment
      const form = new FormData();
      form.append("file", draft.file);

      const attRes = await authFetch(`${API_BASE}/attachments/items/${createdItem.id}`, {
        method: "POST",
        body: form,
      });

      if (!attRes.ok) throw new Error(await attRes.text());
      const attachment = await attRes.json();

      // 3) poll OCR + reload report
      if (attachment?.id) {
        await pollOcr(attachment.id, r.id);
      }

      await loadReport(r.id);
    } catch (e: any) {
      setError(e?.message || "Failed to add expense");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (itemId: string) => {
    if (!report || report.status !== "draft") return;
    setBusy(true);
    setError("");
    try {
      const res = await authFetch(`${API_BASE}/items/${itemId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      await loadReport(report.id);
    } catch (e: any) {
      setError(e?.message || "Failed to remove item");
    } finally {
      setBusy(false);
    }
  };

  const deleteDraft = async () => {
    if (!report) return;

    const ok = window.confirm(
      "Are you sure you want to delete this draft expense report?\nAll items and attachments will be deleted."
    );
    if (!ok) return;

    try {
      const res = await authFetch(`${API_BASE}/expense-reports/${report.id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(await res.text());
      navigate("/dashboard");
    } catch (e: any) {
      alert(e.message || "Failed to delete report");
    }
  };

  const submitReport = async () => {
    if (!report) {
      setError("Create a draft and add at least one expense before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updateDraftHeader();

      const res = await authFetch(`${API_BASE}/expense-reports/${report.id}/submit`, { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      await loadReport(report.id);
      navigate("/dashboard");
    } catch (e: any) {
      setError(e?.message || "Submit failed");
    } finally {
      setBusy(false);
    }
  };

  const totalEur = useMemo(() => {
    if (!report) return 0;
    return Number(report.total_amount_eur || 0);
  }, [report]);

  const canAddItems = !!reference && !isLocked;

  return (
    <div className="app-expense-bg">
      <div className="min-h-screen">
        <header className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">
                    {isLocked ? "Expense Report (View)" : "New Expense Report"}
                  </h1>
                  <p className="text-sm text-gray-500">
                    {report ? `Status: ${report.status}` : "Create a draft and add items"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md mb-4">
              {error}
            </div>
          )}

          {!reference && (
            <div className="text-gray-500">Loading reference data…</div>
          )}

          {/* ❌ REJECTION NOTICE */}
          {report?.status === "rejected" && report.decision_comment && (
            <div className="mb-6 border border-red-300 bg-red-50 rounded p-4">
              <p className="font-semibold text-red-700 mb-1">
                This expense report was rejected
              </p>
              <p className="text-sm text-red-700">
                <strong>Reason:</strong> {report.decision_comment}
              </p>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isLocked) return;
              submitReport();
            }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle>Report Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="concernedPerson">Concerned Person *</Label>
                    <Input
                      id="concernedPerson"
                      value={concernedPerson}
                      onChange={(e) => setConcernedPerson(e.target.value)}
                      disabled={!!isLocked}
                      placeholder="e.g. John Doe"
                      required
                    />
                  </div>

                  {/* ✅ FIXED: Responsible person (free text) */}
                  <div className="space-y-2">
                    <Label htmlFor="hierarchicalPlant">Hierarchical Responsible (Person) *</Label>
                    <Input
                      id="hierarchicalPlant"
                      value={hierarchicalPlant}
                      onChange={(e) => setHierarchicalPlant(e.target.value)}
                      placeholder="e.g. ryhem arfaoui or ryhem.arfaoui@avocarbon.com"
                      disabled={!!isLocked}
                      required
                    />
                    <p className="text-xs text-gray-500">
                      This is the responsible person who will approve/reject (used for email routing).
                    </p>
                  </div>
                </div>

                {/* ✅ FIXED: PLANTS list belongs here (Plant / Department) */}
                <div className="space-y-2">
                  <Label htmlFor="plantDepartment">Plant / Department *</Label>
                  <Select value={plantDepartment} onValueChange={setPlantDepartment} disabled={!!isLocked}>
                    <SelectTrigger id="plantDepartment">
                      <SelectValue placeholder="Select plant / department" />
                    </SelectTrigger>
                    <SelectContent>
                      {plantDepartmentOptions.map((opt) => (
                        <SelectItem key={opt} value={opt}>
                          {opt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dateStart">Date Start *</Label>
                    <Input
                      id="dateStart"
                      type="date"
                      value={dateStart}
                      onChange={(e) => setDateStart(e.target.value)}
                      disabled={!!isLocked}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateEnd">Date End *</Label>
                    <Input
                      id="dateEnd"
                      type="date"
                      value={dateEnd}
                      onChange={(e) => setDateEnd(e.target.value)}
                      min={dateStart}
                      disabled={!!isLocked}
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Travel and Other Expenses</CardTitle>
                  <Button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={!canAddItems || busy}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Expense
                  </Button>
                </div>
              </CardHeader>

              <CardContent>
                {!report || report.items.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                    <p className="text-gray-500 mb-4">No expenses added yet</p>
                    <p className="text-xs text-gray-400 mb-4">
                      Fill the report details above, then add an expense item (with one attachment).
                    </p>
                    <Button type="button" onClick={() => setShowModal(true)} variant="outline" disabled={!canAddItems || busy}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add your first expense
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {report.items.map((it) => (
                      <ExpenseSummaryCard
                        key={it.id}
                        item={it}
                        canEdit={!isLocked}
                        onRemove={!isLocked ? removeItem : undefined}
                      />
                    ))}

                    <div className="flex justify-between items-center pt-4 border-t-2 border-gray-200">
                      <span className="text-lg font-semibold text-gray-900">Total EUR:</span>
                      <span className="text-2xl font-bold text-blue-600">{totalEur.toFixed(2)} EUR</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-4 justify-end">
              <Button type="button" variant="outline" onClick={() => navigate("/dashboard")}>
                Back
              </Button>

              {report?.status === "draft" && (
                <Button variant="outline" className="text-red-600 border-red-300 hover:bg-red-50" onClick={deleteDraft}>
                  Delete draft
                </Button>
              )}

              {!isLocked && (
                <Button
                  type="submit"
                  disabled={busy || !report || report.items.length === 0}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Submit Expense Report
                </Button>
              )}
            </div>
          </form>
        </main>

        {reference && (
          <AddExpenseModal
            open={showModal}
            onClose={() => setShowModal(false)}
            onAdd={addExpense}
            reference={reference}
          />
        )}
      </div>
    </div>
  );
};
