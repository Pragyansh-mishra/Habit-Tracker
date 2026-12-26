import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Plus, Trash2, Wallet } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppStore } from "@/lib/store";
import { PAYMENT_METHODS, getCurrencySymbol } from "@/lib/defaults";
import { downloadFile, exportFinanceCsv } from "@/lib/storage";
import { toast } from "sonner";

const PIE_COLORS = ["#2A9D8F", "#4F7CAC", "#D98A2B", "#D06C5A", "#8B5CF6", "#5F8D6E", "#C85A7C", "#6B7280"];

export const Finance = () => {
  const {
    state,
    todayKey,
    addFinanceTransaction,
    deleteFinanceTransaction,
    addFinanceCategory,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
  } = useAppStore();

  const symbol = getCurrencySymbol(state.preferences.currency);
  const currentMonthPrefix = todayKey.slice(0, 7);

  const [txDialogOpen, setTxDialogOpen] = useState(false);
  const [txType, setTxType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(state.financeCategories.expense[0] || "Other");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [dateKey, setDateKey] = useState(todayKey);
  const [notes, setNotes] = useState("");
  const [newCatName, setNewCatName] = useState("");

  const [sgName, setSgName] = useState("");
  const [sgTarget, setSgTarget] = useState("");

  const stats = useMemo(() => {
    const totalIncome = state.financeTransactions
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const totalExpenses = state.financeTransactions
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + t.amount, 0);

    const monthTxs = state.financeTransactions.filter((t) => t.dateKey.startsWith(currentMonthPrefix));
    const monthIncome = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

    const expenseByCatMap = new Map<string, number>();
    for (const t of state.financeTransactions.filter((x) => x.type === "expense")) {
      expenseByCatMap.set(t.category, (expenseByCatMap.get(t.category) || 0) + t.amount);
    }
    const expenseByCat = Array.from(expenseByCatMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const monthlyMap = new Map<string, { month: string; income: number; expense: number; savings: number }>();
    for (const t of state.financeTransactions) {
      const m = t.dateKey.slice(0, 7);
      if (!monthlyMap.has(m)) monthlyMap.set(m, { month: m, income: 0, expense: 0, savings: 0 });
      const b = monthlyMap.get(m)!;
      if (t.type === "income") b.income += t.amount;
      else b.expense += t.amount;
      b.savings = b.income - b.expense;
    }
    const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

    return {
      totalIncome,
      totalExpenses,
      netSavings: totalIncome - totalExpenses,
      monthIncome,
      monthExpense,
      expenseByCat,
      monthlySeries,
    };
  }, [state.financeTransactions, currentMonthPrefix]);

  const handleSaveTx = () => {
    const val = parseFloat(amount);
    if (!Number.isFinite(val) || val <= 0) {
      toast.error("Enter a valid positive amount.");
      return;
    }
    addFinanceTransaction({
      type: txType,
      amount: val,
      category,
      paymentMethod,
      dateKey: dateKey || todayKey,
      notes: notes.trim() || undefined,
    });
    setAmount("");
    setNotes("");
    setTxDialogOpen(false);
    toast.success(`${txType === "income" ? "Income" : "Expense"} recorded`);
  };

  const handleAddSavingsGoal = () => {
    const target = parseFloat(sgTarget);
    if (!sgName.trim() || !Number.isFinite(target) || target <= 0) return;
    addSavingsGoal({ name: sgName.trim(), target, currentAmount: 0 });
    setSgName("");
    setSgTarget("");
    toast.success("Savings goal added");
  };

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Finance
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Lightweight personal tracking in {state.preferences.currency} ({symbol})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadFile(
                `my-progress-finance-${todayKey}.csv`,
                exportFinanceCsv(state),
                "text/csv;charset=utf-8;"
              )
            }
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> CSV
          </Button>
          <Button
            onClick={() => {
              setCategory(state.financeCategories[txType][0] || "Other");
              setTxDialogOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Transaction
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total Income", value: `${symbol}${stats.totalIncome.toLocaleString()}` },
          { label: "Total Expenses", value: `${symbol}${stats.totalExpenses.toLocaleString()}` },
          { label: "Net Savings", value: `${symbol}${stats.netSavings.toLocaleString()}` },
          { label: "This Month Spend", value: `${symbol}${stats.monthExpense.toLocaleString()}` },
        ].map((k) => (
          <div key={k.label} className="soft-card p-4">
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className="font-display text-xl font-semibold text-foreground mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="transactions" className="space-y-5">
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="charts">Charts</TabsTrigger>
          <TabsTrigger value="savings">Savings Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="soft-card p-5">
          {state.financeTransactions.length === 0 ? (
            <div className="text-center py-8">
              <Wallet className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No transactions logged yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left py-2 pr-3 font-medium">Date</th>
                    <th className="text-left py-2 pr-3 font-medium">Category</th>
                    <th className="text-left py-2 pr-3 font-medium">Method</th>
                    <th className="text-left py-2 pr-3 font-medium">Notes</th>
                    <th className="text-right py-2 pr-3 font-medium">Amount</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.financeTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">{tx.dateKey}</td>
                      <td className="py-2.5 pr-3 font-medium text-foreground">{tx.category}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{tx.paymentMethod}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground max-w-[180px] truncate">{tx.notes || "—"}</td>
                      <td
                        className={`py-2.5 pr-3 text-right font-semibold whitespace-nowrap ${
                          tx.type === "income" ? "text-emerald-600" : "text-foreground"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {symbol}
                        {tx.amount.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteFinanceTransaction(tx.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="charts" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Expense Categories</h2>
            {stats.expenseByCat.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">No expenses yet.</p>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.expenseByCat} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                      {stats.expenseByCat.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => `${symbol}${val.toLocaleString()}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Income vs Expenses</h2>
            {stats.monthlySeries.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">No monthly data yet.</p>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => `${symbol}${val.toLocaleString()}`} />
                    <Bar dataKey="income" fill="#2A9D8F" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" fill="#D06C5A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Savings Trend</h2>
            {stats.monthlySeries.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">Add transactions to see savings trend.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => `${symbol}${val.toLocaleString()}`} />
                    <Line type="monotone" dataKey="savings" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="savings" className="space-y-4">
          <div className="soft-card p-4 flex flex-col sm:flex-row gap-2.5">
            <Input value={sgName} onChange={(e) => setSgName(e.target.value)} placeholder="Savings goal name (e.g., Emergency Fund)" className="flex-1" />
            <Input type="number" value={sgTarget} onChange={(e) => setSgTarget(e.target.value)} placeholder={`Target (${symbol})`} className="sm:w-40" />
            <Button variant="outline" onClick={handleAddSavingsGoal}>
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>

          {state.savingsGoals.length === 0 ? (
            <div className="soft-card p-8 text-center text-sm text-muted-foreground">
              No savings goals yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.savingsGoals.map((g) => {
                const pct = g.target > 0 ? Math.min(100, Math.round((g.currentAmount / g.target) * 100)) : 0;
                return (
                  <div key={g.id} className="soft-card p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-sm">{g.name}</h3>
                      <button
                        type="button"
                        onClick={() => deleteSavingsGoal(g.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {symbol}{g.currentAmount.toLocaleString()} / {symbol}{g.target.toLocaleString()} ({pct}%)
                    </p>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => updateSavingsGoal(g.id, { currentAmount: g.currentAmount + 500 })}
                      >
                        +{symbol}500
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => updateSavingsGoal(g.id, { currentAmount: g.currentAmount + 1000 })}
                      >
                        +{symbol}1,000
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={txDialogOpen} onOpenChange={setTxDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Add Transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-1 p-1 bg-muted rounded-lg">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTxType(t);
                    setCategory(state.financeCategories[t][0] || "Other");
                  }}
                  className={`flex-1 py-1.5 text-sm font-medium rounded-md capitalize ${
                    txType === t ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium">Amount ({symbol})</label>
                <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 h-9" />
              </div>
              <div>
                <label className="text-xs font-medium">Date</label>
                <Input type="date" value={dateKey} onChange={(e) => setDateKey(e.target.value)} className="mt-1 h-9" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium">Category</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {state.financeCategories[txType].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Payment Method</label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Add custom category..."
                className="h-8 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                onClick={() => {
                  if (!newCatName.trim()) return;
                  addFinanceCategory(txType, newCatName.trim());
                  setCategory(newCatName.trim());
                  setNewCatName("");
                }}
              >
                Add
              </Button>
            </div>
            <div>
              <label className="text-xs font-medium">Notes (optional)</label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 h-9 text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setTxDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveTx}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};
