"use client";

import { ProjectExpense } from "@/types/projects";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CircleDollarSign,
  Edit,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface ProjectExpensesTabProps {
  projectId: number;
  projectTitle: string;
  onCountChange?: (count: number) => void;
  onChanged?: () => void;
}

const apiBase =
  process.env.NEXT_PUBLIC_API_URL || "https://yachu.baliyoventures.com/api/baliyo";

function formatPrice(n: number) {
  return `Rs. ${Number(n).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function ProjectExpensesTab({
  projectId,
  projectTitle,
  onCountChange,
  onChanged,
}: ProjectExpensesTabProps) {
  const [expenses, setExpenses] = useState<ProjectExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number | string>("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchExpenses = useCallback(
    async (searchQuery = "") => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ project: String(projectId) });
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        const res = await fetch(`${apiBase}/expenses/?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          const list: ProjectExpense[] = Array.isArray(data) ? data : data.results || [];
          setExpenses(list);
          if (!searchQuery.trim()) {
            onCountChange?.(list.length);
          }
        }
      } catch (err) {
        console.error("Error fetching expenses:", err);
      } finally {
        setLoading(false);
      }
    },
    [projectId, onCountChange]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchExpenses(search);
    }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [projectId, search, fetchExpenses]);

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setPrice("");
    setFormError("");
    setIsModalOpen(true);
  };

  const openEdit = (expense: ProjectExpense) => {
    setEditingId(expense.id);
    setName(expense.name || "");
    setPrice(expense.price ?? "");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(String(price));
    if (!name.trim() || isNaN(parsedPrice) || parsedPrice < 0) {
      setFormError("Enter a valid expense name and price.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const isEdit = editingId !== null;
      const url = isEdit ? `${apiBase}/expenses/${editingId}/` : `${apiBase}/expenses/`;
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: projectId,
          name: name.trim(),
          price: parsedPrice,
        }),
      });
      if (res.ok) {
        setIsModalOpen(false);
        setEditingId(null);
        setName("");
        setPrice("");
        await fetchExpenses(search);
        if (search.trim()) {
          // Refresh unfiltered count for tab badge
          const countRes = await fetch(`${apiBase}/expenses/?project=${projectId}`, {
            cache: "no-store",
          });
          if (countRes.ok) {
            const countData = await countRes.json();
            const list = Array.isArray(countData) ? countData : countData.results || [];
            onCountChange?.(list.length);
          }
        }
        onChanged?.();
      } else {
        const errData = await res.json().catch(() => ({}));
        setFormError(
          errData.detail ||
            errData.name?.[0] ||
            errData.price?.[0] ||
            "Failed to save expense."
        );
      }
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || "Failed to save expense.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`${apiBase}/expenses/${id}/`, { method: "DELETE" });
      if (res.ok) {
        setDeleteTarget(null);
        await fetchExpenses(search);
        if (search.trim()) {
          const countRes = await fetch(`${apiBase}/expenses/?project=${projectId}`, {
            cache: "no-store",
          });
          if (countRes.ok) {
            const countData = await countRes.json();
            const list = Array.isArray(countData) ? countData : countData.results || [];
            onCountChange?.(list.length);
          }
        }
        onChanged?.();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  const total = expenses.reduce((sum, e) => sum + (Number(e.price) || 0), 0);

  return (
    <div className="space-y-0 font-sans">
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-800 mb-0.5 flex items-center gap-2">
              <CircleDollarSign className="h-4 w-4 text-slate-700" /> Project Expenses
            </p>
            <p className="text-[11px] text-slate-500">
              Track project costs like travel, materials, and misc spending.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" /> Add Expense
          </button>
        </div>

        <div className="mt-3 relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by expense name..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-xs font-medium">Loading expenses...</span>
        </div>
      ) : expenses.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3 w-12 text-center">#</th>
                  <th className="px-5 py-3">Expense</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 hidden sm:table-cell">Added</th>
                  <th className="px-5 py-3 text-center w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {expenses.map((expense, idx) => (
                  <tr
                    key={expense.id}
                    className="hover:bg-slate-50/60 transition-colors group"
                  >
                    <td className="px-5 py-3.5 text-center text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-7 w-7 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                          <CircleDollarSign className="h-3.5 w-3.5 text-amber-600" />
                        </div>
                        <span className="font-semibold text-slate-800 truncate">
                          {expense.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-800">
                      {formatPrice(Number(expense.price) || 0)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 font-mono hidden sm:table-cell">
                      {expense.created_at
                        ? new Date(expense.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(expense)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit Expense"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ id: expense.id, name: expense.name })
                          }
                          disabled={deletingId === expense.id}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-30"
                          title="Delete Expense"
                        >
                          {deletingId === expense.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 bg-slate-50/80">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {expenses.length} expense{expenses.length !== 1 ? "s" : ""}
            </span>
            <span className="text-xs font-bold text-slate-900">
              Total: {formatPrice(total)}
            </span>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mb-3">
            <CircleDollarSign className="h-5 w-5 text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-600">
            {search.trim() ? "No expenses match your search" : "No expenses logged yet"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {search.trim()
              ? "Try a different search term"
              : 'Click "Add Expense" above to log project costs'}
          </p>
        </div>
      )}

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh] z-10"
            >
              <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/50">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingId ? "Edit Expense" : "Add Expense"}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate max-w-[240px] sm:max-w-none">
                    Attached to {projectTitle}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingId(null);
                  }}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 sm:p-6 overflow-y-auto">
                <form id="expense-form" onSubmit={handleSave} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Expense Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="E.g. Travel, Materials, Meals"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Price (Rs.) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      step="0.01"
                      placeholder="1500.00"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                      {formError}
                    </p>
                  )}
                </form>
              </div>

              <div className="flex items-center justify-end gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-semibold text-xs hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="expense-form"
                  disabled={saving || !name.trim() || price === ""}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {editingId ? "Save Changes" : "Add Expense"}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="fixed inset-0" onClick={() => setDeleteTarget(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xl z-10 space-y-5"
            >
              <div className="flex items-start gap-3.5 sm:gap-4">
                <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">Delete Expense</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-slate-800">"{deleteTarget.name}"</span>?
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deletingId === deleteTarget.id}
                  className="px-4 py-2 rounded-xl text-slate-600 font-semibold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(deleteTarget.id)}
                  disabled={deletingId === deleteTarget.id}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {deletingId === deleteTarget.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete Expense
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
