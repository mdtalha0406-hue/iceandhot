import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  Check,
  ExternalLink,
  History,
  Printer,
  Receipt,
  Settings,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AdminAuthConfig,
  Bill,
  BillingTab,
  Expense,
  MenuItem,
  PreOrder,
  ShopSettings,
} from '../types';
import { formatDateKey, formatThermalReceiptText } from '../utils/billingMath';
import { downloadTextFile, printBillToThermalPrinter } from '../utils/thermalPrinter';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { POSView } from './billing/POSView';
import { AnalyticsView } from './billing/AnalyticsView';
import { ExpensesView } from './billing/ExpensesView';
import { HistoryView, MenuManagerView, PreOrdersView } from './billing/HistoryAndMenuViews';
import { SettingsView } from './billing/SettingsView';
import { ThermalReceiptContent } from './ThermalReceipt';

interface BillingAppProps {
  menu: MenuItem[];
  bills: Bill[];
  expenses: Expense[];
  preorders: PreOrder[];
  settings: ShopSettings;
  auth: AdminAuthConfig;
  onSaveBill: (bill: Bill) => Promise<void>;
  onToggleVoidBill: (bill: Bill) => Promise<void>;
  onSaveExpense: (exp: Expense) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onSaveMenuItem: (item: MenuItem) => Promise<void>;
  onDeleteMenuItem: (id: string) => Promise<void>;
  onUpdatePreOrder: (po: PreOrder) => Promise<void>;
  onDeletePreOrder: (id: string) => Promise<void>;
  onSaveSettings: (settings: ShopSettings) => void;
  onSaveAuth: (auth: AdminAuthConfig) => void;
  onClearSampleData: () => Promise<void>;
  onRestoreBackup: (payload: {
    menu: MenuItem[];
    bills: Bill[];
    expenses: Expense[];
    preorders: PreOrder[];
    settings: ShopSettings;
  }) => Promise<void>;
  onSetPrintBill: (bill: Bill | null) => void;
  onBackToWebsite: () => void;
}

const NAV_ITEMS: { id: BillingTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pos', label: 'Bill Counter', icon: Receipt },
  { id: 'analytics', label: 'Sales Summary', icon: BarChart3 },
  { id: 'expenses', label: 'Expenses', icon: Wallet },
  { id: 'history', label: 'Past Bills', icon: History },
  { id: 'menu', label: 'Menu Card', icon: BookOpen },
  { id: 'preorders', label: 'Bookings', icon: CalendarClock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BillingApp: React.FC<BillingAppProps> = ({
  menu,
  bills,
  expenses,
  preorders,
  settings,
  auth,
  onSaveBill,
  onToggleVoidBill,
  onSaveExpense,
  onDeleteExpense,
  onSaveMenuItem,
  onDeleteMenuItem,
  onUpdatePreOrder,
  onDeletePreOrder,
  onSaveSettings,
  onSaveAuth,
  onClearSampleData,
  onRestoreBackup,
  onSetPrintBill,
  onBackToWebsite,
}) => {
  const [tab, setTab] = useState<BillingTab>('pos');
  const [receiptModalBill, setReceiptModalBill] = useState<Bill | null>(null);
  const [printFeedback, setPrintFeedback] = useState('');
  const isOnline = useOnlineStatus();

  const todayKey = formatDateKey();
  const todayBills = useMemo(
    () => bills.filter((b) => b.dateKey === todayKey),
    [bills, todayKey]
  );
  const paidTodayCount = useMemo(
    () => todayBills.filter((b) => b.status === 'paid').length,
    [todayBills]
  );
  const newBookingCount = useMemo(
    () => preorders.filter((p) => p.status === 'new').length,
    [preorders]
  );

  const handleTriggerPrint = async (bill: Bill) => {
    onSetPrintBill(bill);
    setReceiptModalBill(bill);
    const mode = await printBillToThermalPrinter(bill, settings);
    setPrintFeedback(
      mode === 'usb'
        ? 'Sent directly to paired USB thermal printer.'
        : `Ready on ${settings.printerWidth === '2in' ? '2-inch' : settings.printerWidth} print layout.`
    );
  };

  const handleSaveBillFromPos = async (bill: Bill, shouldPrint: boolean) => {
    await onSaveBill(bill);
    if (shouldPrint) {
      await handleTriggerPrint(bill);
    } else {
      setPrintFeedback(`Saved ${bill.billNumber}`);
      setReceiptModalBill(bill);
    }
  };

  const isPosTab = tab === 'pos';

  return (
    <div
      className={`billing-app bg-[#F8F4EC] text-[#1F1D1A] flex ${
        isPosTab ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Royal Blue Sidebar matching public website theme */}
      <aside className="hidden md:flex w-[224px] shrink-0 bg-[#0B2E8A] text-white flex-col justify-between p-4 sticky top-0 h-screen border-r border-[#072063]">
        <div className="space-y-7">
          <div className="px-2.5 pt-1.5">
            <h1 className="text-[19px] font-bold tracking-tight text-white">
              {settings.shopName}
            </h1>
            <p className="text-xs font-medium text-[#F5D68B] mt-0.5">Counter Billing App</p>
          </div>

          <nav aria-label="Billing sections" className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#C98E23] text-white font-bold shadow-xs'
                      : 'text-[#E3E9F8] hover:bg-white/12 hover:text-white font-medium'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#BCC9EB]'}`} />
                    {label}
                  </span>
                  {id === 'preorders' && newBookingCount > 0 && (
                    <span className="text-[11px] font-bold px-1.5 py-0.5 rounded tabular-nums bg-white text-[#0B2E8A]">
                      {newBookingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/20 pt-4 px-1">
          <div className="px-2">
            <div className="flex items-center justify-between text-[11px] text-[#DCE4F7] tabular-nums mb-1.5">
              <span>Today&apos;s bills</span>
              <span className="text-white font-bold">
                {paidTodayCount} / {settings.dailyBillGoal}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#C98E23] rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.round((paidTodayCount / Math.max(1, settings.dailyBillGoal)) * 100))}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToWebsite}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#E3E9F8] hover:text-[#F5D68B] hover:bg-white/12 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Public Website
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 ${isPosTab ? 'lg:h-screen lg:overflow-hidden' : ''}`}>
        {/* Clean White Top Bar */}
        <header className="h-14 shrink-0 bg-white border-b border-[#E5DDD0] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="md:hidden text-base font-bold text-[#0B2E8A] whitespace-nowrap">
              {settings.shopName}
            </span>
            <span className="hidden md:inline text-[15px] font-bold text-[#1F1D1A] tracking-tight">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </span>
            <span className="hidden sm:inline text-xs text-[#5C544B] tabular-nums">
              · {paidTodayCount} bills today
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden lg:inline text-xs font-medium text-[#5C544B] font-num">
              {settings.hours}
            </span>
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2E8A]">
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </span>
            )}
            <button
              type="button"
              onClick={onBackToWebsite}
              className="md:hidden text-xs font-semibold text-[#0B2E8A] px-2.5 py-1.5 rounded-lg border border-[#C6D3F0] cursor-pointer"
            >
              Website
            </button>
          </div>
        </header>

        <main
          className={`flex-1 w-full mx-auto ${
            isPosTab
              ? 'p-3 sm:p-4 lg:overflow-hidden lg:min-h-0 max-w-[1600px] pb-24 lg:pb-4'
              : 'p-4 sm:p-6 max-w-[1440px] pb-24 md:pb-8'
          }`}
        >
          {tab === 'pos' && (
            <POSView
              menu={menu}
              todayBills={todayBills}
              settings={settings}
              onSaveBill={handleSaveBillFromPos}
            />
          )}
          {tab === 'analytics' && (
            <AnalyticsView bills={bills} expenses={expenses} settings={settings} />
          )}
          {tab === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              bills={bills}
              settings={settings}
              onSaveExpense={onSaveExpense}
              onDeleteExpense={onDeleteExpense}
            />
          )}
          {tab === 'history' && (
            <HistoryView
              bills={bills}
              settings={settings}
              onReprint={(bill) => void handleTriggerPrint(bill)}
              onToggleVoid={onToggleVoidBill}
            />
          )}
          {tab === 'menu' && (
            <MenuManagerView
              menu={menu}
              settings={settings}
              onSaveItem={onSaveMenuItem}
              onDeleteItem={onDeleteMenuItem}
            />
          )}
          {tab === 'preorders' && (
            <PreOrdersView
              preorders={preorders}
              onUpdateStatus={onUpdatePreOrder}
              onDelete={onDeletePreOrder}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              settings={settings}
              auth={auth}
              menu={menu}
              bills={bills}
              expenses={expenses}
              preorders={preorders}
              onSaveSettings={onSaveSettings}
              onSaveAuth={onSaveAuth}
              onClearSampleData={onClearSampleData}
              onRestoreBackup={onRestoreBackup}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Billing mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B2E8A] text-[#DCE4F7] border-t-2 border-[#C98E23] grid grid-cols-5 h-14"
      >
        {NAV_ITEMS.slice(0, 5).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10.5px] cursor-pointer ${
                active ? 'text-[#F5D68B] font-bold bg-[#072063]/70' : 'text-[#DCE4F7] font-medium'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">
                {id === 'pos' ? 'Billing' : id === 'analytics' ? 'Summary' : id === 'history' ? 'Bills' : id === 'menu' ? 'Menu' : label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Saved / Thermal Print Receipt Preview Modal */}
      {receiptModalBill && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Thermal receipt preview"
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
        >
          <div className="bg-[#F8F4EC] border border-[#E5DDD0] rounded-xl max-w-sm w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="px-5 py-3.5 bg-[#0B2E8A] text-white flex items-center justify-between gap-2 shrink-0 border-b-2 border-[#C98E23]">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#C98E23] text-white inline-flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span className="text-sm font-bold tabular-nums">
                  Bill Saved · Token #{receiptModalBill.tokenNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReceiptModalBill(null);
                  setPrintFeedback('');
                }}
                aria-label="Close receipt preview"
                className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex-1 min-h-0 overflow-y-auto flex justify-center bg-[#EFE9DD]">
              <div className="shadow-md h-fit">
                <ThermalReceiptContent bill={receiptModalBill} settings={settings} />
              </div>
            </div>

            <div className="p-4 bg-white border-t border-[#E5DDD0] space-y-2.5 shrink-0">
              {printFeedback && (
                <p className="text-xs text-center text-[#0B2E8A] font-semibold">
                  {printFeedback}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleTriggerPrint(receiptModalBill)}
                  className="min-h-[44px] rounded-lg bg-[#0B2E8A] hover:bg-[#072063] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#F5D68B]" />
                  Print ({settings.printerWidth === '2in' ? '2 in' : settings.printerWidth})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptModalBill(null);
                    setPrintFeedback('');
                  }}
                  className="min-h-[44px] rounded-lg bg-[#C98E23] hover:bg-[#B27B1A] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  New Bill
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `${receiptModalBill.billNumber}.txt`,
                    formatThermalReceiptText(receiptModalBill, settings)
                  )
                }
                className="w-full py-1 text-xs font-medium text-[#5C544B] hover:text-[#1F1D1A] underline cursor-pointer"
              >
                Download Thermal Slip (.txt) for Bluetooth / Mobile Printer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
