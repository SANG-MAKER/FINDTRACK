import { useState, useMemo, useEffect } from "react";

const CATEGORIES = ["Vận hành", "Marketing", "Nhân sự", "Công nghệ", "Khác"];
const STATUS_CONTRACT = ["Đang hiệu lực", "Hết hạn", "Chờ ký"];
const STATUS_EXPENSE = ["Đã thanh toán", "Chờ duyệt", "Bị từ chối"];
const TABS = ["Tổng quan", "Chi phí", "Hợp đồng", "Ngân sách", "Báo cáo"];
const COLORS = ["#6366f1","#f43f5e","#f59e0b","#10b981","#8b5cf6"];

const formatVND = (n) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n || 0);
const todayStr = () => new Date().toISOString().split("T")[0];
const STORAGE_KEY = "fintrack_v2";

const DEFAULT_DATA = {
  expenses: [
    { id:1, name:"Thuê văn phòng T1", category:"Vận hành", amount:15000000, date:"2024-01-05", status:"Đã thanh toán", note:"" },
    { id:2, name:"Chạy quảng cáo FB", category:"Marketing", amount:8000000, date:"2024-01-10", status:"Đã thanh toán", note:"" },
    { id:3, name:"Lương nhân viên T1", category:"Nhân sự", amount:40000000, date:"2024-01-15", status:"Đã thanh toán", note:"" },
    { id:4, name:"Mua phần mềm Figma", category:"Công nghệ", amount:3500000, date:"2024-01-20", status:"Chờ duyệt", note:"" },
    { id:5, name:"In ấn tài liệu", category:"Vận hành", amount:2000000, date:"2024-02-01", status:"Đã thanh toán", note:"" },
    { id:6, name:"Google Ads Q1", category:"Marketing", amount:12000000, date:"2024-02-10", status:"Đã thanh toán", note:"" },
  ],
  contracts: [
    { id:1, name:"HĐ thuê văn phòng", partner:"Công ty A", value:180000000, startDate:"2024-01-01", endDate:"2024-03-15", status:"Đang hiệu lực", category:"Vận hành" },
    { id:2, name:"HĐ dịch vụ Marketing", partner:"Agency B", value:60000000, startDate:"2024-01-01", endDate:"2024-06-30", status:"Đang hiệu lực", category:"Marketing" },
    { id:3, name:"HĐ phần mềm HR", partner:"Tech C", value:12000000, startDate:"2023-07-01", endDate:"2024-01-01", status:"Hết hạn", category:"Công nghệ" },
    { id:4, name:"HĐ bảo trì thiết bị", partner:"Service D", value:24000000, startDate:"2024-01-15", endDate:"2024-03-20", status:"Đang hiệu lực", category:"Vận hành" },
  ],
  budgets: [
    { id:1, category:"Vận hành", amount:50000000, period:"2024-Q1" },
    { id:2, category:"Marketing", amount:30000000, period:"2024-Q1" },
    { id:3, category:"Nhân sự", amount:80000000, period:"2024-Q1" },
    { id:4, category:"Công nghệ", amount:20000000, period:"2024-Q1" },
  ],
};

function loadData() {
  try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : DEFAULT_DATA; }
  catch { return DEFAULT_DATA; }
}
function saveData(d) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch {} }
function getDaysUntil(ds) {
  const d = new Date(ds), n = new Date(); n.setHours(0,0,0,0);
  return Math.ceil((d - n) / 86400000);
}

const inp = "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-slate-50";

function Field({ label, children }) {
  return <div className="mb-4"><label className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>{children}</div>;
}

function Modal({ title, onClose, onSave, children }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="px-6 py-5">{children}</div>
        <div className="px-6 pb-5 flex gap-3 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">Huỷ</button>
          <button onClick={onSave} className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium">Lưu</button>
        </div>
      </div>
    </div>
  );
}

function DonutChart({ segments }) {
  const total = segments.reduce((s,g) => s+g.value, 0);
  if (!total) return <div className="text-center text-slate-400 text-sm py-8">Không có dữ liệu</div>;
  let cum = 0;
  const cx=60, cy=60, r=50, inner=28;
  const paths = segments.map((seg, i) => {
    const pct = seg.value / total;
    const sa = cum * 2 * Math.PI - Math.PI/2, ea = (cum+pct)*2*Math.PI - Math.PI/2;
    cum += pct;
    const x1=cx+r*Math.cos(sa), y1=cy+r*Math.sin(sa), x2=cx+r*Math.cos(ea), y2=cy+r*Math.sin(ea);
    const ix1=cx+inner*Math.cos(sa), iy1=cy+inner*Math.sin(sa), ix2=cx+inner*Math.cos(ea), iy2=cy+inner*Math.sin(ea);
    return <path key={i} d={`M${x1},${y1} A${r},${r} 0 ${pct>0.5?1:0},1 ${x2},${y2} L${ix2},${iy2} A${inner},${inner} 0 ${pct>0.5?1:0},0 ${ix1},${iy1} Z`} fill={COLORS[i%COLORS.length]} />;
  });
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 120 120" width={120} height={120}>{paths}</svg>
      <div className="text-xs space-y-2">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{background: COLORS[i%COLORS.length]}} />
            <span className="text-slate-600">{seg.label}</span>
            <span className="font-semibold text-slate-800">{Math.round((seg.value/total)*100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarChart({ data, valueKey, labelKey }) {
  const max = Math.max(...data.map(d=>d[valueKey]), 1);
  const h = 100, w = Math.max(data.length * 55, 200);
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h+28}`} preserveAspectRatio="xMidYMid meet">
      {data.map((d,i) => {
        const bh = Math.max(4, (d[valueKey]/max)*h);
        return (
          <g key={i}>
            <rect x={i*55+6} y={h-bh} width={43} height={bh} fill="#6366f1" rx={4} opacity={0.85}/>
            <text x={i*55+27} y={h+14} textAnchor="middle" fontSize={9} fill="#64748b">{d[labelKey]}</text>
            <text x={i*55+27} y={h-bh-4} textAnchor="middle" fontSize={8} fill="#475569">{(d[valueKey]/1e6).toFixed(1)}M</text>
          </g>
        );
      })}
    </svg>
  );
}

function statusColor(s) {
  if (s==="Đã thanh toán"||s==="Đang hiệu lực") return "bg-emerald-100 text-emerald-700";
  if (s==="Chờ duyệt"||s==="Chờ ký") return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export default function App() {
  const [tab, setTab] = useState("Tổng quan");
  const sd = loadData();
  const [expenses, setExpenses] = useState(sd.expenses);
  const [contracts, setContracts] = useState(sd.contracts);
  const [budgets, setBudgets] = useState(sd.budgets);
  const [showEM, setShowEM] = useState(false), [showCM, setShowCM] = useState(false), [showBM, setShowBM] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [msg, setMsg] = useState("");
  const [dismissed, setDismissed] = useState([]);

  const [ef, setEf] = useState({name:"",category:CATEGORIES[0],amount:"",date:todayStr(),status:STATUS_EXPENSE[0],note:""});
  const [cf, setCf] = useState({name:"",partner:"",value:"",startDate:todayStr(),endDate:"",status:STATUS_CONTRACT[0],category:CATEGORIES[0]});
  const [bf, setBf] = useState({category:CATEGORIES[0],amount:"",period:"2024-Q1"});

  useEffect(() => { saveData({expenses,contracts,budgets}); }, [expenses,contracts,budgets]);

  const totalBudget = useMemo(()=>budgets.reduce((s,b)=>s+b.amount,0),[budgets]);
  const totalExpense = useMemo(()=>expenses.filter(e=>e.status==="Đã thanh toán").reduce((s,e)=>s+e.amount,0),[expenses]);
  const totalPending = useMemo(()=>expenses.filter(e=>e.status==="Chờ duyệt").reduce((s,e)=>s+e.amount,0),[expenses]);
  const totalContracts = useMemo(()=>contracts.reduce((s,c)=>s+c.value,0),[contracts]);

  const budgetUsage = useMemo(()=>budgets.map(b=>{
    const spent=expenses.filter(e=>e.category===b.category&&e.status==="Đã thanh toán").reduce((s,e)=>s+e.amount,0);
    return {...b,spent,pct:Math.min(100,Math.round((spent/b.amount)*100))};
  }),[budgets,expenses]);

  const expiring = useMemo(()=>contracts.filter(c=>{
    if(c.status==="Hết hạn") return false;
    const d=getDaysUntil(c.endDate); return d>=0&&d<=30;
  }),[contracts]);

  const catSpend = useMemo(()=>CATEGORIES.map(cat=>({label:cat,value:expenses.filter(e=>e.category===cat&&e.status==="Đã thanh toán").reduce((s,e)=>s+e.amount,0)})).filter(d=>d.value>0),[expenses]);
  const monthSpend = useMemo(()=>{
    const map={};
    expenses.filter(e=>e.status==="Đã thanh toán").forEach(e=>{const m=e.date.slice(0,7);map[m]=(map[m]||0)+e.amount;});
    return Object.entries(map).sort().slice(-6).map(([k,v])=>({label:k.slice(5),value:v}));
  },[expenses]);

  function showMsg(m){setMsg(m);setTimeout(()=>setMsg(""),3000);}
  function exportCSV(type){
    let rows=[], fn="";
    if(type==="expenses"){rows=[["Tên","Danh mục","Số tiền","Ngày","Trạng thái","Ghi chú"],...expenses.map(e=>[e.name,e.category,e.amount,e.date,e.status,e.note])];fn="chi-phi.csv";}
    else if(type==="contracts"){rows=[["Tên HĐ","Đối tác","Giá trị","Bắt đầu","Kết thúc","Trạng thái"],...contracts.map(c=>[c.name,c.partner,c.value,c.startDate,c.endDate,c.status])];fn="hop-dong.csv";}
    else{rows=[["Danh mục","Ngân sách","Đã chi","Còn lại","Kỳ"],...budgetUsage.map(b=>[b.category,b.amount,b.spent,b.amount-b.spent,b.period])];fn="ngan-sach.csv";}
    const csv=rows.map(r=>r.map(v=>`"${v}"`).join(",")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}));a.download=fn;a.click();
    showMsg("✅ Đã xuất "+fn);
  }

  // expense CRUD
  const openEA=()=>{setEditItem(null);setEf({name:"",category:CATEGORIES[0],amount:"",date:todayStr(),status:STATUS_EXPENSE[0],note:""});setShowEM(true);};
  const openEE=(e)=>{setEditItem(e);setEf({...e,amount:String(e.amount)});setShowEM(true);};
  const saveE=()=>{if(!ef.name||!ef.amount)return;const it={...ef,amount:Number(ef.amount)};if(editItem)setExpenses(p=>p.map(e=>e.id===editItem.id?{...it,id:editItem.id}:e));else setExpenses(p=>[...p,{...it,id:Date.now()}]);setShowEM(false);};

  // contract CRUD
  const openCA=()=>{setEditItem(null);setCf({name:"",partner:"",value:"",startDate:todayStr(),endDate:"",status:STATUS_CONTRACT[0],category:CATEGORIES[0]});setShowCM(true);};
  const openCE=(c)=>{setEditItem(c);setCf({...c,value:String(c.value)});setShowCM(true);};
  const saveC=()=>{if(!cf.name||!cf.value)return;const it={...cf,value:Number(cf.value)};if(editItem)setContracts(p=>p.map(c=>c.id===editItem.id?{...it,id:editItem.id}:c));else setContracts(p=>[...p,{...it,id:Date.now()}]);setShowCM(false);};

  // budget CRUD
  const openBA=()=>{setEditItem(null);setBf({category:CATEGORIES[0],amount:"",period:"2024-Q1"});setShowBM(true);};
  const openBE=(b)=>{setEditItem(b);setBf({...b,amount:String(b.amount)});setShowBM(true);};
  const saveB=()=>{if(!bf.amount)return;const it={...bf,amount:Number(bf.amount)};if(editItem)setBudgets(p=>p.map(b=>b.id===editItem.id?{...it,id:editItem.id}:b));else setBudgets(p=>[...p,{...it,id:Date.now()}]);setShowBM(false);};

  const visAlerts = expiring.filter(c=>!dismissed.includes(c.id));
  const usedPct = totalBudget ? Math.round((totalExpense/totalBudget)*100) : 0;

  return (
    <div className="min-h-screen bg-slate-50" style={{fontFamily:"system-ui,sans-serif"}}>
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-700 to-indigo-500 px-6 py-5 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-bold">💼 FinTrack Pro</h1>
            <p className="text-indigo-200 text-sm mt-0.5">Quản lý chi phí · Hợp đồng · Ngân sách</p>
          </div>
          <div className="text-right">
            <div className="text-indigo-200 text-xs">Ngân sách còn lại</div>
            <div className="text-white text-xl font-bold">{formatVND(totalBudget-totalExpense)}</div>
            <div className="text-indigo-300 text-xs mt-0.5">{usedPct}% đã sử dụng</div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {visAlerts.length>0&&(
        <div className="max-w-6xl mx-auto px-6 pt-4 space-y-2">
          {visAlerts.map(c=>{
            const days=getDaysUntil(c.endDate);
            return (
              <div key={c.id} className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 text-sm text-amber-800">
                  <span>⚠️</span>
                  <span><strong>{c.name}</strong> ({c.partner}) hết hạn sau <strong>{days} ngày</strong> — {c.endDate}</span>
                </div>
                <button onClick={()=>setDismissed(p=>[...p,c.id])} className="text-amber-400 hover:text-amber-600 text-xl ml-4">&times;</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Nav */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex gap-1 px-6 overflow-x-auto">
          {TABS.map(t=>(
            <button key={t} onClick={()=>setTab(t)}
              className={`px-5 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab===t?"border-indigo-600 text-indigo-600":"border-transparent text-slate-500 hover:text-slate-800"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">

        {/* TỔNG QUAN */}
        {tab==="Tổng quan"&&(
          <div>
            <div className="grid grid-cols-2 gap-4 mb-5 md:grid-cols-4">
              {[
                {label:"Tổng ngân sách",value:formatVND(totalBudget),icon:"📊",c:"from-indigo-500 to-indigo-600"},
                {label:"Đã chi tiêu",value:formatVND(totalExpense),icon:"💸",c:"from-rose-500 to-rose-600"},
                {label:"Chờ thanh toán",value:formatVND(totalPending),icon:"⏳",c:"from-amber-500 to-amber-600"},
                {label:"Tổng hợp đồng",value:formatVND(totalContracts),icon:"📄",c:"from-emerald-500 to-emerald-600"},
              ].map(c=>(
                <div key={c.label} className={`bg-gradient-to-br ${c.c} rounded-2xl p-5 text-white shadow-md`}>
                  <div className="text-2xl mb-2">{c.icon}</div>
                  <div className="text-xs opacity-80 mb-1">{c.label}</div>
                  <div className="text-lg font-bold leading-tight">{c.value}</div>
                </div>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <h2 className="font-semibold text-slate-700 mb-4">📈 Ngân sách theo danh mục</h2>
                <div className="space-y-3">
                  {budgetUsage.map(b=>(
                    <div key={b.id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-slate-700">{b.category}</span>
                        <span className="text-slate-500 text-xs">{formatVND(b.spent)} / {formatVND(b.amount)}</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${b.pct>=90?"bg-red-500":b.pct>=70?"bg-amber-400":"bg-emerald-500"}`} style={{width:`${b.pct}%`}}/>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 text-right">{b.pct}%</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <h2 className="font-semibold text-slate-700 mb-3">🍩 Tỷ trọng chi phí</h2>
                <DonutChart segments={catSpend}/>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <h2 className="font-semibold text-slate-700 mb-4">🕒 Chi phí gần đây</h2>
              <div className="space-y-2">
                {expenses.slice(-5).reverse().map(e=>(
                  <div key={e.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <div><div className="text-sm font-medium text-slate-700">{e.name}</div><div className="text-xs text-slate-400">{e.category} · {e.date}</div></div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(e.status)}`}>{e.status}</span>
                      <span className="font-semibold text-slate-800 text-sm">{formatVND(e.amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CHI PHÍ */}
        {tab==="Chi phí"&&(
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-700">Danh sách chi phí</h2>
              <div className="flex gap-2">
                <button onClick={()=>exportCSV("expenses")} className="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ CSV</button>
                <button onClick={openEA} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-xl font-medium shadow">+ Thêm</button>
              </div>
            </div>
            {msg&&<div className="mb-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">{msg}</div>}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>{["Tên","Danh mục","Số tiền","Ngày","Trạng thái",""].map(h=><th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {expenses.map(e=>(
                    <tr key={e.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{e.name}</td>
                      <td className="px-4 py-3 text-slate-500">{e.category}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{formatVND(e.amount)}</td>
                      <td className="px-4 py-3 text-slate-500">{e.date}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(e.status)}`}>{e.status}</span></td>
                      <td className="px-4 py-3"><div className="flex gap-2">
                        <button onClick={()=>openEE(e)} className="text-indigo-500 hover:text-indigo-700 text-xs font-medium">Sửa</button>
                        <button onClick={()=>setExpenses(p=>p.filter(x=>x.id!==e.id))} className="text-red-400 hover:text-red-600 text-xs font-medium">Xoá</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HỢP ĐỒNG */}
        {tab==="Hợp đồng"&&(
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-700">Quản lý hợp đồng</h2>
              <div className="flex gap-2">
                <button onClick={()=>exportCSV("contracts")} className="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ CSV</button>
                <button onClick={openCA} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-xl font-medium shadow">+ Thêm</button>
              </div>
            </div>
            {msg&&<div className="mb-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">{msg}</div>}
            <div className="grid gap-4">
              {contracts.map(c=>{
                const days=getDaysUntil(c.endDate);
                const warn=days>=0&&days<=30&&c.status!=="Hết hạn";
                return (
                  <div key={c.id} className={`bg-white rounded-2xl shadow-sm border p-5 ${warn?"border-amber-300":"border-slate-100"}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                          {c.name}
                          {warn&&<span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⚠️ {days} ngày nữa</span>}
                        </div>
                        <div className="text-sm text-slate-500 mt-0.5">🤝 {c.partner} · {c.category}</div>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(c.status)}`}>{c.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-3">
                      <div>💰 <span className="font-semibold text-slate-800">{formatVND(c.value)}</span></div>
                      <div>📅 {c.startDate} → {c.endDate}</div>
                    </div>
                    <div className="flex gap-3 border-t border-slate-50 pt-3">
                      <button onClick={()=>openCE(c)} className="text-indigo-500 hover:text-indigo-700 text-xs font-medium">✏️ Sửa</button>
                      <button onClick={()=>setContracts(p=>p.filter(x=>x.id!==c.id))} className="text-red-400 hover:text-red-600 text-xs font-medium">🗑️ Xoá</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* NGÂN SÁCH */}
        {tab==="Ngân sách"&&(
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-700">Phân bổ ngân sách</h2>
              <div className="flex gap-2">
                <button onClick={()=>exportCSV("budgets")} className="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ CSV</button>
                <button onClick={openBA} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-xl font-medium shadow">+ Thêm</button>
              </div>
            </div>
            {msg&&<div className="mb-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">{msg}</div>}
            <div className="grid gap-4 md:grid-cols-2">
              {budgetUsage.map(b=>(
                <div key={b.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div><div className="font-semibold text-slate-800">{b.category}</div><div className="text-xs text-slate-400 mt-0.5">Kỳ: {b.period}</div></div>
                    <div className="flex gap-2">
                      <button onClick={()=>openBE(b)} className="text-indigo-500 text-xs font-medium">Sửa</button>
                      <button onClick={()=>setBudgets(p=>p.filter(x=>x.id!==b.id))} className="text-red-400 text-xs font-medium">Xoá</button>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Đã chi: <span className="font-semibold text-slate-800">{formatVND(b.spent)}</span></span>
                    <span className="text-slate-500">Tổng: <span className="font-semibold text-slate-800">{formatVND(b.amount)}</span></span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${b.pct>=90?"bg-red-500":b.pct>=70?"bg-amber-400":"bg-emerald-500"}`} style={{width:`${b.pct}%`}}/>
                  </div>
                  <div className="flex justify-between text-xs mt-1.5">
                    <span className={`font-semibold ${b.pct>=90?"text-red-500":b.pct>=70?"text-amber-500":"text-emerald-600"}`}>{b.pct}% đã dùng</span>
                    <span className="text-slate-400">Còn lại: {formatVND(b.amount-b.spent)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BÁO CÁO */}
        {tab==="Báo cáo"&&(
          <div>
            <div className="flex flex-wrap justify-between items-center mb-4 gap-2">
              <h2 className="text-lg font-semibold text-slate-700">Báo cáo & Thống kê</h2>
              <div className="flex gap-2 flex-wrap">
                <button onClick={()=>exportCSV("expenses")} className="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ Chi phí</button>
                <button onClick={()=>exportCSV("contracts")} className="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ Hợp đồng</button>
                <button onClick={()=>exportCSV("budgets")} className="border border-emerald-300 text-emerald-600 hover:bg-emerald-50 text-sm px-3 py-2 rounded-xl font-medium">⬇ Ngân sách</button>
              </div>
            </div>
            {msg&&<div className="mb-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">{msg}</div>}
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <h3 className="font-semibold text-slate-700 mb-3">📅 Chi phí theo tháng</h3>
                {monthSpend.length>0?<BarChart data={monthSpend} valueKey="value" labelKey="label"/>:<div className="text-slate-400 text-sm text-center py-8">Không có dữ liệu</div>}
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <h3 className="font-semibold text-slate-700 mb-3">🍩 Tỷ trọng chi phí</h3>
                <DonutChart segments={catSpend}/>
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                <h3 className="font-semibold text-slate-700 mb-4">📊 Tóm tắt</h3>
                <div className="space-y-3 text-sm">
                  {[
                    {l:"Tổng chi phí",v:expenses.length+" mục"},
                    {l:"Đã thanh toán",v:expenses.filter(e=>e.status==="Đã thanh toán").length+" mục"},
                    {l:"Chờ duyệt",v:expenses.filter(e=>e.status==="Chờ duyệt").length+" mục"},
                    {l:"Tổng hợp đồng",v:contracts.length+" HĐ"},
                    {l:"HĐ sắp hết hạn",v:expiring.length+" HĐ"},
                    {l:"Ngân sách sử dụng",v:usedPct+"%"},
                  ].map(it=>(
                    <div key={it.l} className="flex justify-between">
                      <span className="text-slate-500">{it.l}</span>
                      <span className="font-semibold text-slate-800">{it.v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 md:col-span-2">
                <h3 className="font-semibold text-slate-700 mb-3">📉 Ngân sách vs Thực chi</h3>
                <div className="space-y-3">
                  {budgetUsage.map(b=>(
                    <div key={b.id} className="flex items-center gap-3">
                      <span className="text-xs text-slate-500 w-20 shrink-0">{b.category}</span>
                      <div className="flex-1 space-y-1">
                        <div className="flex gap-1 items-center">
                          <div className="h-2 rounded bg-indigo-100 flex-1"><div className="h-full rounded bg-indigo-400" style={{width:"100%"}}/></div>
                          <span className="text-xs text-slate-400 w-20 text-right">{formatVND(b.amount)}</span>
                        </div>
                        <div className="flex gap-1 items-center">
                          <div className="h-2 rounded bg-rose-100 flex-1"><div className={`h-full rounded ${b.pct>=90?"bg-red-500":"bg-rose-400"}`} style={{width:`${b.pct}%`}}/></div>
                          <span className="text-xs text-slate-400 w-20 text-right">{formatVND(b.spent)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-4 text-xs text-slate-500 mt-2">
                    <span className="flex items-center gap-1"><span className="w-3 h-2 rounded bg-indigo-400 inline-block"/>Ngân sách</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-2 rounded bg-rose-400 inline-block"/>Thực chi</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showEM&&(
        <Modal title={editItem?"Sửa chi phí":"Thêm chi phí"} onClose={()=>setShowEM(false)} onSave={saveE}>
          <Field label="Tên chi phí"><input className={inp} value={ef.name} onChange={e=>setEf(p=>({...p,name:e.target.value}))} placeholder="VD: Thuê văn phòng"/></Field>
          <Field label="Danh mục"><select className={inp} value={ef.category} onChange={e=>setEf(p=>({...p,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Số tiền (VNĐ)"><input className={inp} type="number" value={ef.amount} onChange={e=>setEf(p=>({...p,amount:e.target.value}))} placeholder="0"/></Field>
          <Field label="Ngày"><input className={inp} type="date" value={ef.date} onChange={e=>setEf(p=>({...p,date:e.target.value}))}/></Field>
          <Field label="Trạng thái"><select className={inp} value={ef.status} onChange={e=>setEf(p=>({...p,status:e.target.value}))}>{STATUS_EXPENSE.map(s=><option key={s}>{s}</option>)}</select></Field>
          <Field label="Ghi chú"><input className={inp} value={ef.note} onChange={e=>setEf(p=>({...p,note:e.target.value}))} placeholder="Tuỳ chọn"/></Field>
        </Modal>
      )}
      {showCM&&(
        <Modal title={editItem?"Sửa hợp đồng":"Thêm hợp đồng"} onClose={()=>setShowCM(false)} onSave={saveC}>
          <Field label="Tên hợp đồng"><input className={inp} value={cf.name} onChange={e=>setCf(p=>({...p,name:e.target.value}))} placeholder="VD: HĐ thuê mặt bằng"/></Field>
          <Field label="Đối tác"><input className={inp} value={cf.partner} onChange={e=>setCf(p=>({...p,partner:e.target.value}))}/></Field>
          <Field label="Giá trị (VNĐ)"><input className={inp} type="number" value={cf.value} onChange={e=>setCf(p=>({...p,value:e.target.value}))}/></Field>
          <Field label="Danh mục"><select className={inp} value={cf.category} onChange={e=>setCf(p=>({...p,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Ngày bắt đầu"><input className={inp} type="date" value={cf.startDate} onChange={e=>setCf(p=>({...p,startDate:e.target.value}))}/></Field>
          <Field label="Ngày kết thúc"><input className={inp} type="date" value={cf.endDate} onChange={e=>setCf(p=>({...p,endDate:e.target.value}))}/></Field>
          <Field label="Trạng thái"><select className={inp} value={cf.status} onChange={e=>setCf(p=>({...p,status:e.target.value}))}>{STATUS_CONTRACT.map(s=><option key={s}>{s}</option>)}</select></Field>
        </Modal>
      )}
      {showBM&&(
        <Modal title={editItem?"Sửa ngân sách":"Thêm ngân sách"} onClose={()=>setShowBM(false)} onSave={saveB}>
          <Field label="Danh mục"><select className={inp} value={bf.category} onChange={e=>setBf(p=>({...p,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Ngân sách (VNĐ)"><input className={inp} type="number" value={bf.amount} onChange={e=>setBf(p=>({...p,amount:e.target.value}))}/></Field>
          <Field label="Kỳ ngân sách"><input className={inp} value={bf.period} onChange={e=>setBf(p=>({...p,period:e.target.value}))} placeholder="VD: 2024-Q1"/></Field>
        </Modal>
      )}
    </div>
  );
}