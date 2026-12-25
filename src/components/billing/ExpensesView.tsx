import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import type { Bill, Expense, ExpenseCategory, PaymentMode, ShopSettings } from '../../types';
import { expensesToCsv, formatCurrency, formatDateKey } from '../../utils/billingMath';
import { downloadTextFile } from '../../utils/thermalPrinter';

interface ExpensesViewProps {
  expenses: Expense[];
  bills: Bill[];
  settings: ShopSettings;
  onSaveExpense: (expense: Expense) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Milk & Dairy',
  'Coffee & Syrups',
  'Fresh Fruits & Veg',
  'Snacks & Groceries',
  'Cups & Packaging',
  'Staff Wages',
  'Rent & Utilities',
  'Maintenance',
  'Other',
];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  bills,
  settings,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Milk & Dairy');
  const [amount, setAmount] = useState('');
  const [dateKey, setDateKey] = useState(formatDateKey());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState<'All' | ExpenseCategory>('All');

  const todayKey = formatDateKey();

  const summary = useMemo(() => {
    const todayExp = expenses
      .filter((e) => e.dateKey === todayKey)
      .reduce((s, e) => s + e.amount, 0);
    const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
    const todayRev = bills
      .filter((b) => b.dateKey === todayKey && b.status === 'paid')
      .reduce((s, b) => s + b.total, 0);
    return {
      todayExp,
      totalExp,
      todayProfit: todayRev - todayExp,
    };
  }, [expenses, bills, todayKey]);

  const filtered = useMemo(() => {
    if (filterCat === 'All') return expenses;
    return expenses.filter((e) => e.category === filterCat);
  }, [expenses, filterCat]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = parseFloat(amount);
    if (!title.trim() || !Number.isFinite(amt) || amt <= 0) {
      setError('Enter an expense description and a valid amount greater than 0.');
      return;
    }

    const exp: Expense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: title.trim(),
      category,
      amount: Math.round(amt * 100) / 100,
      dateKey: dateKey || todayKey,
      createdAt: new Date().toISOString(),
      paymentMode,
      note: note.trim() || undefined,
    };
    await onSaveExpense(exp);
    setTitle('');
    setAmount('');
    setNote('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
            Daily Expenses
          </h2>
          <p className="text-xs text-[#5C544B] mt-0.5">
            Log fruit, bread, paneer, momos, milk, packaging, and staff costs against daily sales.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              `ice-and-hot-expenses-${todayKey}.csv`,
              expensesToCsv(filtered),
              'text/csv;charset=utf-8'
            )
          }
          className="min-h-[38px] px-4 rounded-lg border border-[#E5DDD0] bg-white hover:bg-[#F0EAE0] text-xs font-semibold text-[#1F1D1A] inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Today&apos;s Expenses</p>
          <p className="text-2xl font-extrabold text-[#B27B1A] mt-1.5 tabular-nums">
            {formatCurrency(summary.todayExp, settings.currencySymbol)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Today&apos;s Net Profit</p>
          <p
            className={`text-2xl font-extrabold mt-1.5 tabular-nums ${
              summary.todayProfit >= 0 ? 'text-[#0B2E8A]' : 'text-[#9E1B1F]'
            }`}
          >
            {formatCurrency(summary.todayProfit, settings.currencySymbol)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">All-Time Logged Expenses</p>
          <p className="text-2xl font-extrabold text-[#1F1D1A] mt-1.5 tabular-nums">
            {formatCurrency(summary.totalExp, settings.currencySymbol)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-[#E5DDD0] rounded-xl p-5 space-y-4"
          noValidate
        >
          <h3 className="text-sm font-bold text-[#1F1D1A]">Add Expense Entry</h3>

          {error && (
            <p role="alert" className="text-xs text-[#072063] bg-[#EEF2FB] border border-[#C6D3F0] rounded-lg px-3 py-2 font-medium">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="exp-title" className="block text-xs font-semibold text-[#1F1D1A]">
              Description
            </label>
            <input
              id="exp-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Farm Milk 10L"
              className="w-full min-h-[42px] px-3 rounded-lg border border-[#E5DDD0] text-sm focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="exp-amount" className="block text-xs font-semibold text-[#1F1D1A]">
                Amount ({settings.currencySymbol})
              </label>
              <input
                id="exp-amount"
                type="number"
                step="0.01"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="450"
                className="w-full min-h-[42px] px-3 rounded-lg border border-[#E5DDD0] text-sm tabular-nums focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exp-date" className="block text-xs font-semibold text-[#1F1D1A]">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="exp-cat" className="block text-xs font-semibold text-[#1F1D1A]">
                Category
              </label>
              <select
                id="exp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[42px] px-2.5 rounded-lg border border-[#E5DDD0] text-xs bg-white focus:outline-none focus:border-[#1F1D1A]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="exp-mode" className="block text-xs font-semibold text-[#1F1D1A]">
                Paid By
              </label>
              <select
                id="exp-mode"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full min-h-[42px] px-2.5 rounded-lg border border-[#E5DDD0] text-xs bg-white focus:outline-none focus:border-[#1F1D1A]"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-note" className="block text-xs font-semibold text-[#1F1D1A]">
              Vendor / Note (optional)
            </label>
            <input
              id="exp-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Local dairy vendor"
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#E5DDD0] text-xs focus:outline-none focus:border-[#1F1D1A]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C98E23]" />
            Save Expense
          </button>
        </form>

        {/* Expense Table */}
        <div className="lg:col-span-8 bg-white border border-[#E5DDD0] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5DDD0] flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#1F1D1A]">
              Expense Ledger ({filtered.length})
            </h3>
            <select
              aria-label="Filter expenses by category"
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value as 'All' | ExpenseCategory)}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#E5DDD0] bg-white focus:outline-none focus:border-[#1F1D1A]"
            >
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#FAF7F1] border-b border-[#E5DDD0] text-left text-[#5C544B]">
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Description</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Mode</th>
                  <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F4EC]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#5C544B]">
                      No expenses recorded yet. Use the form to log your first entry.
                    </td>
                  </tr>
                ) : (
                  filtered.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#FAF7F1]">
                      <td className="py-2.5 px-4 tabular-nums text-[#5C544B] whitespace-nowrap">
                        {exp.dateKey}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#1F1D1A]">
                        <div>{exp.title}</div>
                        {exp.note && <div className="text-[11px] font-normal text-[#5C544B]">{exp.note}</div>}
                      </td>
                      <td className="py-2.5 px-4 text-[#5C544B] whitespace-nowrap">
                        {exp.category}
                      </td>
                      <td className="py-2.5 px-4 text-[#5C544B]">{exp.paymentMode}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-[#1F1D1A] tabular-nums whitespace-nowrap">
                        {formatCurrency(exp.amount, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteExpense(exp.id)}
                          aria-label={`Delete expense ${exp.title}`}
                          className="p-1.5 text-[#8C8378] hover:text-[#0B2E8A] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
