import { useState, useEffect, useRef } from "react";

// ── helpers ──────────────────────────────────────────────────────────────────
const LS_KEY = "fintrack_data_v2";
const fmt = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (iso) => {
  const [y, m] = iso.split("-");
  return `Th${parseInt(m)}/${y}`;
};

const CATEGORIES = {
  income: [
    { id: "salary", label: "Lương", icon: "💼" },
    { id: "freelance", label: "Freelance", icon: "💻" },
    { id: "invest", label: "Đầu tư", icon: "📈" },
    { id: "gift", label: "Quà / Thưởng", icon: "🎁" },
    { id: "other_in", label: "Khác", icon: "➕" },
  ],
  expense: [
    { id: "food", label: "Ăn uống", icon: "🍜" },
    { id: "transport", label: "Di chuyển", icon: "🛵" },
    { id: "shopping", label: "Mua sắm", icon: "🛍️" },
    { id: "health", label: "Y tế", icon: "🏥" },
    { id: "edu", label: "Học tập", icon: "📚" },
    { id: "entertain", label: "Giải trí", icon: "🎮" },
    { id: "bills", label: "Hoá đơn", icon: "📄" },
    { id: "other_ex", label: "Khác", icon: "➖" },
  ],
};

const ALL_CATS = [...CATEGORIES.income, ...CATEGORIES.expense];
const catById = (id) => ALL_CATS.find((c) => c.id === id) || { label: id, icon: "💰" };

const COLORS = ["#4f86f7","#f97316","#22c55e","#a855f7","#ec4899","#14b8a6","#eab308","#ef4444","#06b6d4","#84cc16","#f43f5e","#8b5cf6"];

// ── seed data ─────────────────────────────────────────────────────────────────
const seed = () => {
  const txs = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0");
    txs.push({ id: `s${i}a`, type: "income", category: "salary", amount: 15000000, date: `${y}-${m}-05`, note: "Lương tháng" });
    txs.push({ id: `s${i}b`, type: "expense", category: "food", amount: 3200000, date: `${y}-${m}-10`, note: "Ăn uống" });
    txs.push({ id: `s${i}c`, type: "expense", category: "transport", amount: 800000, date: `${y}-${m}-12`, note: "Xăng xe" });
    txs.push({ id: `s${i}d`, type: "expense", category: "bills", amount: 1500000, date: `${y}-${m}-15`, note: "Điện nước" });
    txs.push({ id: `s${i}e`, type: "expense", category: "shopping", amount: 2100000, date: `${y}-${m}-20`, note: "Mua sắm" });
  }
  return txs;
};

const defaultBudgets = { food: 4000000, transport: 1000000, shopping: 3000000, bills: 2000000, health: 1000000, edu: 500000, entertain: 1000000 };

// ── load / save ───────────────────────────────────────────────────────────────
const loadData = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { transactions: seed(), budgets: defaultBudgets };
};
const saveData = (d) => localStorage.setItem(LS_KEY, JSON.stringify(d));

// ── tiny chart helpers ────────────────────────────────────────────────────────
function PieChart({ data, size = 120 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <div style={{ width: size, height: size, borderRadius: "50%", background: "#e5e7eb" }} />;
  let cumAngle = -Math.PI / 2;
  const slices = data.map((d, i) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const x1 = size / 2 + (size / 2 - 4) * Math.cos(cumAngle);
    const y1 = size / 2 + (size / 2 - 4) * Math.sin(cumAngle);
    cumAngle += angle;
    const x2 = size / 2 + (size / 2 - 4) * Math.cos(cumAngle);
    const y2 = size / 2 + (size / 2 - 4) * Math.sin(cumAngle);
    const large = angle > Math.PI ? 1 : 0;
    return { path: `M${size/2},${size/2} L${x1},${y1} A${size/2-4},${size/2-4} 0 ${large} 1 ${x2},${y2} Z`, color: COLORS[i % COLORS.length], label: d.label, value: d.value };
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s, i) => <path key={i} d={s.path} fill={s.color} stroke="#fff" strokeWidth={2} />)}
      <circle cx={size/2} cy={size/2} r={size/4} fill="white" />
    </svg>
  );
}

function BarChart({ months, incomes, expenses }) {
  const maxVal = Math.max(...incomes, ...expenses, 1);
  const h = 100, barW = 18, gap = 8, groupW = barW * 2 + gap + 16;
  const svgW = months.length * groupW + 20;
  return (
    <svg width="100%" viewBox={`0 0 ${svgW} ${h + 30}`} style={{ overflow: "visible" }}>
      {months.map((m, i) => {
        const x = 10 + i * groupW;
        const ih = (incomes[i] / maxVal) * h;
        const eh = (expenses[i] / maxVal) * h;
        return (
          <g key={i}>
            <rect x={x} y={h - ih} width={barW} height={ih} fill="#22c55e" rx={3} opacity={0.85} />
            <rect x={x + barW + gap} y={h - eh} width={barW} height={eh} fill="#f97316" rx={3} opacity={0.85} />
            <text x={x + barW} y={h + 18} textAnchor="middle" fontSize={9} fill="#6b7280">{monthLabel(m + "-01").replace("Th","T")}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── main app ──────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState("dashboard");
  const [showAdd, setShowAdd] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [filterMonth, setFilterMonth] = useState(today().slice(0, 7));
  const [form, setForm] = useState({ type: "expense", category: "food", amount: "", date: today(), note: "" });
  const [budgetEdit, setBudgetEdit] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState({});
  const [toast, setToast] = useState(null);

  const { transactions, budgets } = data;

  const showToast = (msg, color = "#22c55e") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2200);
  };

  const persist = (newData) => { setData(newData); saveData(newData); };

  // ── derived ─────────────────────────────────────────────────────────────────
  const txThisMonth = transactions.filter(t => t.date.startsWith(filterMonth));
  const totalIncome = txThisMonth.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = txThisMonth.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  // category breakdown for expenses this month
  const expByCat = {};
  txThisMonth.filter(t => t.type === "expense").forEach(t => { expByCat[t.category] = (expByCat[t.category] || 0) + t.amount; });
  const pieData = Object.entries(expByCat).map(([id, value]) => ({ label: catById(id).label, value }));

  // last 6 months bar
  const months6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - 5 + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const bar = months6.map(mo => ({
    income: transactions.filter(t => t.date.startsWith(mo) && t.type === "income").reduce((s, t) => s + t.amount, 0),
    expense: transactions.filter(t => t.date.startsWith(mo) && t.type === "expense").reduce((s, t) => s + t.amount, 0),
  }));

  // recent
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  // ── form ────────────────────────────────────────────────────────────────────
  const openAdd = () => { setForm({ type: "expense", category: "food", amount: "", date: today(), note: "" }); setEditTx(null); setShowAdd(true); };
  const openEdit = (tx) => { setForm({ ...tx }); setEditTx(tx.id); setShowAdd(true); };

  const submitForm = () => {
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) { showToast("Nhập số tiền hợp lệ!", "#ef4444"); return; }
    const tx = { ...form, amount: Number(form.amount), id: editTx || `tx_${Date.now()}` };
    const newTxs = editTx
      ? transactions.map(t => t.id === editTx ? tx : t)
      : [tx, ...transactions];
    persist({ ...data, transactions: newTxs });
    setShowAdd(false);
    showToast(editTx ? "Đã cập nhật!" : "Đã thêm giao dịch!");
  };

  const deleteTx = (id) => {
    persist({ ...data, transactions: transactions.filter(t => t.id !== id) });
    showToast("Đã xoá!", "#ef4444");
  };

  // ── budget ──────────────────────────────────────────────────────────────────
  const saveBudgets = () => {
    const b = {};
    Object.entries(budgetDraft).forEach(([k, v]) => { if (v) b[k] = Number(v); });
    persist({ ...data, budgets: { ...budgets, ...b } });
    setBudgetEdit(false);
    showToast("Đã lưu ngân sách!");
  };

  // ── export ──────────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [["Ngày","Loại","Danh mục","Số tiền","Ghi chú"]];
    txThisMonth.forEach(t => rows.push([t.date, t.type === "income" ? "Thu" : "Chi", catById(t.category).label, t.amount, t.note]));
    const csv = rows.map(r => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `fintrack_${filterMonth}.csv`;
    a.click();
    showToast("Đã xuất báo cáo CSV!");
  };

  // ── styles ──────────────────────────────────────────────────────────────────
  const S = {
    app: { minHeight: "100vh", background: "#f8fafc", fontFamily: "'DM Sans', sans-serif", paddingBottom: 80 },
    header: { background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "16px 20px", position: "sticky", top: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "space-between" },
    logo: { fontWeight: 800, fontSize: 20, color: "#1e293b", letterSpacing: "-0.5px" },
    logoSpan: { color: "#4f86f7" },
    addBtn: { background: "#4f86f7", color: "#fff", border: "none", borderRadius: 12, padding: "10px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 },
    nav: { position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #e2e8f0", display: "flex", zIndex: 100 },
    navBtn: (active) => ({ flex: 1, padding: "12px 0 10px", border: "none", background: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: active ? "#4f86f7" : "#94a3b8", fontWeight: active ? 700 : 500, fontSize: 11, transition: "color .2s" }),
    card: { background: "#fff", borderRadius: 16, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.06)", marginBottom: 14 },
    statRow: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 },
    stat: (color) => ({ background: color, borderRadius: 14, padding: "14px 12px", textAlign: "center" }),
    statLabel: { fontSize: 11, fontWeight: 600, opacity: 0.8, marginBottom: 4 },
    statVal: { fontSize: 15, fontWeight: 800 },
    sectionTitle: { fontSize: 15, fontWeight: 700, color: "#1e293b", marginBottom: 12 },
    txRow: { display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #f1f5f9", cursor: "pointer" },
    txIcon: { width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 },
    txInfo: { flex: 1, minWidth: 0 },
    txCat: { fontWeight: 600, fontSize: 13, color: "#1e293b" },
    txNote: { fontSize: 12, color: "#94a3b8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
    txAmt: (type) => ({ fontWeight: 800, fontSize: 14, color: type === "income" ? "#22c55e" : "#ef4444", flexShrink: 0 }),
    txDate: { fontSize: 11, color: "#94a3b8" },
    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 200, display: "flex", alignItems: "flex-end" },
    sheet: { background: "#fff", borderRadius: "24px 24px 0 0", width: "100%", padding: "24px 20px 40px", maxHeight: "90vh", overflowY: "auto" },
    label: { fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6, display: "block" },
    input: { width: "100%", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "12px 14px", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 14 },
    typeToggle: { display: "flex", background: "#f1f5f9", borderRadius: 10, padding: 4, marginBottom: 14 },
    typeBtn: (active, color) => ({ flex: 1, padding: "10px", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: "pointer", background: active ? color : "transparent", color: active ? "#fff" : "#64748b", transition: "all .2s" }),
    catGrid: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 14 },
    catBtn: (active) => ({ border: active ? "2px solid #4f86f7" : "1.5px solid #e2e8f0", borderRadius: 10, padding: "8px 4px", background: active ? "#eff6ff" : "#fff", cursor: "pointer", textAlign: "center", fontSize: 11, fontWeight: active ? 700 : 500 }),
    submitBtn: { width: "100%", background: "#4f86f7", color: "#fff", border: "none", borderRadius: 12, padding: "15px", fontWeight: 800, fontSize: 15, cursor: "pointer", marginTop: 6 },
    budgetBar: (pct) => ({ height: 6, borderRadius: 3, background: "#e2e8f0", position: "relative", overflow: "hidden", marginTop: 6 }),
    budgetFill: (pct) => ({ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.min(pct, 100)}%`, background: pct > 90 ? "#ef4444" : pct > 70 ? "#f97316" : "#22c55e", borderRadius: 3, transition: "width .4s" }),
    monthSelect: { border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" },
    toast: (color) => ({ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: color, color: "#fff", padding: "12px 24px", borderRadius: 12, fontWeight: 700, fontSize: 14, zIndex: 999, boxShadow: "0 4px 20px rgba(0,0,0,.2)", whiteSpace: "nowrap" }),
    deleteBtn: { background: "#fee2e2", border: "none", borderRadius: 8, padding: "6px 12px", color: "#ef4444", fontWeight: 700, fontSize: 12, cursor: "pointer" },
    editBtn: { background: "#eff6ff", border: "none", borderRadius: 8, padding: "6px 12px", color: "#4f86f7", fontWeight: 700, fontSize: 12, cursor: "pointer", marginRight: 6 },
  };

  // ── pages ────────────────────────────────────────────────────────────────────
  const Dashboard = (
    <div style={{ padding: "16px 16px 0" }}>
      {/* month picker */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 16 }}>Tháng {filterMonth.split("-")[1]}/{filterMonth.split("-")[0]}</span>
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} style={S.monthSelect} />
      </div>

      {/* stats */}
      <div style={S.statRow}>
        <div style={S.stat("#eff6ff")}>
          <div style={{ ...S.statLabel, color: "#3b82f6" }}>Thu nhập</div>
          <div style={{ ...S.statVal, color: "#2563eb", fontSize: 12 }}>{fmt(totalIncome)}</div>
        </div>
        <div style={S.stat("#fef2f2")}>
          <div style={{ ...S.statLabel, color: "#ef4444" }}>Chi tiêu</div>
          <div style={{ ...S.statVal, color: "#dc2626", fontSize: 12 }}>{fmt(totalExpense)}</div>
        </div>
        <div style={S.stat(balance >= 0 ? "#f0fdf4" : "#fef2f2")}>
          <div style={{ ...S.statLabel, color: balance >= 0 ? "#16a34a" : "#dc2626" }}>Còn lại</div>
          <div style={{ ...S.statVal, color: balance >= 0 ? "#15803d" : "#dc2626", fontSize: 12 }}>{fmt(balance)}</div>
        </div>
      </div>

      {/* pie + legend */}
      {pieData.length > 0 && (
        <div style={S.card}>
          <div style={S.sectionTitle}>🍕 Chi tiêu theo danh mục</div>
          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <PieChart data={pieData} size={120} />
            <div style={{ flex: 1, minWidth: 140 }}>
              {pieData.sort((a,b)=>b.value-a.value).slice(0,5).map((d, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[i], flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: "#374151", flex: 1 }}>{d.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>{fmt(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* bar chart */}
      <div style={S.card}>
        <div style={S.sectionTitle}>📊 6 tháng gần nhất</div>
        <div style={{ display: "flex", gap: 16, marginBottom: 8 }}>
          <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>■ Thu</span>
          <span style={{ fontSize: 11, color: "#f97316", fontWeight: 600 }}>■ Chi</span>
        </div>
        <BarChart months={months6} incomes={bar.map(b => b.income)} expenses={bar.map(b => b.expense)} />
      </div>

      {/* recent */}
      <div style={S.card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={S.sectionTitle}>🕐 Giao dịch gần đây</div>
        </div>
        {txThisMonth.length === 0 && <div style={{ color: "#94a3b8", textAlign: "center", padding: 20, fontSize: 14 }}>Chưa có giao dịch tháng này</div>}
        {[...txThisMonth].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(tx => {
          const cat = catById(tx.category);
          return (
            <div key={tx.id} style={S.txRow} onClick={() => openEdit(tx)}>
              <div style={{ ...S.txIcon, background: tx.type === "income" ? "#f0fdf4" : "#fef2f2" }}>{cat.icon}</div>
              <div style={S.txInfo}>
                <div style={S.txCat}>{cat.label}</div>
                <div style={S.txNote}>{tx.note || tx.date}</div>
              </div>
              <div>
                <div style={S.txAmt(tx.type)}>{tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}</div>
                <div style={S.txDate}>{tx.date}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const Transactions = (
    <div style={{ padding: "16px 16px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 16 }}>Giao dịch</span>
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} style={S.monthSelect} />
      </div>
      <div style={S.card}>
        {recent.filter(t => t.date.startsWith(filterMonth)).length === 0 && <div style={{ color: "#94a3b8", textAlign: "center", padding: 20 }}>Chưa có giao dịch</div>}
        {[...transactions].filter(t=>t.date.startsWith(filterMonth)).sort((a,b)=>b.date.localeCompare(a.date)).map(tx => {
          const cat = catById(tx.category);
          return (
            <div key={tx.id} style={{ ...S.txRow, flexWrap: "wrap" }}>
              <div style={{ ...S.txIcon, background: tx.type === "income" ? "#f0fdf4" : "#fef2f2" }}>{cat.icon}</div>
              <div style={S.txInfo}>
                <div style={S.txCat}>{cat.label}</div>
                <div style={S.txNote}>{tx.note || "—"} · {tx.date}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={S.txAmt(tx.type)}>{tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}</div>
                <div style={{ display: "flex", gap: 4, marginTop: 4, justifyContent: "flex-end" }}>
                  <button style={S.editBtn} onClick={() => openEdit(tx)}>Sửa</button>
                  <button style={S.deleteBtn} onClick={(e) => { e.stopPropagation(); deleteTx(tx.id); }}>Xoá</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const Budget = (
    <div style={{ padding: "16px 16px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 16 }}>🎯 Ngân sách</span>
        <button style={{ ...S.addBtn, padding: "8px 14px", fontSize: 13 }} onClick={() => { setBudgetDraft({}); setBudgetEdit(!budgetEdit); }}>
          {budgetEdit ? "Huỷ" : "✏️ Chỉnh"}
        </button>
      </div>

      {CATEGORIES.expense.map(cat => {
        const spent = txThisMonth.filter(t => t.type === "expense" && t.category === cat.id).reduce((s,t)=>s+t.amount,0);
        const limit = budgets[cat.id] || 0;
        const pct = limit ? (spent / limit) * 100 : 0;
        return (
          <div key={cat.id} style={S.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>{cat.icon} {cat.label}</span>
              <span style={{ fontSize: 13, color: pct > 90 ? "#ef4444" : "#64748b" }}>{fmt(spent)} / {limit ? fmt(limit) : "Chưa đặt"}</span>
            </div>
            {limit > 0 && (
              <div style={S.budgetBar(pct)}>
                <div style={S.budgetFill(pct)} />
              </div>
            )}
            {pct > 100 && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 4, fontWeight: 600 }}>⚠️ Vượt ngân sách {fmt(spent - limit)}</div>}
            {budgetEdit && (
              <input
                type="number"
                placeholder="Nhập giới hạn (VND)"
                defaultValue={budgets[cat.id] || ""}
                onChange={e => setBudgetDraft(d => ({ ...d, [cat.id]: e.target.value }))}
                style={{ ...S.input, marginTop: 10, marginBottom: 0 }}
              />
            )}
          </div>
        );
      })}

      {budgetEdit && (
        <button style={S.submitBtn} onClick={saveBudgets}>💾 Lưu ngân sách</button>
      )}
    </div>
  );

  const Report = (
    <div style={{ padding: "16px 16px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 16 }}>📋 Báo cáo</span>
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} style={S.monthSelect} />
      </div>

      <div style={S.card}>
        <div style={S.sectionTitle}>Tổng quan tháng {filterMonth.split("-")[1]}/{filterMonth.split("-")[0]}</div>
        {[
          { label: "Tổng thu", value: totalIncome, color: "#22c55e" },
          { label: "Tổng chi", value: totalExpense, color: "#ef4444" },
          { label: "Tiết kiệm", value: balance, color: balance >= 0 ? "#4f86f7" : "#f97316" },
          { label: "Tỷ lệ tiết kiệm", value: totalIncome ? `${Math.round((balance/totalIncome)*100)}%` : "—", color: "#8b5cf6", isText: true },
        ].map(item => (
          <div key={item.label} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
            <span style={{ fontSize: 14, color: "#374151" }}>{item.label}</span>
            <span style={{ fontSize: 14, fontWeight: 800, color: item.color }}>{item.isText ? item.value : fmt(item.value)}</span>
          </div>
        ))}
      </div>

      <div style={S.card}>
        <div style={S.sectionTitle}>Chi tiết theo danh mục</div>
        {CATEGORIES.expense.map(cat => {
          const amt = expByCat[cat.id] || 0;
          if (!amt) return null;
          return (
            <div key={cat.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
              <span style={{ fontSize: 13 }}>{cat.icon} {cat.label}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#ef4444" }}>{fmt(amt)}</span>
            </div>
          );
        })}
      </div>

      <button style={{ ...S.submitBtn, background: "#10b981" }} onClick={exportCSV}>
        📥 Xuất CSV tháng này
      </button>
    </div>
  );

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <div style={S.app}>
        {/* toast */}
        {toast && <div style={S.toast(toast.color)}>{toast.msg}</div>}

        {/* header */}
        <div style={S.header}>
          <div style={S.logo}>Fin<span style={S.logoSpan}>Track</span> Pro</div>
          <button style={S.addBtn} onClick={openAdd}>＋ Thêm</button>
        </div>

        {/* pages */}
        {tab === "dashboard" && Dashboard}
        {tab === "transactions" && Transactions}
        {tab === "budget" && Budget}
        {tab === "report" && Report}

        {/* bottom nav */}
        <nav style={S.nav}>
          {[
            { id: "dashboard", icon: "🏠", label: "Tổng quan" },
            { id: "transactions", icon: "💳", label: "Giao dịch" },
            { id: "budget", icon: "🎯", label: "Ngân sách" },
            { id: "report", icon: "📊", label: "Báo cáo" },
          ].map(n => (
            <button key={n.id} style={S.navBtn(tab === n.id)} onClick={() => setTab(n.id)}>
              <span style={{ fontSize: 20 }}>{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>

        {/* add / edit sheet */}
        {showAdd && (
          <div style={S.overlay} onClick={() => setShowAdd(false)}>
            <div style={S.sheet} onClick={e => e.stopPropagation()}>
              <div style={{ fontWeight: 800, fontSize: 18, color: "#1e293b", marginBottom: 20 }}>
                {editTx ? "✏️ Sửa giao dịch" : "➕ Thêm giao dịch"}
              </div>

              {/* type toggle */}
              <div style={S.typeToggle}>
                <button style={S.typeBtn(form.type === "expense", "#ef4444")} onClick={() => setForm(f => ({ ...f, type: "expense", category: "food" }))}>💸 Chi tiêu</button>
                <button style={S.typeBtn(form.type === "income", "#22c55e")} onClick={() => setForm(f => ({ ...f, type: "income", category: "salary" }))}>💰 Thu nhập</button>
              </div>

              {/* category */}
              <label style={S.label}>Danh mục</label>
              <div style={S.catGrid}>
                {CATEGORIES[form.type].map(cat => (
                  <button key={cat.id} style={S.catBtn(form.category === cat.id)} onClick={() => setForm(f => ({ ...f, category: cat.id }))}>
                    <div style={{ fontSize: 20, marginBottom: 2 }}>{cat.icon}</div>
                    <div>{cat.label}</div>
                  </button>
                ))}
              </div>

              {/* amount */}
              <label style={S.label}>Số tiền (VND)</label>
              <input type="number" inputMode="numeric" placeholder="VD: 150000" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} style={S.input} />

              {/* date */}
              <label style={S.label}>Ngày</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={S.input} />

              {/* note */}
              <label style={S.label}>Ghi chú (tuỳ chọn)</label>
              <input type="text" placeholder="VD: Ăn trưa với bạn bè" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} style={S.input} />

              <button style={S.submitBtn} onClick={submitForm}>
                {editTx ? "💾 Lưu thay đổi" : "✅ Thêm giao dịch"}
              </button>

              {editTx && (
                <button style={{ ...S.submitBtn, background: "#ef4444", marginTop: 10 }} onClick={() => { deleteTx(editTx); setShowAdd(false); }}>
                  🗑️ Xoá giao dịch
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
