// src/app/types/expense.ts

export type ApiExpenseReportStatus = "draft" | "pending" | "approved" | "rejected";

export interface ApiUser {
  id: string;
  email: string;
  name: string;
  role: string; // "EMPLOYEE" now
}

export interface ReferenceData {
  plants: string[];
  departments: string[];
  expense_topics: string[];
  expense_types: string[];
  currencies: string[];
  payment_types: string[];
}

export interface ApiAttachment {
  id: string;
  expense_item_id: string;
  filename: string;
  content_type: string;
  ocr_status?: string | null; // PENDING/PROCESSING/DONE/FAILED
  ocr_json?: Record<string, any> | null;
}

export interface ApiExpenseItem {
  id: string;
  report_id: string;
  topic: string;
  type: string;
  date: string;
  payment_type: string;
  comment?: string | null;
  currency?: string | null;
  amount?: number | null;
  amount_eur?: number | null;
  exchange_rate?: number | null;
  exchange_rate_date?: string | null;
  amount_source?: string | null; 

  attachments: ApiAttachment[];
}

export interface ApiExpenseReport {
  id: string;
  user_id: string;

  concerned_person: string;

  hierarchical_plant: string;
  hierarchical_plant_other?: string | null;

  plant_department: string;
  date_start: string;
  date_end: string;

  status: ApiExpenseReportStatus;
  total_amount_eur: number;

  submitted_at?: string | null;
  decision_at?: string | null;
  decision_comment?: string | null;
  created_at: string;

  items: ApiExpenseItem[];
}

// Local UI helper type for “new item draft” before backend creates it
export interface NewItemDraft {
  topic: string;
  topicOther?: string;
  type: string;
  typeOther?: string;
  date: string;
  payment_type: string;
  currency?: string;
  amount?: number;
  comment?: string;
  file: File;
}
