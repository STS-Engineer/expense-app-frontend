// src/app/components/Dashboard.tsx

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { ApiExpenseReport } from "../types/expense";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import {
  Plus,
  LogOut,
  CheckCircle,
  XCircle,
  Clock,
  Pencil,
  FileText,
} from "lucide-react";
import avoLogo from "./assets/avo-logo.png";

const API_BASE = "http://127.0.0.1:5002/api";

export const Dashboard: React.FC = () => {
  const { user, logout, authFetch } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<ApiExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    const res = await authFetch(`${API_BASE}/expense-reports`);
    if (res.ok) setReports(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // KPI COUNTS
  const stats = useMemo(() => {
    return {
      total: reports.length,
      pending: reports.filter(r => r.status === "pending").length,
      approved: reports.filter(r => r.status === "approved").length,
      rejected: reports.filter(r => r.status === "rejected").length,
    };
  }, [reports]);

  const sorted = useMemo(
    () => [...reports].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    [reports]
  );

  const statusBadge = (r: ApiExpenseReport) => {
    switch (r.status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-700"><CheckCircle className="h-3 w-3 mr-1" /> Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-700"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      default:
        return <Badge variant="outline">Draft</Badge>;
    }
  };

  return (
    <div className="app-expense-bg min-h-screen">
      {/* HEADER */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src={avoLogo} className="h-9" />
            <div>
              <h1 className="text-xl font-semibold">Expense Reports</h1>
              <p className="text-sm text-gray-500">Your submissions & approvals</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-sm">Reports</p><p className="text-2xl font-bold">{stats.total}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm">Pending</p><p className="text-2xl font-bold text-yellow-600">{stats.pending}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm">Approved</p><p className="text-2xl font-bold text-green-600">{stats.approved}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm">Rejected</p><p className="text-2xl font-bold text-red-600">{stats.rejected}</p></CardContent></Card>
        </div>

        {/* ACTION */}
        <div className="flex justify-end">
          <Button onClick={() => navigate("/create-expense")} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> New Expense Report
          </Button>
        </div>

        {/* TABLE */}
        <Card>
          <CardHeader>
            <CardTitle>All Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-10 text-gray-500">Loading…</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Concerned</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {sorted.map((r) => (
                    <TableRow key={r.id} className="hover:bg-gray-50">
                      <TableCell className="text-sm text-gray-600">
                        {new Date(r.date_start).toLocaleDateString()} → {new Date(r.date_end).toLocaleDateString()}
                      </TableCell>

                      <TableCell className="font-medium">{r.concerned_person}</TableCell>

                      <TableCell>
                        <Badge variant="outline">{r.plant_department}</Badge>
                      </TableCell>

                      <TableCell className="font-semibold">
                        {Number(r.total_amount_eur || 0).toFixed(2)} EUR
                      </TableCell>

                      <TableCell className="space-y-1">
                        {statusBadge(r)}
                        {r.status === "rejected" && r.decision_comment && (
                          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">
                            <strong>Reason:</strong> {r.decision_comment}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/create-expense?reportId=${r.id}`)}
                        >
                          {r.status === "draft" ? (
                            <>
                              <Pencil className="h-4 w-4 mr-1" /> Continue
                            </>
                          ) : (
                            <>
                              <FileText className="h-4 w-4 mr-1" /> View
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};
