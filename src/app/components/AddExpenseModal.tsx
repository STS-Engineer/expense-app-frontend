// src/app/components/AddExpenseModal.tsx

import React, { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { X, Upload } from "lucide-react";
import type { NewItemDraft, ReferenceData } from "../types/expense";

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
  reference: ReferenceData;
  onAdd: (draft: NewItemDraft) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ open, onClose, onAdd, reference }) => {
  const [topic, setTopic] = useState("");
  const [topicOther, setTopicOther] = useState("");
  const [type, setType] = useState("");
  const [typeOther, setTypeOther] = useState("");

  const [currency, setCurrency] = useState<string>("");
  const [amount, setAmount] = useState<string>("");

  const [paymentType, setPaymentType] = useState("");
  const [date, setDate] = useState("");
  const [comment, setComment] = useState("");

  const [file, setFile] = useState<File | null>(null);

  const topicIsOther = useMemo(() => topic === "Other" || topic.toUpperCase() === "OTHER", [topic]);
  const typeIsOther = useMemo(() => type === "Other" || type.toUpperCase() === "OTHER", [type]);

  const reset = () => {
    setTopic("");
    setTopicOther("");
    setType("");
    setTypeOther("");
    setCurrency("");
    setAmount("");
    setPaymentType("");
    setDate("");
    setComment("");
    setFile(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!file) return;

    const parsedAmount = amount.trim() ? Number(amount) : undefined;
    const cleanedCurrency = currency.trim() ? currency.trim().toUpperCase() : undefined;

    const draft: NewItemDraft = {
      topic,
      topicOther: topicIsOther ? topicOther.trim() : undefined,
      type,
      typeOther: typeIsOther ? typeOther.trim() : undefined,
      date,
      payment_type: paymentType,
      currency: cleanedCurrency,
      amount: Number.isFinite(parsedAmount as any) ? parsedAmount : undefined,
      comment: comment.trim() ? comment.trim() : undefined,
      file,
    };

    onAdd(draft);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Add Travel and Other Expense</DialogTitle>
            <DialogClose asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <X className="h-4 w-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Topic */}
            <div className="space-y-2">
              <Label htmlFor="topic">Expense Topic *</Label>
              <Select value={topic} onValueChange={setTopic} required>
                <SelectTrigger id="topic">
                  <SelectValue placeholder="Select topic" />
                </SelectTrigger>
                <SelectContent>
                  {reference.expense_topics.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {topicIsOther && (
                <Input
                  placeholder="Enter custom topic"
                  value={topicOther}
                  onChange={(e) => setTopicOther(e.target.value)}
                  required
                />
              )}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Type *</Label>
              <Select value={type} onValueChange={setType} required>
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {reference.expense_types.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {typeIsOther && (
                <Input
                  placeholder="Enter custom type"
                  value={typeOther}
                  onChange={(e) => setTypeOther(e.target.value)}
                  required
                />
              )}
            </div>
          </div>

          {/* Currency & Amount (optional initially) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currency">Currency (optional, OCR can fill)</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger id="currency">
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  {reference.currencies.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (optional, OCR can fill)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          {/* Payment + Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="paymentType">Payment Type *</Label>
              <Select value={paymentType} onValueChange={setPaymentType} required>
                <SelectTrigger id="paymentType">
                  <SelectValue placeholder="Select payment type" />
                </SelectTrigger>
                <SelectContent>
                  {reference.payment_types.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment">Comment</Label>
            <Textarea
              id="comment"
              placeholder="Add any additional comments or notes..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>

          {/* Attachment (single) */}
          <div className="space-y-2">
            <Label htmlFor="justification">Justification *</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <div className="text-sm text-gray-600 mb-2">PDF / JPG / PNG</div>

              <Input
                id="justification"
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                }}
                className="hidden"
                required
              />

              <Label htmlFor="justification" className="cursor-pointer">
                <Button type="button" variant="outline" size="sm" asChild>
                  <span>Choose File</span>
                </Button>
              </Label>

              {file && <p className="text-sm text-green-600 mt-2">{file.name}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
              Add Expense
            </Button>
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
