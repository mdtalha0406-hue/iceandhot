import { useEffect, useState } from 'react';
import type {
  AdminAuthConfig,
  AppView,
  Bill,
  Expense,
  MenuItem,
  PreOrder,
  ShopSettings,
} from './types';
import { DEFAULT_AUTH, DEFAULT_SETTINGS, SEED_MENU } from './data/seedData';
import {
  dbActions,
  getAdminSession,
  initializeDatabase,
  saveAuthConfig,
  saveSettings,
  setAdminSession,
} from './utils/db';
import { CafeWebsite } from './components/CafeWebsite';
import { BillingApp } from './components/BillingApp';
import { ThermalPrintContainer } from './components/ThermalReceipt';

export default function App() {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const startInBilling = params.get('app') === 'billing';

  const [view, setView] = useState<AppView>(startInBilling ? 'billing' : 'website');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => getAdminSession());

  const [menu, setMenu] = useState<MenuItem[]>(SEED_MENU);
  const [bills, setBills] = useState<Bill[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [preorders, setPreOrders] = useState<PreOrder[]>([]);
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS);
  const [auth, setAuth] = useState<AdminAuthConfig>(DEFAULT_AUTH);
  const [printBill, setPrintBill] = useState<Bill | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    let active = true;
    void initializeDatabase().then((data) => {
      if (!active) return;
      setMenu(data.menu);
      setBills(data.bills);
      setExpenses(data.expenses);
      setPreOrders(data.preorders);
      setSettings(data.settings);
      setAuth(data.auth);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSignIn = () => {
    setAdminSession(true);
    setIsAuthenticated(true);
  };

  const handleSignOut = () => {
    setAdminSession(false);
    setIsAuthenticated(false);
  };

  const handleUpdateAuth = (next: AdminAuthConfig) => {
    setAuth(next);
    saveAuthConfig(next);
  };

  const handleSaveSettings = (next: ShopSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleSaveBill = async (bill: Bill) => {
    setBills((prev) => [bill, ...prev]);
    await dbActions.saveBill(bill);
  };

  const handleToggleVoidBill = async (bill: Bill) => {
    const updated: Bill = {
      ...bill,
      status: bill.status === 'paid' ? 'void' : 'paid',
    };
    setBills((prev) => prev.map((b) => (b.id === bill.id ? updated : b)));
    await dbActions.saveBill(updated);
  };

  const handleSaveExpense = async (exp: Expense) => {
    setExpenses((prev) => [exp, ...prev]);
    await dbActions.saveExpense(exp);
  };

  const handleDeleteExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    await dbActions.deleteExpense(id);
  };

  const handleSaveMenuItem = async (item: MenuItem) => {
    setMenu((prev) => {
      const exists = prev.some((m) => m.id === item.id);
      return exists ? prev.map((m) => (m.id === item.id ? item : m)) : [...prev, item];
    });
    await dbActions.saveMenuItem(item);
  };

  const handleDeleteMenuItem = async (id: string) => {
    setMenu((prev) => prev.filter((m) => m.id !== id));
    await dbActions.deleteMenuItem(id);
  };

  const handleSubmitPreOrder = (po: PreOrder) => {
    setPreOrders((prev) => [po, ...prev]);
    void dbActions.savePreOrder(po);
  };

  const handleUpdatePreOrder = async (po: PreOrder) => {
    setPreOrders((prev) => prev.map((p) => (p.id === po.id ? po : p)));
    await dbActions.savePreOrder(po);
  };

  const handleDeletePreOrder = async (id: string) => {
    setPreOrders((prev) => prev.filter((p) => p.id !== id));
    await dbActions.deletePreOrder(id);
  };

  const handleClearSampleData = async () => {
    await dbActions.clearSampleData();
    setBills((prev) => prev.filter((b) => !b.isSample));
    setExpenses((prev) => prev.filter((e) => !e.isSample));
  };

  const handleRestoreBackup = async (payload: {
    menu: MenuItem[];
    bills: Bill[];
    expenses: Expense[];
    preorders: PreOrder[];
    settings: ShopSettings;
  }) => {
    await dbActions.resetAllData(payload);
    setMenu(payload.menu);
    setBills(payload.bills);
    setExpenses(payload.expenses);
    setPreOrders(payload.preorders);
    setSettings(payload.settings);
  };

  return (
    <>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {view === 'website' ? (
        <CafeWebsite
          menu={menu}
          settings={settings}
          auth={auth}
          isAuthenticated={isAuthenticated}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onUpdateAuth={handleUpdateAuth}
          onOpenBillingApp={() => setView('billing')}
          onSubmitPreOrder={handleSubmitPreOrder}
        />
      ) : (
        <BillingApp
          menu={menu}
          bills={bills}
          expenses={expenses}
          preorders={preorders}
          settings={settings}
          auth={auth}
          onSaveBill={handleSaveBill}
          onToggleVoidBill={handleToggleVoidBill}
          onSaveExpense={handleSaveExpense}
          onDeleteExpense={handleDeleteExpense}
          onSaveMenuItem={handleSaveMenuItem}
          onDeleteMenuItem={handleDeleteMenuItem}
          onUpdatePreOrder={handleUpdatePreOrder}
          onDeletePreOrder={handleDeletePreOrder}
          onSaveSettings={handleSaveSettings}
          onSaveAuth={handleUpdateAuth}
          onClearSampleData={handleClearSampleData}
          onRestoreBackup={handleRestoreBackup}
          onSetPrintBill={setPrintBill}
          onBackToWebsite={() => setView('website')}
        />
      )}

      {/* Hidden DOM container revealed strictly by @media print for 58mm/80mm thermal output */}
      <ThermalPrintContainer bill={printBill} settings={settings} />
    </>
  );
}
