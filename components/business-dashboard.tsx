"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { AllocationDonut, ExpenseCategoryDonut, PerformanceBarChart } from "./business-charts"
import {
  ArrowDownLeft, ArrowDownRight, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  ChartNoAxesCombined, ChevronDown, Download, Ellipsis, FileText, Filter,
  HandCoins, LayoutDashboard, Menu, Plus, Search, Settings2, Wallet, X, ReceiptText,
  PiggyBank, Banknote, Printer, House, MoreHorizontal, Check, ShieldCheck, HeartHandshake,
  Settings, LogOut, Pencil, Trash2, AlertTriangle
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { downloadCSV } from "@/lib/export"

type Section = "Overview" | "Income" | "Money allocation" | "Expenses" | "My salary" | "Savings" | "Reports" | "Settings"
type Transaction = {
  id: string
  name: string
  detail: string
  category?: string
  date: string
  occurred_at: string
  amount: number
  method: string
  kind: "income" | "expense" | "salary" | "savings"
  created_by?: string | null
  updated_by?: string | null
}

const BUSINESS_ID = "11111111-1111-1111-1111-111111111111"

const navItems: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Income", icon: ArrowDownLeft },
  { label: "Money allocation", icon: ChartNoAxesCombined },
  { label: "Expenses", icon: ReceiptText },
  { label: "My salary", icon: HandCoins },
  { label: "Savings", icon: PiggyBank },
  { label: "Reports", icon: FileText },
  { label: "Settings", icon: Settings },
]

const money = (amount: number) => `UGX ${new Intl.NumberFormat("en-UG").format(Math.round(amount))}`

function formatDate(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  if (sameDay) return `Today, ${time}`
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function capitalize(str: string) {
  if (!str) return ""
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

function getFirstName(user: any): string {
  if (!user) return "there"
  const metaName = user.user_metadata?.full_name || user.user_metadata?.name
  if (metaName && typeof metaName === "string") {
    return capitalize(metaName.trim().split(" ")[0])
  }
  const email = user.email ?? ""
  const prefix = email.split("@")[0] || "there"
  // Clean up dots/numbers if any and take first part
  const first = prefix.split(/[._-]/)[0]
  return capitalize(first)
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function getTodayLabel() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).toUpperCase()
}

function rowToTransaction(row: any): Transaction {
  return {
    id: row.id,
    name: row.name,
    detail: row.detail ?? "",
    category: row.category ?? undefined,
    date: formatDate(row.occurred_at),
    occurred_at: row.occurred_at,
    amount: Number(row.amount),
    method: row.method ?? "Mobile Money",
    kind: row.kind,
    created_by: row.created_by ?? null,
    updated_by: row.updated_by ?? null,
  }
}

function matchesSearch(t: Transaction, q: string) {
  if (!q.trim()) return true
  const s = q.trim().toLowerCase()
  return (
    t.name.toLowerCase().includes(s) ||
    t.detail.toLowerCase().includes(s) ||
    (t.category ?? "").toLowerCase().includes(s) ||
    t.method.toLowerCase().includes(s) ||
    (t.created_by ?? "").toLowerCase().includes(s) ||
    t.kind.toLowerCase().includes(s) ||
    String(t.amount).includes(s)
  )
}

function TrendChart({ months }: { months: { month: string; income: number; expense: number; saving: number }[] }) {
  if (!months.length) {
    return <div className="chart-wrap"><p className="empty-row">No activity in this period.</p></div>
  }
  const max = Math.max(...months.flatMap(m => [m.income, m.expense, m.saving]), 1)
  const x = (i: number) => 48 + i * (671 / Math.max(months.length - 1, 1))
  const y = (v: number) => 204 - (v / max) * 168

  const incomePts = months.map((m, i) => `${x(i)},${y(m.income)}`).join(" ")
  const expensePts = months.map((m, i) => `${x(i)},${y(m.expense)}`).join(" ")
  const savingPts = months.map((m, i) => `${x(i)},${y(m.saving)}`).join(" ")
  const area = `48,204 ${incomePts} ${x(months.length - 1)},204`

  return <div className="chart-wrap" aria-label="Monthly income, expenses and savings chart">
    <div className="chart-y-labels"><span>{Math.round(max / 1e6)}m</span><span>{Math.round(max * 0.75 / 1e6)}m</span><span>{Math.round(max * 0.5 / 1e6)}m</span><span>{Math.round(max * 0.25 / 1e6)}m</span><span>0</span></div>
    <svg className="trend-chart" viewBox="0 0 760 235" role="img" aria-label="Monthly income, expenses and savings">
      <defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#17365d" stopOpacity=".18"/><stop offset="100%" stopColor="#17365d" stopOpacity="0"/></linearGradient></defs>
      {[60, 96, 132, 168, 204].map(yy => <line key={yy} x1="48" x2="719" y1={yy} y2={yy} stroke="currentColor" className="chart-grid" />)}
      <polygon points={area} fill="url(#incomeFill)" />
      <polyline points={incomePts} fill="none" stroke="#17365d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={expensePts} fill="none" stroke="#59799d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={savingPts} fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {months.map((m, i) => <text key={m.month + i} x={x(i)} y="228" textAnchor="middle" className="chart-month">{m.month}</text>)}
      <circle cx={x(months.length - 1)} cy={y(months[months.length - 1].income)} r="5" fill="#17365d" stroke="white" strokeWidth="3" />
    </svg>
  </div>
}

function Modal({ type, onClose, onAdd }: { type: "income" | "expense" | "salary" | "savings"; onClose: () => void; onAdd: (entry: Omit<Transaction, "id" | "occurred_at" | "created_by" | "updated_by">) => Promise<void> }) {
  const [name, setName] = useState("")
  const [detail, setDetail] = useState("")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("Mobile Money")
  const [saving, setSaving] = useState(false)

  const titles: Record<string, string> = {
    income: "Add income", expense: "Add expense",
    salary: "Withdraw salary", savings: "Add savings contribution",
  }
  const nameLabels: Record<string, string> = {
    income: "Customer name", expense: "Expense description",
    salary: "Withdrawal note", savings: "Contribution note",
  }
  const detailLabels: Record<string, string> = {
    income: "Service provided", expense: "Category", salary: "Details", savings: "Details",
  }
  const defaults: Record<string, string> = {
    income: "Service received", expense: "Business expense",
    salary: "Salary withdrawal", savings: "Savings contribution",
  }

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-heading"><div><p className="eyebrow">NEW TRANSACTION</p><h2 id="modal-title">{titles[type]}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
      <form onSubmit={async (e) => {
        e.preventDefault()
        if (!name || !amount || saving) return
        setSaving(true)
        await onAdd({
          name,
          detail: detail || defaults[type],
          category: type === "expense" ? (detail || "Operating expenses") : undefined,
          date: "Just now",
          amount: Number(amount),
          method,
          kind: type,
        })
        setSaving(false)
      }}>
        <label>{nameLabels[type]}<input required autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder={type === "income" ? "e.g. Acme Traders" : type === "expense" ? "e.g. Printer paper" : "e.g. Monthly payout"}/></label>
        <label>{detailLabels[type]}<input value={detail} onChange={e=>setDetail(e.target.value)} placeholder={type === "expense" ? "e.g. Rent, Toner & printing" : "Optional details"}/></label>
        <div className="form-row">
          <label>Amount (UGX)<input required min="1" type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0"/></label>
          <label>Payment method<select value={method} onChange={e=>setMethod(e.target.value)}><option>Mobile Money</option><option>Cash</option><option>Bank transfer</option></select></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="button-primary" disabled={saving}><Plus size={16}/> {saving ? "Saving…" : `Save`}</button>
        </div>
      </form>
    </section>
  </div>
}

function AllocationPlanModal({ allocations, onClose, onSave }: {
  allocations: { name: string; percent: number }[]
  onClose: () => void
  onSave: (updated: { name: string; percent: number }[]) => Promise<void>
}) {
  const [items, setItems] = useState(allocations.map(a => ({ ...a })))
  const [saving, setSaving] = useState(false)

  const total = items.reduce((s, i) => s + Number(i.percent || 0), 0)
  const isValid = total === 100

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className="transaction-modal" role="dialog" aria-modal="true" style={{ maxWidth: 480 }}>
      <div className="modal-heading">
        <div>
          <p className="eyebrow">MONEY ALLOCATION</p>
          <h2>Edit allocation plan</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button>
      </div>

      <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b" }}>
        Set the percentage for each bucket. The total must equal <strong>100%</strong>.
      </p>

      <div style={{ display: "grid", gap: 10, maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
        {items.map((item, idx) => (
          <div key={item.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "8px 10px", border: "1px solid #e2e8f0", borderRadius: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#1e293b", flex: 1 }}>{item.name}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="number"
                min={0}
                max={100}
                value={item.percent}
                onChange={e => {
                  const copy = [...items]
                  copy[idx] = { ...copy[idx], percent: Number(e.target.value) }
                  setItems(copy)
                }}
                style={{ width: 70, height: 34, padding: "0 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14, textAlign: "right" }}
              />
              <span style={{ fontSize: 13, color: "#64748b", width: 16 }}>%</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 8, background: isValid ? "#edf2f7" : "#fff1e6", color: isValid ? "#17365d" : "#c2410c", fontSize: 13, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
        <span>Total allocated</span>
        <span>{total}% {isValid ? "✓" : "(must be 100%)"}</span>
      </div>

      <div className="modal-actions" style={{ marginTop: 16 }}>
        <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
        <button
          type="button"
          className="button-primary"
          disabled={!isValid || saving}
          onClick={async () => {
            setSaving(true)
            await onSave(items)
            setSaving(false)
          }}
        >
          {saving ? "Saving…" : "Save plan"}
        </button>
      </div>
    </section>
  </div>
}

function TransactionTable({ transactions, kind, onAdd, filterMethod }: {
  transactions: Transaction[]
  kind?: "income" | "expense"
  onAdd?: () => void
  filterMethod?: string
}) {
  const filtered = transactions
    .filter(t => !kind || t.kind === kind)
    .filter(t => !filterMethod || filterMethod === "All" || t.method === filterMethod)

  return <div className="table-scroll"><table><thead><tr><th>{kind === "expense" ? "DESCRIPTION" : "CUSTOMER / DESCRIPTION"}</th><th>DATE</th><th>{kind === "expense" ? "CATEGORY" : "METHOD"}</th><th className="align-right">AMOUNT</th></tr></thead><tbody>
    {filtered.map((t,i)=><tr key={t.id || `${t.name}-${i}`}><td><div className="transaction-person"><span className={`avatar avatar-${i%5}`}>{t.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</span><span><strong>{t.name}</strong><small>{t.detail}</small></span></div></td><td>{t.date}</td><td>{kind === "expense" ? <span className="payment-method"><span className="method-dot dot-cash"/>{t.category ?? t.detail}</span> : <span className="payment-method"><span className={`method-dot ${t.method === "Cash" ? "dot-cash" : t.method === "Bank transfer" ? "dot-bank" : "dot-mobile"}`}/>{t.method}</span>}</td><td className={`align-right amount ${t.kind === "income" ? "positive" : "negative"}`}>{t.kind === "income" ? "+" : "−"}{money(t.amount)}</td></tr>)}
    {filtered.length === 0 && <tr><td colSpan={4} className="empty-row">No matching transactions.</td></tr>}
  </tbody></table>{onAdd && <button className="table-footer-button" onClick={onAdd}>View all transactions <ArrowUpRight size={15}/></button>}</div>
}

function MetricCard({ title, value, icon: Icon, tone, change, helper }: { title: string; value: string; icon: typeof Wallet; tone: string; change: string; helper: string }) {
  return <article className="metric-card"><div className="metric-top"><span>{title}</span><span className={`metric-icon ${tone}`}><Icon size={18}/></span></div><strong className="metric-value">{value}</strong><div className="metric-bottom"><span className="metric-change"><ArrowUpRight size={14}/>{change}</span><span>{helper}</span></div></article>
}

type Bucket = { name: string; percent: number; inTotal: number; outTotal: number; balance: number }

type Summary = {
  income: number; expenses: number; salary: number; savings: number
  months: { month: string; income: number; expense: number; saving: number }[]
  allocations: { name: string; percent: number }[]
  buckets: Bucket[]
}

function bucketBalance(summary: Summary, names: string[]) {
  return summary.buckets
    .filter(b => names.some(n => b.name.toLowerCase().includes(n.toLowerCase())))
    .reduce((s, b) => s + b.balance, 0)
}

function Overview({ summary, transactions, openAdd, setSection, onExportReport, search }: {
  summary: Summary; transactions: Transaction[]; openAdd: () => void
  setSection: (s: Section) => void; onExportReport: () => void; search: string
}) {
  const salaryBalance = bucketBalance(summary, ["salary"])
  const savingsBalance = bucketBalance(summary, ["savings"])
  const balance = summary.income - summary.expenses - salaryBalance - savingsBalance

  const recentFiltered = search.trim()
    ? transactions.filter(t => matchesSearch(t, search))
    : transactions

  const cards = [
    { title: "Total income", value: money(summary.income), icon: ArrowDownLeft, tone: "tone-green", change: "this month", helper: "vs last month" },
    { title: "Total expenses", value: money(summary.expenses), icon: ArrowUpRight, tone: "tone-coral", change: "this month", helper: "vs last month" },
    { title: "Owner’s salary", value: money(salaryBalance), icon: Banknote, tone: "tone-blue", change: "available", helper: "after withdrawals" },
    { title: "Business savings", value: money(savingsBalance), icon: PiggyBank, tone: "tone-gold", change: "available", helper: "after expenses" },
  ]
  const allocDonut = summary.buckets.map((b, i) => ({
    name: b.name, percent: b.percent, amount: Math.max(0, b.balance),
    color: `allocation-${["blue", "cyan", "lilac", "green", "amber"][i % 5]}`,
  }))
  return <>
    <section className="metrics-grid">{cards.map(c=><MetricCard key={c.title} {...c}/>)}</section>
    <section className="balance-banner"><div className="balance-copy"><div className="balance-label"><span className="balance-dot"/> AVAILABLE BUSINESS BALANCE <span className="balance-info" title="Funds available after current allocations">i</span></div><strong>{money(balance)}</strong><p>Looking good — you&apos;re keeping your business on track.</p></div><div className="balance-actions"><button className="button-light" onClick={onExportReport}><Download size={16}/> Export report</button><button className="button-translucent" onClick={openAdd}><Plus size={17}/> Add income</button></div><div className="banner-watermark"><Wallet size={100}/></div></section>
    <div className="content-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Cash flow</h2><p>Track your business performance over time</p></div><button className="period-button">This year <ChevronDown size={15}/></button></div><div className="chart-legend"><span><i className="legend-income"/>Income</span><span><i className="legend-expense"/>Expenses</span><span><i className="legend-saving"/>Savings</span></div><TrendChart months={summary.months}/></section>
      <section className="panel allocation-panel"><div className="panel-heading"><div><h2>Money allocation</h2><p>How your allocated funds are distributed</p></div><button aria-label="More allocation options" className="icon-button"><Ellipsis size={20}/></button></div><AllocationDonut data={allocDonut}/><button className="text-action" onClick={()=>setSection("Money allocation")}>Manage allocation <ArrowUpRight size={15}/></button></section></div>
    <section className="panel transactions-panel"><div className="panel-heading"><div><h2>{search.trim() ? "Search results" : "Recent transactions"}</h2><p>{search.trim() ? `Showing ${recentFiltered.length} match(es) for "${search}"` : "Your latest business activity"}</p></div><button className="button-secondary" onClick={()=>setSection("Income")}>See all <ArrowUpRight size={15}/></button></div><TransactionTable transactions={search.trim() ? recentFiltered.slice(0,10) : recentFiltered.slice(0,4)} onAdd={()=>setSection("Income")}/></section>
  </>
}

function SimpleHistory({ rows }: { rows: string[][] }) {
  return <div className="table-scroll"><table><thead><tr><th>ACTIVITY</th><th>DATE</th><th className="align-right">AMOUNT</th><th>STATUS</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td><strong>{r[0]}</strong></td><td>{r[1]}</td><td className={`align-right amount ${r[3]==="Withdrawn"?"negative":"positive"}`}>{r[3]==="Withdrawn"?"−":"+"}{r[2]}</td><td><span className={`status-pill ${r[3]==="Withdrawn"?"status-withdrawn":"status-added"}`}><Check size={12}/>{r[3]}</span></td></tr>)}</tbody></table></div>
}

function SettingsManager({ transactions, onUpdate, onDelete, search }: {
  transactions: Transaction[]
  onUpdate: (id: string, updates: Partial<Transaction>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  search: string
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<Transaction>>({})
  const [busy, setBusy] = useState(false)

  const filtered = search.trim() ? transactions.filter(t => matchesSearch(t, search)) : transactions

  const startEdit = (t: Transaction) => {
    setEditingId(t.id)
    setEditForm({ name: t.name, detail: t.detail, category: t.category, amount: t.amount, method: t.method, kind: t.kind })
  }
  const saveEdit = async () => {
    if (!editingId || busy) return
    setBusy(true)
    await onUpdate(editingId, editForm)
    setEditingId(null)
    setBusy(false)
  }
  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This will also remove its automatic allocation split.`)) return
    setBusy(true)
    await onDelete(id)
    setBusy(false)
  }

  return <div className="section-page">
    <div className="section-intro"><div>
      <p className="eyebrow">MANAGE YOUR DATA</p>
      <h2>Settings & Transactions</h2>
      <p>Fix mistakes by editing or deleting any transaction. Totals update automatically.</p>
    </div></div>
    <section className="panel list-panel">
      <div className="list-toolbar"><div><h3>All recorded transactions</h3><p>{search.trim() ? `Filtered by "${search}"` : "Edit a typo or delete accidental entries"}</p></div></div>
      <div className="table-scroll"><table>
        <thead><tr><th>TYPE</th><th>NAME / DETAIL</th><th>AMOUNT (UGX)</th><th>METHOD</th><th>ENTERED BY</th><th className="align-right">ACTIONS</th></tr></thead>
        <tbody>
          {filtered.map((t) => {
            const isEditing = editingId === t.id
            if (isEditing) {
              return <tr key={t.id}>
                <td><select value={editForm.kind} onChange={e => setEditForm({ ...editForm, kind: e.target.value as any })}><option value="income">Income</option><option value="expense">Expense</option><option value="salary">Salary</option><option value="savings">Savings</option></select></td>
                <td>
                  <input value={editForm.name ?? ""} onChange={e => setEditForm({ ...editForm, name: e.target.value })} onKeyDown={e => { if (e.key === "Enter") saveEdit() }} placeholder="Name" style={{ marginBottom: 4 }} />
                  <input value={editForm.detail ?? ""} onChange={e => setEditForm({ ...editForm, detail: e.target.value })} onKeyDown={e => { if (e.key === "Enter") saveEdit() }} placeholder="Detail / Category" />
                </td>
                <td><input type="number" value={editForm.amount ?? ""} onChange={e => setEditForm({ ...editForm, amount: Number(e.target.value) })} onKeyDown={e => { if (e.key === "Enter") saveEdit() }} /></td>
                <td><select value={editForm.method} onChange={e => setEditForm({ ...editForm, method: e.target.value })}><option>Mobile Money</option><option>Cash</option><option>Bank transfer</option></select></td>
                <td>{t.created_by ?? "—"}</td>
                <td className="align-right">
                  <button className="button-primary" onClick={saveEdit} disabled={busy} style={{ marginRight: 6 }}>Save</button>
                  <button className="button-secondary" onClick={() => setEditingId(null)} disabled={busy}>Cancel</button>
                </td>
              </tr>
            }
            return <tr key={t.id}>
              <td><strong style={{ textTransform: "capitalize" }}>{t.kind}</strong></td>
              <td><strong>{t.name}</strong><br/><small>{t.detail}</small></td>
              <td className={`amount ${t.kind === "income" ? "positive" : "negative"}`}>{money(t.amount)}</td>
              <td>{t.method}</td>
              <td>
                <div style={{ fontSize: 12 }}>
                  <strong>{t.created_by ?? "—"}</strong>
                  {t.updated_by && <div style={{ color: "#64748b", fontSize: 11 }}>edited by {t.updated_by}</div>}
                </div>
              </td>
              <td className="align-right">
                <button className="button-secondary" onClick={() => startEdit(t)} style={{ marginRight: 6 }}><Pencil size={14}/> Edit</button>
                <button className="button-secondary" onClick={() => handleDelete(t.id, t.name)} disabled={busy}><Trash2 size={14}/> Delete</button>
              </td>
            </tr>
          })}
          {filtered.length === 0 && <tr><td colSpan={6} className="empty-row">No transactions found.</td></tr>}
        </tbody>
      </table></div>
    </section>
  </div>
}

function SectionContent({ section, summary, transactions, onAdd, onExportTransactions, onExportReport, onUpdateTransaction, onDeleteTransaction, search, onEditAllocations }: {
  section: Section; summary: Summary; transactions: Transaction[]
  onAdd: (kind: "income" | "expense" | "salary" | "savings") => void
  onExportTransactions: (kind?: "income" | "expense") => void
  onExportReport: (period: string) => void
  onUpdateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>
  onDeleteTransaction: (id: string) => Promise<void>
  search: string
  onEditAllocations: () => void
}) {
  const [period, setPeriod] = useState("Monthly")
  const [filterMethod, setFilterMethod] = useState<string>("All")

  const copy: Record<Section,{eyebrow:string;title:string;description:string}> = {
    Overview:{eyebrow:"YOUR BUSINESS AT A GLANCE",title:"Overview",description:"A clear picture of where your business stands."},
    Income:{eyebrow:"MONEY IN",title:"Income",description:"Every shilling your business earns, all in one place."},
    "Money allocation":{eyebrow:"PLAN WITH PURPOSE",title:"Money allocation",description:"Give every shilling a job before it gets spent."},
    Expenses:{eyebrow:"MONEY OUT",title:"Expenses",description:"Stay on top of spending and keep costs in check."},
    "My salary":{eyebrow:"PAY YOURSELF",title:"My salary",description:"Your hard work deserves a consistent reward."},
    Savings:{eyebrow:"BUILD YOUR FUTURE",title:"Business savings",description:"Small, steady contributions build a resilient business."},
    Reports:{eyebrow:"KNOW YOUR NUMBERS",title:"Reports",description:"Useful summaries to help you make confident decisions."},
    Settings:{eyebrow:"SETTINGS",title:"Settings",description:"Manage your transactions and account."},
  }
  const info = copy[section]
  if (section === "Overview") return null
  if (section === "Settings") {
    return <SettingsManager transactions={transactions} onUpdate={onUpdateTransaction} onDelete={onDeleteTransaction} search={search} />
  }

  const searchFiltered = search.trim() ? transactions.filter(t => matchesSearch(t, search)) : transactions

  const incomeCount = transactions.filter(t => t.kind === "income").length
  const expenseCount = transactions.filter(t => t.kind === "expense").length
  const avgSale = incomeCount ? Math.round(summary.income / incomeCount) : 0
  const salaryBalance = bucketBalance(summary, ["salary"])
  const savingsBalance = bucketBalance(summary, ["savings"])
  const salaryWithdrawals = transactions.filter(t => t.kind === "salary").reduce((s, t) => s + t.amount, 0)
  const savingsContributions = transactions.filter(t => t.kind === "savings").reduce((s, t) => s + t.amount, 0)

  const expenseByCategory: Record<string, number> = {}
  for (const t of transactions) {
    if (t.kind === "expense") {
      const cat = t.category || t.detail || "Other"
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + t.amount
    }
  }
  const totalExpenseAmount = Object.values(expenseByCategory).reduce((a, b) => a + b, 0)
  const expenseCategories = Object.entries(expenseByCategory)
    .map(([name, amount]) => ({
      name, amount,
      percent: totalExpenseAmount ? Math.round((amount / totalExpenseAmount) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  const icons = [House, Printer, BriefcaseBusiness, Banknote, PiggyBank, ShieldCheck, HeartHandshake]
  const colors = ["allocation-blue", "allocation-cyan", "allocation-lilac", "allocation-green", "allocation-amber", "allocation-cyan", "allocation-green"]

  return <div className="section-page">
    <div className="section-intro"><div><p className="eyebrow">{info.eyebrow}</p><h2>{info.title}</h2><p>{info.description}</p></div>{(section==="Income"||section==="Expenses")&&<button className="button-primary" onClick={()=>onAdd(section==="Income"?"income":"expense")}><Plus size={17}/> Add {section=== "Income"?"income":"expense"}</button>}</div>

    {section==="Income"&&<><div className="section-summary-grid">
      <MetricCard title="Income this month" value={money(summary.income)} icon={ArrowDownLeft} tone="tone-green" change="12.8%" helper="vs last month"/>
      <MetricCard title="Transactions" value={String(incomeCount)} icon={ReceiptText} tone="tone-blue" change="this month" helper="recorded"/>
      <MetricCard title="Average sale" value={money(avgSale)} icon={ChartNoAxesCombined} tone="tone-gold" change="this month" helper="per transaction"/>
    </div><section className="panel list-panel">
      <div className="list-toolbar">
        <div><h3>{search.trim() ? "Search results" : "All income"}</h3><p>{search.trim() ? `Showing ${searchFiltered.filter(t=>t.kind==="income").length} match(es) for "${search}"` : "Keep track of your customer payments"}</p></div>
        <div className="toolbar-actions">
          <button className="button-secondary" onClick={() => onExportTransactions("income")}><Download size={15}/> Export</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Payment method:</span>
        {["All", "Mobile Money", "Cash", "Bank transfer"].map(m => (
          <button key={m} onClick={() => setFilterMethod(m)} style={{ padding: "6px 12px", borderRadius: 20, border: "1px solid #e2e8f0", background: filterMethod === m ? "#17365d" : "#fff", color: filterMethod === m ? "#fff" : "#475569", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{m}</button>
        ))}
      </div>
      <TransactionTable transactions={searchFiltered} kind="income" filterMethod={filterMethod}/>
    </section></>}

    {section==="Expenses"&&<><div className="section-summary-grid">
      <MetricCard title="Expenses this month" value={money(summary.expenses)} icon={ArrowUpRight} tone="tone-coral" change="4.2%" helper="vs last month"/>
      <MetricCard title="Transactions" value={String(expenseCount)} icon={ReceiptText} tone="tone-blue" change="this month" helper="recorded"/>
      <MetricCard title="Largest category" value={expenseCategories[0] ? money(expenseCategories[0].amount) : "—"} icon={BriefcaseBusiness} tone="tone-gold" change={expenseCategories[0]?.name ?? "none"} helper="of total expenses"/>
    </div><section className="panel expense-breakdown-panel"><div className="panel-heading"><div><h2>Expense breakdown</h2><p>Monthly spending by category</p></div><strong className="expense-breakdown-total">{money(summary.expenses)}</strong></div><ExpenseCategoryDonut data={expenseCategories} total={summary.expenses} totalLabel="UGX spent"/></section><section className="panel list-panel">
      <div className="list-toolbar">
        <div><h3>{search.trim() ? "Search results" : "All expenses"}</h3><p>{search.trim() ? `Showing ${searchFiltered.filter(t=>t.kind==="expense").length} match(es) for "${search}"` : "Monitor where your business money goes"}</p></div>
        <div className="toolbar-actions">
          <button className="button-secondary" onClick={() => onExportTransactions("expense")}><Download size={15}/> Export</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Payment method:</span>
        {["All", "Mobile Money", "Cash", "Bank transfer"].map(m => (
          <button key={m} onClick={() => setFilterMethod(m)} style={{ padding: "6px 12px", borderRadius: 20, border: "1px solid #e2e8f0", background: filterMethod === m ? "#17365d" : "#fff", color: filterMethod === m ? "#fff" : "#475569", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{m}</button>
        ))}
      </div>
      <TransactionTable transactions={searchFiltered} kind="expense" filterMethod={filterMethod}/>
    </section></>}

    {section==="Money allocation"&&<div className="allocation-page-grid"><section className="panel allocation-detail-panel"><div className="panel-heading"><div><h2>Monthly distribution</h2><p>Based on allocated funds of {money(summary.income)}</p></div><button className="period-button" onClick={onEditAllocations}>Edit plan <Settings2 size={15}/></button></div><div className="allocation-large-total"><span>Allocated this month</span><strong>{money(summary.income)}</strong><div className="allocation-track"><span className="allocation-blue" style={{width:"100%"}}/></div><small>100% of allocation plan assigned</small></div>{summary.buckets.map((b, i) => {
      const Icon = icons[i % icons.length]
      return <div className="allocation-detail-row" key={b.name}>
        <span className="allocation-detail-icon"><Icon size={18}/></span>
        <div className="allocation-detail-main">
          <div className="allocation-row"><span>{b.name}</span><strong>{b.percent}%</strong></div>
          <div className="allocation-track"><span className={colors[i % colors.length]} style={{width:`${b.percent}%`}}/></div>
        </div>
        <strong>{money(b.balance)}</strong>
      </div>
    })}</section><section className="panel allocation-note"><span className="note-icon"><ChartNoAxesCombined size={22}/></span><h3>A simple plan for steady growth</h3><p>Set aside money for essentials, your salary, and savings as soon as income comes in. Adjust your percentages anytime as your business evolves.</p><button className="button-secondary" onClick={onEditAllocations}>Adjust percentages <ArrowUpRight size={15}/></button></section></div>}

    {section==="My salary"&&<><div className="salary-hero"><div><p className="eyebrow">SALARY AVAILABLE TO WITHDRAW</p><strong>{money(salaryBalance)}</strong><p>Withdrawn so far: {money(salaryWithdrawals)}</p></div><div className="salary-progress"><span>Monthly salary target</span><strong>UGX 2,000,000</strong><div className="allocation-track"><span className="allocation-green" style={{width:`${Math.min(100, (salaryBalance / 2000000) * 100)}%`}}/></div><small>{Math.round((salaryBalance / 2000000) * 100)}% of your target available</small></div><button className="button-light" onClick={()=>onAdd("salary")}><ArrowDownRight size={16}/> Withdraw salary</button></div><div className="section-summary-grid"><MetricCard title="Available to withdraw" value={money(salaryBalance)} icon={Wallet} tone="tone-green" change="Ready" helper="for you"/><MetricCard title="Withdrawn" value={money(salaryWithdrawals)} icon={ArrowDownRight} tone="tone-blue" change={`${transactions.filter(t=>t.kind==="salary").length} payouts`} helper="this month"/><MetricCard title="Year to date" value={money(salaryBalance * 12)} icon={ChartNoAxesCombined} tone="tone-gold" change="On track" helper="estimate"/></div><section className="panel list-panel"><div className="list-toolbar"><div><h3>Salary history</h3><p>Your personal pay, separate from business expenses</p></div><button className="button-secondary" onClick={() => onExportTransactions("income")}><Download size={15}/> Export</button></div><SimpleHistory rows={searchFiltered.filter(t=>t.kind==="salary").map(t => [t.name, t.date, money(t.amount), "Withdrawn"])}/></section></>}

    {section==="Savings"&&<><div className="savings-hero"><div className="savings-top"><span className="savings-icon"><PiggyBank size={22}/></span><span className="savings-status"><i/> ON TRACK</span></div><p className="eyebrow">YOUR BUSINESS SAVINGS</p><strong>{money(savingsBalance)}</strong><div className="savings-target"><span>Target: UGX 12,000,000</span><span>{Math.round((savingsBalance / 12000000) * 100)}%</span></div><div className="savings-track"><span style={{width:`${Math.min(100, (savingsBalance / 12000000) * 100)}%`}}/></div><p className="savings-sub">{money(Math.max(0, 12000000 - savingsBalance))} to reach your goal</p></div><div className="section-summary-grid"><MetricCard title="Added this month" value={money(savingsContributions)} icon={ArrowDownLeft} tone="tone-green" change="this month" helper="contributed"/><MetricCard title="Total balance" value={money(savingsBalance)} icon={PiggyBank} tone="tone-blue" change="all time" helper="available"/><MetricCard title="Withdrawn" value="UGX 0" icon={ArrowUpRight} tone="tone-gold" change="all time" helper="withdrawals"/></div><section className="panel list-panel"><div className="list-toolbar"><div><h3>Savings activity</h3><p>Contributions and withdrawals</p></div><button className="button-primary" onClick={()=>onAdd("savings")}><Plus size={16}/> Add contribution</button></div><SimpleHistory rows={searchFiltered.filter(t=>t.kind==="savings").map(t => [t.name, t.date, money(t.amount), "Added"])}/></section></>}

    {section==="Reports"&&<><div className="report-controls"><div className="report-tabs">{["Daily","Weekly","Monthly"].map(p=><button key={p} className={period===p?"selected":""} onClick={()=>setPeriod(p)}>{p}</button>)}</div><button className="button-secondary"><CalendarDays size={15}/> June 2025 <ChevronDown size={14}/></button></div><div className="section-summary-grid"><MetricCard title={`${period} income`} value={money(summary.income)} icon={ArrowDownLeft} tone="tone-green" change="this month" helper="vs previous period"/><MetricCard title={`${period} expenses`} value={money(summary.expenses)} icon={ArrowUpRight} tone="tone-coral" change="this month" helper="vs previous period"/><MetricCard title="Net profit" value={money(summary.income - summary.expenses)} icon={ChartNoAxesCombined} tone="tone-blue" change="this month" helper="vs previous period"/></div><section className="panel chart-panel"><div className="panel-heading"><div><h2>{period} performance</h2><p>Income, expenses and savings at a glance</p></div><button className="button-secondary" onClick={() => onExportReport(period)}><Download size={15}/> Download report</button></div><PerformanceBarChart data={summary.months.map(m => ({ month: m.month, income: m.income / 1e6, expense: m.expense / 1e6, saving: m.saving / 1e6 }))}/></section><section className="panel list-panel report-highlights"><h3>Period highlights</h3><div className="highlight-row"><span className="highlight-bullet green-bullet"/>Income this month: <strong>{money(summary.income)}</strong>.</div><div className="highlight-row"><span className="highlight-bullet blue-bullet"/>Saved balance: <strong>{money(savingsBalance)}</strong>.</div><div className="highlight-row"><span className="highlight-bullet gold-bullet"/>Net profit: <strong>{money(summary.income - summary.expenses)}</strong>.</div></section></>}
  </div>
}

export default function BusinessDashboard() {
  const router = useRouter()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userName, setUserName] = useState<string>("there")
  const [authChecking, setAuthChecking] = useState(true)
  const [section, setSection] = useState<Section>("Overview")
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<Summary>({ income: 0, expenses: 0, salary: 0, savings: 0, months: [], allocations: [], buckets: [] })
  const [modal, setModal] = useState<"income" | "expense" | "salary" | "savings" | null>(null)
  const [editPlanOpen, setEditPlanOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [monthFilter, setMonthFilter] = useState<string>("all")
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dynamic greeting with first name
  const title = useMemo(() => {
    if (section !== "Overview") return ""
    return `${getGreeting()}, ${userName}`
  }, [section, userName])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/login")
      } else {
        setUserEmail(data.session.user.email ?? null)
        setUserName(getFirstName(data.session.user))
        setAuthChecking(false)
        loadData()
      }
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login")
      else {
        setUserEmail(session.user.email ?? null)
        setUserName(getFirstName(session.user))
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)

    const { data: txRows, error: txError } = await supabase
      .from("transactions")
      .select("*")
      .eq("business_id", BUSINESS_ID)
      .order("occurred_at", { ascending: false })

    if (txError) { setError(txError.message); setLoading(false); return }

    const { data: allocRows } = await supabase
      .from("allocations")
      .select("*")
      .eq("business_id", BUSINESS_ID)

    const { data: logRows } = await supabase
      .from("allocations_log")
      .select("*")
      .eq("business_id", BUSINESS_ID)

    const txs = (txRows ?? []).map(rowToTransaction)
    setTransactions(txs)

    const scopedRows = monthFilter === "all"
      ? (txRows ?? [])
      : (txRows ?? []).filter((row: any) => {
          const d = new Date(row.occurred_at)
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
          return key === monthFilter
        })

    const scopedTxs = scopedRows.map(rowToTransaction)

    const sum = (kind: string) => scopedTxs.filter(t => t.kind === kind).reduce((s, t) => s + t.amount, 0)
    const income = sum("income"), expenses = sum("expense"), salary = sum("salary"), savings = sum("savings")

    const monthMap: Record<string, { month: string; income: number; expense: number; saving: number }> = {}
    for (const row of txRows ?? []) {
      const d = new Date(row.occurred_at)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      const label = d.toLocaleDateString("en-US", { month: "short" })
      if (!monthMap[key]) monthMap[key] = { month: label, income: 0, expense: 0, saving: 0 }
      if (row.kind === "income") monthMap[key].income += Number(row.amount)
      if (row.kind === "expense") monthMap[key].expense += Number(row.amount)
      if (row.kind === "savings") monthMap[key].saving += Number(row.amount)
    }
    const months = Object.values(monthMap)

    const bucketMap: Record<string, Bucket> = {}
    for (const a of allocRows ?? []) {
      bucketMap[a.name] = { name: a.name, percent: Number(a.percent), inTotal: 0, outTotal: 0, balance: 0 }
    }
    for (const l of logRows ?? []) {
      if (!bucketMap[l.bucket]) {
        bucketMap[l.bucket] = { name: l.bucket, percent: Number(l.percent ?? 0), inTotal: 0, outTotal: 0, balance: 0 }
      }
      if (l.direction === "out") bucketMap[l.bucket].outTotal += Number(l.amount)
      else bucketMap[l.bucket].inTotal += Number(l.amount)
    }
    const buckets = Object.values(bucketMap).map(b => ({
      ...b,
      balance: b.inTotal - b.outTotal,
    }))

    setSummary({
      income, expenses, salary, savings,
      months,
      allocations: (allocRows ?? []).map((a: any) => ({ name: a.name, percent: Number(a.percent) })),
      buckets,
    })
    setLoading(false)
  }

  useEffect(() => { if (!authChecking) loadData() }, [monthFilter])

  const addTransaction = async (entry: Omit<Transaction, "id" | "occurred_at" | "created_by" | "updated_by">) => {
    const { data: { user } } = await supabase.auth.getUser()
    const email = user?.email ?? "unknown"

    const { error: insertError } = await supabase.from("transactions").insert({
      business_id: BUSINESS_ID,
      kind: entry.kind,
      name: entry.name,
      detail: entry.detail,
      category: entry.category ?? null,
      amount: entry.amount,
      method: entry.method,
      occurred_at: new Date().toISOString(),
      created_by: email,
    })
    if (insertError) { alert("Could not save: " + insertError.message); return }
    setModal(null)
    await loadData()
    if (entry.kind === "income") setSection("Income")
    else if (entry.kind === "expense") setSection("Expenses")
    else if (entry.kind === "salary") setSection("My salary")
    else setSection("Savings")
  }

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    const { data: { user } } = await supabase.auth.getUser()
    const email = user?.email ?? "unknown"

    const { error } = await supabase
      .from("transactions")
      .update({
        name: updates.name,
        detail: updates.detail,
        category: updates.category ?? null,
        amount: updates.amount,
        method: updates.method,
        kind: updates.kind,
        updated_by: email,
      })
      .eq("id", id)
    if (error) { alert("Update failed: " + error.message); return }
    await loadData()
  }

  const deleteTransaction = async (id: string) => {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
    if (error) { alert("Delete failed: " + error.message); return }
    await loadData()
  }

  const saveAllocationPlan = async (updated: { name: string; percent: number }[]) => {
    for (const item of updated) {
      const { error } = await supabase
        .from("allocations")
        .update({ percent: item.percent })
        .eq("business_id", BUSINESS_ID)
        .eq("name", item.name)
      if (error) { alert("Could not save plan: " + error.message); return }
    }
    setEditPlanOpen(false)
    await loadData()
  }

  const exportTransactions = (kind?: "income" | "expense") => {
    const filtered = transactions.filter(t => !kind || t.kind === kind)
    const rows: (string | number)[][] = [
      ["Date", "Name", "Detail", "Category", "Method", "Kind", "Amount (UGX)", "Entered by"],
      ...filtered.map(t => [
        t.date, t.name, t.detail, t.category ?? "", t.method, t.kind, t.amount, t.created_by ?? "",
      ]),
    ]
    const label = kind ? kind : "all"
    downloadCSV(`moneymate-${label}-${new Date().toISOString().slice(0, 10)}.csv`, rows)
  }

  const exportReport = (period: string) => {
    const salaryBalance = bucketBalance(summary, ["salary"])
    const savingsBalance = bucketBalance(summary, ["savings"])
    const rows: (string | number)[][] = [
      ["MoneyMate Business Report"],
      ["Period", period],
      ["Generated", new Date().toLocaleString()],
      [],
      ["Summary"],
      ["Total income (UGX)", summary.income],
      ["Total expenses (UGX)", summary.expenses],
      ["Owner's salary balance (UGX)", salaryBalance],
      ["Business savings balance (UGX)", savingsBalance],
      ["Net profit (UGX)", summary.income - summary.expenses],
      [],
      ["Money allocation plan"],
      ["Bucket", "Percent", "Balance (UGX)"],
      ...summary.buckets.map(b => [b.name, b.percent + "%", b.balance]),
      [],
      ["Monthly breakdown"],
      ["Month", "Income (UGX)", "Expenses (UGX)", "Savings (UGX)"],
      ...summary.months.map(m => [m.month, m.income, m.expense, m.saving]),
      [],
      ["All transactions"],
      ["Date", "Name", "Detail", "Kind", "Method", "Amount (UGX)", "Entered by"],
      ...transactions.map(t => [t.date, t.name, t.detail, t.kind, t.method, t.amount, t.created_by ?? ""]),
    ]
    downloadCSV(`moneymate-report-${new Date().toISOString().slice(0, 10)}.csv`, rows)
  }

  const choose = (item: Section) => { setSection(item); setMobileOpen(false) }

  const handleLogout = async () => {
    if (!window.confirm("Log out of MoneyMate?")) return
    await supabase.auth.signOut()
    router.replace("/login")
  }

  if (authChecking) {
    return <div className="app-shell"><main className="main-area"><div className="main-content"><p style={{padding: 40}}>Checking your session…</p></div></main></div>
  }
  if (loading) {
    return <div className="app-shell"><main className="main-area"><div className="main-content"><p style={{padding: 40}}>Loading your dashboard…</p></div></main></div>
  }
  if (error) {
    return <div className="app-shell"><main className="main-area"><div className="main-content"><div style={{padding: 40}}>
      <h2>Couldn&apos;t load data</h2>
      <p>{error}</p>
      <p>Check that you ran the SQL to create the tables and seeded the business row.</p>
    </div></div></main></div>
  }

  const userInitials = (userEmail ?? "U").slice(0, 2).toUpperCase()

  const negativeBuckets = summary.buckets.filter(b => b.balance < 0)
  const recentActivity = transactions.slice(0, 5)

  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" })
    return { key, label }
  })

  const currentMonthLabel = monthFilter === "all" ? "All time" : monthOptions.find(m => m.key === monthFilter)?.label ?? monthFilter

  return <div className="app-shell">
    {mobileOpen&&<button aria-label="Close navigation" className="mobile-scrim" onClick={()=>setMobileOpen(false)}/>}
    <aside className={`sidebar ${mobileOpen?"sidebar-open":""}`}>
      <div className="brand">
        <span className="brand-mark"><Wallet size={20}/></span>
        <span>moneymate<small>BUSINESS FINANCE</small></span>
        <button className="close-sidebar icon-button" aria-label="Close menu" onClick={()=>setMobileOpen(false)}><X size={19}/></button>
      </div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="business-switch">
        <span className="business-avatar">BG</span>
        <span><strong>Benda Graphics</strong><small>Small business</small></span>
        <ChevronDown size={15}/>
      </div>
      <div className="nav-label">MENU</div>
      <nav aria-label="Main navigation">
        {navItems.map(item=><button key={item.label} onClick={()=>choose(item.label)} className={`nav-item ${section===item.label?"nav-active":""}`}><item.icon size={18}/><span>{item.label}</span>{item.label==="Income"&&<span className="nav-count">{transactions.filter(t=>t.kind==="income").length}</span>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <button className="profile-button" onClick={handleLogout} style={{ marginBottom: 8 }}>
          <span className="profile-avatar"><LogOut size={16}/></span>
          <span><strong>Log out</strong><small>End your session</small></span>
        </button>
        <button className="profile-button">
          <span className="profile-avatar">{userInitials}</span>
          <span><strong>{userName}</strong><small>{userEmail ?? "Business member"}</small></span>
          <MoreHorizontal size={19}/>
        </button>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-button" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu size={21}/></button>
        <div className="breadcrumb">Workspace <span>/</span> <strong>{section}</strong></div>
        <div className="topbar-right">
          <label className="search-field">
            <Search size={16}/>
            <input
              ref={searchInputRef}
              aria-label="Search transactions"
              placeholder="Search anything..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search ? (
              <button onClick={() => setSearch("")} style={{ border: 0, background: "transparent", color: "#64748b", cursor: "pointer", fontSize: 12 }}>Clear</button>
            ) : (
              <kbd>⌘ K</kbd>
            )}
          </label>

          <div style={{ position: "relative" }}>
            <button className={`icon-button notification-button ${noticeOpen?"notice-active":""}`} aria-label="Notifications" onClick={()=>setNoticeOpen(!noticeOpen)}><Bell size={19}/><i/></button>
            {noticeOpen && (
              <div style={{ position: "absolute", right: 0, top: "110%", width: 320, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, zIndex: 40, boxShadow: "0 12px 40px rgba(15,23,42,0.18)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>Notifications</strong>
                  <button onClick={() => setNoticeOpen(false)} style={{ border: 0, background: "transparent", color: "#64748b", cursor: "pointer", fontSize: 12 }}>Close</button>
                </div>
                {negativeBuckets.length > 0 && (
                  <div style={{ background: "#fff1e6", color: "#c2410c", padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 4 }}><AlertTriangle size={14}/> Negative buckets</div>
                    {negativeBuckets.map(b => <div key={b.name}>{b.name}: {money(b.balance)}</div>)}
                  </div>
                )}
                <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>RECENT ACTIVITY</div>
                {recentActivity.length === 0 && <div style={{ fontSize: 13, color: "#94a3b8" }}>No activity yet.</div>}
                <div style={{ display: "grid", gap: 8, maxHeight: 220, overflowY: "auto" }}>
                  {recentActivity.map(t => (
                    <div key={t.id} style={{ fontSize: 12, borderBottom: "1px solid #f1f5f9", paddingBottom: 6 }}>
                      <strong style={{ color: "#1e293b" }}>{t.name}</strong> — {t.kind} {money(t.amount)}
                      <div style={{ color: "#64748b", fontSize: 11 }}>{t.date} · by {t.created_by ?? "unknown"}</div>
                    </div>
                  ))}
                </div>
                <button onClick={() => setNoticeOpen(false)} style={{ marginTop: 10, width: "100%", height: 34, border: "1px solid #e2e8f0", background: "#fff", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", color: "#334155" }}>Mark all as read</button>
              </div>
            )}
          </div>

          <span className="topbar-divider"/>

          <div style={{ position: "relative" }}>
            <button className="date-button" onClick={() => setMonthPickerOpen(!monthPickerOpen)}>
              <CalendarDays size={16}/> {currentMonthLabel} <ChevronDown size={14}/>
            </button>
            {monthPickerOpen && (
              <div style={{ position: "absolute", right: 0, top: "110%", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 6, zIndex: 40, minWidth: 170, boxShadow: "0 12px 40px rgba(15,23,42,0.18)" }}>
                <button onClick={() => { setMonthFilter("all"); setMonthPickerOpen(false) }} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", border: 0, borderRadius: 6, background: monthFilter === "all" ? "#edf2f7" : "transparent", fontSize: 13, fontWeight: monthFilter === "all" ? 700 : 500, color: "#334155", cursor: "pointer" }}>All time</button>
                {monthOptions.map(m => (
                  <button key={m.key} onClick={() => { setMonthFilter(m.key); setMonthPickerOpen(false) }} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", border: 0, borderRadius: 6, background: monthFilter === m.key ? "#edf2f7" : "transparent", fontSize: 13, fontWeight: monthFilter === m.key ? 700 : 500, color: "#334155", cursor: "pointer" }}>{m.label}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      <div className="main-content">
        {search && (
          <div style={{ background: "#edf2f7", border: "1px solid #cbd5e1", borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              Searching for <strong>"{search}"</strong> —{" "}
              <strong>{transactions.filter(t => matchesSearch(t, search)).length}</strong> matching transaction(s) found.
            </div>
            <button className="button-secondary" onClick={() => setSearch("")}>Clear search</button>
          </div>
        )}
        {section === "Overview" && (
          <div className="page-heading">
            <div>
              <p className="eyebrow">{getTodayLabel()}</p>
              <h1>{title}</h1>
              <p className="page-description">Here’s what’s happening with Benda Graphics today.</p>
            </div>
          </div>
        )}
        {section==="Overview"
          ? <Overview summary={summary} transactions={transactions} openAdd={()=>setModal("income")} setSection={setSection} onExportReport={() => exportReport("All time")} search={search}/>
          : <SectionContent
              section={section}
              summary={summary}
              transactions={transactions}
              onAdd={setModal}
              onExportTransactions={exportTransactions}
              onExportReport={exportReport}
              onUpdateTransaction={updateTransaction}
              onDeleteTransaction={deleteTransaction}
              search={search}
              onEditAllocations={() => setEditPlanOpen(true)}
            />}
        <footer className="page-footer"><span>© 2025 MoneyMate <span className="footer-separator">·</span> Made for your business</span><span>All amounts in <strong>UGX</strong></span></footer>
      </div>
    </main>
    {modal && <Modal type={modal} onClose={()=>setModal(null)} onAdd={addTransaction}/>}
    {editPlanOpen && <AllocationPlanModal allocations={summary.allocations} onClose={()=>setEditPlanOpen(false)} onSave={saveAllocationPlan}/>}
  </div>
}