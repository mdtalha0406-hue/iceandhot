import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { Bill, Expense, ShopSettings } from '../../types';
import { billsToCsv, computeAnalytics, formatCurrency, formatDateKey } from '../../utils/billingMath';
import { downloadTextFile } from '../../utils/thermalPrinter';

interface AnalyticsViewProps {
  bills: Bill[];
  expenses: Expense[];
  settings: ShopSettings;
}

type RangeKey = 'today' | '7d' | '30d' | 'all';

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ bills, expenses, settings }) => {
  const [range, setRange] = useState<RangeKey>('7d');

  const { filteredBills, filteredExpenses, trendDays } = useMemo(() => {
    const now = new Date();
    const todayKey = formatDateKey(now);

    const cutoff = (days: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (days - 1));
      return formatDateKey(d);
    };

    if (range === 'today') {
      return {
        filteredBills: bills.filter((b) => b.dateKey === todayKey),
        filteredExpenses: expenses.filter((e) => e.dateKey === todayKey),
        trendDays: 7,
      };
    }
    if (range === '7d') {
      const c = cutoff(7);
      return {
        filteredBills: bills.filter((b) => b.dateKey >= c),
        filteredExpenses: expenses.filter((e) => e.dateKey >= c),
        trendDays: 7,
      };
    }
    if (range === '30d') {
      const c = cutoff(30);
      return {
        filteredBills: bills.filter((b) => b.dateKey >= c),
        filteredExpenses: expenses.filter((e) => e.dateKey >= c),
        trendDays: 14,
      };
    }
    return { filteredBills: bills, filteredExpenses: expenses, trendDays: 14 };
  }, [bills, expenses, range]);

  const data = useMemo(
    () => computeAnalytics(filteredBills, filteredExpenses, trendDays),
    [filteredBills, filteredExpenses, trendDays]
  );

  const trendData = useMemo(
    () => computeAnalytics(bills, expenses, trendDays).dailyTrend,
    [bills, expenses, trendDays]
  );

  const todayBillsCount = useMemo(() => {
    const dk = formatDateKey();
    return bills.filter((b) => b.dateKey === dk && b.status === 'paid').length;
  }, [bills]);

  const maxTrend = Math.max(
    1,
    ...trendData.map((d) => Math.max(d.revenue, d.expenses))
  );
  const maxHour = Math.max(1, ...data.hourlyRevenue.map((h) => h.revenue));

  const handleExportCsv = () => {
    const csv = billsToCsv(filteredBills);
    downloadTextFile(`ice-and-hot-sales-${range}-${formatDateKey()}.csv`, csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
            Sales &amp; Profit Summary
          </h2>
          <p className="text-xs text-[#5C544B] mt-0.5">
            Live numbers from your saved bills and daily expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F0EAE0] rounded-lg">
            {[
              { id: 'today' as RangeKey, label: 'Today' },
              { id: '7d' as RangeKey, label: '7 Days' },
              { id: '30d' as RangeKey, label: '30 Days' },
              { id: 'all' as RangeKey, label: 'All' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  range === item.id
                    ? 'bg-[#C98E23] text-white'
                    : 'text-[#3A332B] hover:text-[#1F1D1A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[36px] px-3.5 rounded-lg border border-[#E5DDD0] bg-white hover:bg-[#F0EAE0] text-xs font-semibold text-[#1F1D1A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Gross Revenue</p>
          <p className="text-2xl font-extrabold text-[#1F1D1A] mt-2 tabular-nums">
            {formatCurrency(data.totalRevenue, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#5C544B] mt-1 tabular-nums">
            {data.itemsSold} items sold
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Expenses</p>
          <p className="text-2xl font-extrabold text-[#B27B1A] mt-2 tabular-nums">
            {formatCurrency(data.totalExpenses, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#5C544B] mt-1 tabular-nums">
            {filteredExpenses.length} logged entries
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Net Profit</p>
          <p
            className={`text-2xl font-extrabold mt-2 tabular-nums ${
              data.netProfit >= 0 ? 'text-[#0B2E8A]' : 'text-[#9E1B1F]'
            }`}
          >
            {formatCurrency(data.netProfit, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-[#5C544B] mt-1 tabular-nums">
            {data.totalRevenue > 0
              ? `${Math.round((data.netProfit / data.totalRevenue) * 100)}% margin`
              : 'No sales yet'}
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5C544B]">Bills Completed</p>
          <p className="text-2xl font-extrabold text-[#1F1D1A] mt-2 tabular-nums">
            {data.billCount}
          </p>
          <p className="text-[11px] text-[#5C544B] mt-1 tabular-nums">
            Avg {formatCurrency(data.avgBillValue, settings.currencySymbol)} · Today {todayBillsCount}/{settings.dailyBillGoal}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#1F1D1A]">Revenue vs Expenses</h3>
              <p className="text-[11px] text-[#5C544B]">Last {trendDays} days</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#5C544B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0B2E8A]" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C98E23]" />
                Expense
              </span>
            </div>
          </div>

          <div className="h-[220px] flex items-end gap-1.5 pt-4 border-b border-[#EAE3D7] overflow-x-auto">
            {trendData.map((day) => {
              const revH = Math.max(day.revenue > 0 ? 4 : 0, (day.revenue / maxTrend) * 165);
              const expH = Math.max(day.expenses > 0 ? 4 : 0, (day.expenses / maxTrend) * 165);
              return (
                <div
                  key={day.dateKey}
                  className="flex-1 min-w-[26px] flex flex-col items-center justify-end gap-1.5"
                  title={`${day.label}: Sales ${formatCurrency(day.revenue, settings.currencySymbol)}, Expenses ${formatCurrency(day.expenses, settings.currencySymbol)}`}
                >
                  <div className="flex items-end gap-0.5 h-[168px]">
                    <div
                      className="w-2.5 sm:w-3 rounded-t-sm bg-[#0B2E8A] transition-all"
                      style={{ height: `${revH}px` }}
                    />
                    <div
                      className="w-2.5 sm:w-3 rounded-t-sm bg-[#C98E23] transition-all"
                      style={{ height: `${expH}px` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#5C544B] tabular-nums pb-1 whitespace-nowrap">
                    {trendDays <= 7 ? day.label : day.label.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hourly Rush Chart */}
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#1F1D1A]">Peak Shop Hours</h3>
            <p className="text-[11px] text-[#5C544B]">Revenue by hour (10 AM – 9 PM)</p>
          </div>
          <div className="h-[220px] flex items-end gap-1 pt-4 border-b border-[#EAE3D7] overflow-x-auto">
            {data.hourlyRevenue.map((bucket) => {
              const barH = Math.max(bucket.revenue > 0 ? 5 : 2, (bucket.revenue / maxHour) * 165);
              const isPeak = bucket.revenue > 0 && bucket.revenue === maxHour;
              return (
                <div
                  key={bucket.hour}
                  className="flex-1 min-w-[16px] flex flex-col items-center justify-end gap-1.5"
                  title={`${bucket.label}: ${formatCurrency(bucket.revenue, settings.currencySymbol)} (${bucket.count} bills)`}
                >
                  <div
                    className={`w-full max-w-[18px] rounded-t-sm transition-all ${
                      isPeak ? 'bg-[#C98E23]' : bucket.revenue > 0 ? 'bg-[#0B2E8A]' : 'bg-[#EAE3D7]'
                    }`}
                    style={{ height: `${barH}px` }}
                  />
                  <span className="text-[9.5px] tabular-nums text-[#5C544B] pb-1">
                    {bucket.hour % 2 === 1 ? bucket.label : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1F1D1A]">Category Breakdown</h3>
          <div className="space-y-3">
            {data.categoryBreakdown.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#1F1D1A]">{cat.category}</span>
                  <span className="text-[#5C544B] tabular-nums">
                    {formatCurrency(cat.revenue, settings.currencySymbol)} · {cat.percent}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F8F4EC] overflow-hidden">
                  <div
                    className="h-full bg-[#0B2E8A] rounded-full transition-all"
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#1F1D1A]">Order Channels</h3>
            <div className="space-y-2">
              {data.channelBreakdown.map((ch) => (
                <div key={ch.channel} className="flex items-center justify-between text-xs py-1 border-b border-[#F8F4EC] last:border-0">
                  <span className="font-medium text-[#1F1D1A]">{ch.channel}</span>
                  <span className="text-[#5C544B] tabular-nums">
                    {ch.count} bills · {formatCurrency(ch.revenue, settings.currencySymbol)} ({ch.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EAE3D7]">
            <h3 className="text-sm font-bold text-[#1F1D1A]">Payment Modes</h3>
            <div className="grid grid-cols-3 gap-2">
              {data.paymentBreakdown.map((pm) => (
                <div key={pm.mode} className="p-2.5 rounded-lg bg-[#F8F4EC] text-center">
                  <p className="text-[11px] text-[#5C544B] font-medium">{pm.mode}</p>
                  <p className="text-xs font-bold text-[#1F1D1A] mt-0.5 tabular-nums">
                    {pm.percent}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-5">
          <h3 className="text-sm font-bold text-[#1F1D1A] mb-3">Best-Selling Items</h3>
          {data.topItems.length === 0 ? (
            <p className="text-xs text-[#5C544B] py-8 text-center">
              No sales recorded in this period yet.
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E5DDD0] text-[#5C544B] text-left">
                  <th className="py-2 font-medium">Item</th>
                  <th className="py-2 font-medium text-right">Qty</th>
                  <th className="py-2 font-medium text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F4EC]">
                {data.topItems.map((item) => (
                  <tr key={item.name}>
                    <td className="py-2 pr-2 font-medium text-[#1F1D1A]">{item.name}</td>
                    <td className="py-2 text-right tabular-nums text-[#5C544B]">
                      {item.qty}
                    </td>
                    <td className="py-2 text-right tabular-nums font-bold text-[#1F1D1A]">
                      {formatCurrency(item.revenue, settings.currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
