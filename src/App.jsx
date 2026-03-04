import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend,
  LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";

// ─── THEME ───────────────────────────────────────────────────────────────────
const T = {
  bg:    "#09090B", card:  "#111113", card2: "#18181C",
  bdr:   "#27272A", bdr2:  "#3F3F46",
  gold:  "#F59E0B", goldD: "#D97706",
  blue:  "#3B82F6", cyan:  "#06B6D4",
  green: "#10B981", red:   "#EF4444", purple: "#8B5CF6",
  txt:   "#FAFAFA", txt2:  "#A1A1AA", txt3:  "#52525B",
  steel: "#64748B",
};

// ─── PMI PHASES ──────────────────────────────────────────────────────────────
const PHASES = [
  { id:"initiation", label:"Khởi động",    short:"1·KĐ", color:"#06B6D4", icon:"◉",
    tasks:["Lập Project Charter","Xác định Stakeholders","Phân tích yêu cầu kỹ thuật thép","Xác định phạm vi: CC – GC – LĐ","Ký kết hợp đồng & điều khoản TT"] },
  { id:"planning",   label:"Lập kế hoạch", short:"2·KH", color:"#8B5CF6", icon:"◈",
    tasks:["Lập bản vẽ Shop Drawing","Kế hoạch mua thép (Mill Cert)","Lập WBS từng cấu kiện","Gantt Chart tiến độ","ITP – Kế hoạch kiểm tra chất lượng","Dự toán chi phí chi tiết"] },
  { id:"execution",  label:"Thực thi",     short:"3·TT", color:"#F59E0B", icon:"◆",
    tasks:["Nhập kho vật liệu thép","Gia công theo Shop Drawing","QC mối hàn (NDT/UT/MT)","Sơn bảo vệ chống rỉ","Vận chuyển cấu kiện","Lắp đặt & căn chỉnh kết cấu"] },
  { id:"monitoring", label:"Giám sát",     short:"4·GS", color:"#10B981", icon:"◈",
    tasks:["Báo cáo tiến độ hàng tuần","Theo dõi SPI / CPI / EVM","Giám sát QC lắp đặt","Change Order / NCR","Cập nhật rủi ro giá thép","KL thực tế vs kế hoạch"] },
  { id:"closing",    label:"Kết thúc",     short:"5·KT", color:"#EF4444", icon:"◇",
    tasks:["Kiểm tra tải trọng & an toàn","Nghiệm thu kỹ thuật","Bàn giao As-built Drawing","Quyết toán hợp đồng","Thanh lý & lưu trữ hồ sơ","Lessons Learned"] },
];
const PHASE_MAP = Object.fromEntries(PHASES.map(p => [p.id, p]));

// ─── CONTRACT TYPES (all: supply + fabrication + erection of steel structures) ─
const CONTRACT_TYPES = [
  "CC+GC+LĐ Khung thép nhà xưởng công nghiệp",
  "CC+GC+LĐ Kết cấu khung thép nhà dân dụng",
  "CC+GC+LĐ Kết cấu dầm – cột – sàn thép",
  "CC+GC+LĐ Mái thép (vòm, mái đặc biệt)",
  "CC+GC+LĐ Hệ xà gồ, mái tôn & tường bao",
  "CC+GC+LĐ Cầu thang – sàn grating thép",
  "CC+GC+LĐ Lan can – hàng rào – cổng thép",
  "CC+GC+LĐ Kết cấu thép bồn chứa / silo",
  "CC+GC+LĐ Kết cấu cầu thép & hạ tầng",
  "CC+GC+LĐ Kết cấu thép tháp, trụ đặc biệt",
];

const STEEL_GRADES = ["SS400 (JIS)","A36 (ASTM)","A572 Gr50","S275JR (EN)","S355JR (EN)","SM490","Q345B","Inox 304","Inox 316","Thép mạ kẽm"];

const SCOPE_OPTS = [
  "Cung cấp thép nguyên liệu",
  "Thiết kế Shop Drawing",
  "Gia công xưởng (cắt, hàn, khoan)",
  "Xử lý bề mặt & sơn",
  "Vận chuyển đến công trường",
  "Lắp dựng & căn chỉnh",
  "Nghiệm thu & bàn giao",
];

// ─── SAMPLE DATA ─────────────────────────────────────────────────────────────
const INIT_CONTRACTS = [
  {
    id:1, code:"KCT-24-001",
    name:"Nhà xưởng sản xuất – KCN Long Hậu, Long An",
    client:"Cty CP Long Hậu Industrial",
    type:"Khung thép nhà xưởng tiền chế",
    scope:["Cung cấp vật liệu","Gia công xưởng","Lắp dựng tại CT","Sơn & hoàn thiện","Vận chuyển","Thiết kế Shop Drawing"],
    steelGrade:"A36 / SS400",
    location:"Long An",
    phase:"execution",
    weight:380, unitPrice:28500000,
    matCost:6200000000, fabCost:2100000000, instCost:1800000000, othCost:730000000,
    paid:6500000000,
    start:"2024-02-01", end:"2024-09-30",
    fabPct:72, instPct:45, overallPct:58,
    fabTon:274, instTon:171,
    spi:0.94, cpi:1.02,
    tags:["Ưu tiên cao","Biến động giá"],
    risks:["Thép cuộn tăng giá 8%","Chậm bàn giao mặt bằng"],
    milestones:[
      {n:"Ký hợp đồng",       d:"2024-02-01", done:true},
      {n:"Duyệt Shop Drawing", d:"2024-02-20", done:true},
      {n:"Nhập kho đợt 1",    d:"2024-03-15", done:true},
      {n:"GC xong 50%",       d:"2024-05-01", done:true},
      {n:"Lắp xong cột",      d:"2024-06-15", done:false},
      {n:"Lắp xong mái",      d:"2024-08-30", done:false},
      {n:"Nghiệm thu",        d:"2024-09-30", done:false},
    ],
    payments:[
      {s:"Tạm ứng",           a:2166000000, d:"2024-02-05", st:"Đã TT"},
      {s:"Đợt 1 – GC 30%",    a:1500000000, d:"2024-04-10", st:"Đã TT"},
      {s:"Đợt 2 – LĐ 30%",    a:1800000000, d:"2024-06-01", st:"Đã TT"},
      {s:"Đợt 3 – LĐ 60%",    a:2200000000, d:"2024-08-01", st:"Chờ TT"},
      {s:"Nghiệm thu",        a:2164000000, d:"2024-10-05", st:"Chờ TT"},
    ],
  },
  {
    id:2, code:"KCT-24-002",
    name:"Kho lạnh thủy sản – Cần Thơ",
    client:"Cty TNHH Thủy sản Mekong",
    type:"Kết cấu dầm – cột – sàn thép",
    scope:["Cung cấp vật liệu","Gia công xưởng","Lắp dựng tại CT","Sơn & hoàn thiện","Vận chuyển"],
    steelGrade:"A572 Gr50",
    location:"Cần Thơ",
    phase:"monitoring",
    weight:220, unitPrice:30000000,
    matCost:3800000000, fabCost:1400000000, instCost:1100000000, othCost:300000000,
    paid:5280000000,
    start:"2024-01-10", end:"2024-07-31",
    fabPct:100, instPct:82, overallPct:85,
    fabTon:220, instTon:180,
    spi:1.05, cpi:0.98,
    tags:["Đúng tiến độ"],
    risks:["Mưa kéo dài ảnh hưởng LĐ"],
    milestones:[
      {n:"Ký hợp đồng",       d:"2024-01-10", done:true},
      {n:"Duyệt Shop Drawing", d:"2024-01-25", done:true},
      {n:"GC hoàn thành",     d:"2024-04-30", done:true},
      {n:"Lắp xong cột dầm",  d:"2024-06-10", done:true},
      {n:"Hoàn thành LĐ",     d:"2024-07-20", done:false},
      {n:"Nghiệm thu",        d:"2024-07-31", done:false},
    ],
    payments:[
      {s:"Tạm ứng",           a:1320000000, d:"2024-01-12", st:"Đã TT"},
      {s:"Đợt 1 – GC 50%",    a:1500000000, d:"2024-03-15", st:"Đã TT"},
      {s:"Đợt 2 – LĐ 50%",    a:1800000000, d:"2024-05-20", st:"Đã TT"},
      {s:"Đợt 3 – LĐ 80%",    a:660000000,  d:"2024-07-01", st:"Đã TT"},
      {s:"Nghiệm thu",        a:1320000000, d:"2024-08-10", st:"Chờ TT"},
    ],
  },
  {
    id:3, code:"KCT-24-003",
    name:"Showroom ô tô Toyota – Bình Dương",
    client:"Toyota Bình Dương Motor",
    type:"Hệ xà gồ & mái tôn",
    scope:["Cung cấp vật liệu","Gia công xưởng","Lắp dựng tại CT","Vận chuyển","Thiết kế Shop Drawing"],
    steelGrade:"SS400 / Tôn Bluescope",
    location:"Bình Dương",
    phase:"closing",
    weight:95, unitPrice:32000000,
    matCost:1600000000, fabCost:700000000, instCost:580000000, othCost:160000000,
    paid:3040000000,
    start:"2023-10-01", end:"2024-02-28",
    fabPct:100, instPct:100, overallPct:100,
    fabTon:95, instTon:95,
    spi:1.0, cpi:1.0,
    tags:["Hoàn thành"],
    risks:[],
    milestones:[
      {n:"Ký hợp đồng",   d:"2023-10-01", done:true},
      {n:"Duyệt SD",       d:"2023-10-15", done:true},
      {n:"GC xong",        d:"2023-12-20", done:true},
      {n:"LĐ xong",        d:"2024-02-15", done:true},
      {n:"Nghiệm thu",     d:"2024-02-28", done:true},
    ],
    payments:[
      {s:"Tạm ứng",       a:608000000,  d:"2023-10-05", st:"Đã TT"},
      {s:"Đợt 1 – GC",    a:900000000,  d:"2023-12-10", st:"Đã TT"},
      {s:"Đợt 2 – LĐ",    a:1000000000, d:"2024-02-10", st:"Đã TT"},
      {s:"Nghiệm thu",    a:532000000,  d:"2024-03-01", st:"Đã TT"},
    ],
  },
  {
    id:4, code:"KCT-24-004",
    name:"Trạm biến áp 220kV – Điện lực Miền Nam",
    client:"Tổng Cty Điện lực Miền Nam",
    type:"CC+GC+LĐ Kết cấu thép bồn chứa / silo",
    scope:["Cung cấp thép nguyên liệu","Thiết kế Shop Drawing","Gia công xưởng (cắt, hàn, khoan)","Xử lý bề mặt & sơn","Vận chuyển đến công trường","Lắp dựng & căn chỉnh","Nghiệm thu & bàn giao"],
    steelGrade:"A36 (ASTM)",
    location:"TP.HCM",
    phase:"planning",
    weight:540, unitPrice:27000000,
    matCost:8500000000, fabCost:3200000000, instCost:2300000000, othCost:580000000,
    paid:2916000000,
    start:"2024-05-01", end:"2025-04-30",
    fabPct:22, instPct:5, overallPct:18,
    fabTon:119, instTon:27,
    spi:0.78, cpi:0.95,
    tags:["Rủi ro cao","Chậm tiến độ"],
    risks:["Chờ duyệt thiết kế EVN","Nhân lực GC chưa đủ"],
    milestones:[
      {n:"Ký hợp đồng",       d:"2024-05-01", done:true},
      {n:"Duyệt Shop Drawing", d:"2024-06-01", done:true},
      {n:"Nhập kho đợt 1",    d:"2024-07-15", done:false},
      {n:"GC xong 40%",       d:"2024-09-30", done:false},
      {n:"Lắp xong cột",      d:"2024-12-31", done:false},
      {n:"LĐ hoàn thành",     d:"2025-03-31", done:false},
      {n:"Nghiệm thu",        d:"2025-04-30", done:false},
    ],
    payments:[
      {s:"Tạm ứng",           a:2916000000, d:"2024-05-05", st:"Đã TT"},
      {s:"Đợt 1 – GC 30%",    a:3000000000, d:"2024-08-01", st:"Chờ TT"},
      {s:"Đợt 2 – LĐ 40%",    a:3500000000, d:"2024-11-01", st:"Chờ TT"},
      {s:"Đợt 3 – LĐ 80%",    a:3000000000, d:"2025-02-01", st:"Chờ TT"},
      {s:"Nghiệm thu",        a:2164000000, d:"2025-05-01", st:"Chờ TT"},
    ],
  },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const bil = n => (n / 1e9).toFixed(2) + "B";
const bilFull = n => new Intl.NumberFormat("vi-VN").format(Math.round(n / 1e6)) + " tr ₫";
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

const FORM_EMPTY = {
  code:"", name:"", client:"", location:"", type:CONTRACT_TYPES[0],
  scope:[], steelGrade:STEEL_GRADES[0], start:"", end:"",
  weight:"", unitPrice:"", fabPct:"0", instPct:"0",
  matCost:"", fabCost:"", instCost:"", othCost:"", paid:"",
  phase:"initiation", spi:"1.0", cpi:"1.0", tags:"", note:"",
  // milestone drafts (3 editable rows)
  ms0n:"Ký hợp đồng",         ms0d:"", ms0done:false,
  ms1n:"Duyệt Shop Drawing",   ms1d:"", ms1done:false,
  ms2n:"Nhập kho vật liệu",    ms2d:"", ms2done:false,
  ms3n:"GC hoàn thành",        ms3d:"", ms3done:false,
  ms4n:"Lắp dựng hoàn thành",  ms4d:"", ms4done:false,
  ms5n:"Nghiệm thu & bàn giao",ms5d:"", ms5done:false,
  // payment drafts (3 rows)
  py0s:"Tạm ứng 20%",         py0a:"", py0d:"",
  py1s:"Đợt 1 – GC đạt 50%",  py1a:"", py1d:"",
  py2s:"Đợt 2 – LĐ đạt 50%",  py2a:"", py2d:"",
  py3s:"Đợt 3 – LĐ đạt 80%",  py3a:"", py3d:"",
  py4s:"Nghiệm thu hoàn công", py4a:"", py4d:"",
  // risk
  risk0:"", risk1:"", risk2:"",
};

// ─── SMALL COMPONENTS ─────────────────────────────────────────────────────────
const Chip = ({ phase }) => {
  const p = PHASE_MAP[phase];
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", gap:5,
      padding:"3px 10px", borderRadius:6, fontSize:10, fontWeight:700,
      background: p.color + "18", color: p.color, border:`1px solid ${p.color}33`,
      whiteSpace:"nowrap"
    }}>{p.icon} {p.label}</span>
  );
};

const TagBadge = ({ label }) => {
  const color = label.includes("Rủi") || label.includes("Chậm") ? T.red
    : label.includes("Ưu tiên") || label.includes("Biến") ? T.gold
    : label.includes("Hoàn") ? T.green : T.blue;
  return (
    <span style={{
      padding:"2px 8px", borderRadius:99, fontSize:9, fontWeight:700,
      background: color+"18", color, border:`1px solid ${color}30`, letterSpacing:.5
    }}>{label}</span>
  );
};

const Bar2 = ({ value, max=100, color, h=7, showLabel=true, label="" }) => (
  <div>
    {showLabel && (
      <div style={{display:"flex", justifyContent:"space-between", marginBottom:3}}>
        <span style={{fontSize:10, color:T.txt2}}>{label}</span>
        <span style={{fontSize:10, color, fontWeight:800, fontFamily:"monospace"}}>{value}%</span>
      </div>
    )}
    <div style={{height:h, background:T.bdr, borderRadius:99, overflow:"hidden"}}>
      <div style={{
        height:"100%", borderRadius:99,
        width: `${Math.min(Math.max(value,0),100)}%`,
        background: `linear-gradient(90deg, ${color}BB, ${color})`,
        transition:"width 1s cubic-bezier(.4,0,.2,1)"
      }}/>
    </div>
  </div>
);

const KpiCard = ({ label, value, sub, color, icon, pulse }) => (
  <div style={{
    background: T.card, borderRadius:14, padding:"18px 20px",
    border:`1px solid ${T.bdr}`, position:"relative", overflow:"hidden"
  }}>
    {pulse && (
      <div style={{
        position:"absolute", top:14, right:14,
        width:8, height:8, borderRadius:"50%",
        background: color, boxShadow:`0 0 12px ${color}`,
        animation:"pulse 2s infinite"
      }}/>
    )}
    <div style={{fontSize:11, color:T.txt3, textTransform:"uppercase", letterSpacing:1.5, marginBottom:6, fontFamily:"'DM Sans',sans-serif", fontWeight:500}}>{label}</div>
    <div style={{
      fontSize:28, fontWeight:900, color, fontFamily:"'Barlow Condensed',sans-serif",
      lineHeight:1, marginBottom:4, letterSpacing:0
    }}>{value}</div>
    {sub && <div style={{fontSize:11, color:T.txt2, fontFamily:"'DM Sans',sans-serif"}}>{sub}</div>}
    <div style={{position:"absolute", right:16, bottom:12, fontSize:26, opacity:.08}}>{icon}</div>
  </div>
);

const SectionHead = ({ children, action }) => (
  <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14}}>
    <div style={{display:"flex", alignItems:"center", gap:8}}>
      <div style={{width:3, height:16, background:T.gold, borderRadius:2}}/>
      <span style={{fontSize:10, color:T.gold, fontWeight:700, textTransform:"uppercase", letterSpacing:2, fontFamily:"'DM Sans',sans-serif"}}>{children}</span>
    </div>
    {action}
  </div>
);

// ─── TOOLTIP ──────────────────────────────────────────────────────────────────
const TT_STYLE = { background:T.card2, border:`1px solid ${T.bdr2}`, borderRadius:8, color:T.txt, fontSize:11 };

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dash");
  const [sel, setSel] = useState(null);
  const [filterP, setFilterP] = useState("all");
  const [modal, setModal] = useState(false);
  const [wizStep, setWizStep] = useState(0);
  const [form, setForm] = useState(FORM_EMPTY);
  const [contracts, setContracts] = useState(INIT_CONTRACTS);

  const selected = contracts.find(c => c.id === sel);

  // ── Aggregates ──
  const agg = useMemo(() => {
    const tBudget = contracts.reduce((s,c) => s + c.matCost+c.fabCost+c.instCost+c.othCost, 0);
    const tPaid   = contracts.reduce((s,c) => s + c.paid, 0);
    const tWeight = contracts.reduce((s,c) => s + c.weight, 0);
    const tFabTon = contracts.reduce((s,c) => s + c.fabTon, 0);
    const tInstTon= contracts.reduce((s,c) => s + c.instTon, 0);
    const avgSPI  = +(contracts.reduce((s,c) => s + c.spi, 0) / contracts.length).toFixed(2);
    const avgCPI  = +(contracts.reduce((s,c) => s + c.cpi, 0) / contracts.length).toFixed(2);
    const delayed = contracts.filter(c => c.spi < 0.9).length;
    const done    = contracts.filter(c => c.phase === "closing").length;
    return { tBudget, tPaid, tWeight, tFabTon, tInstTon, avgSPI, avgCPI, delayed, done };
  }, [contracts]);

  // ── Chart data ──
  const costPie = useMemo(() => [
    { name:"Vật liệu thép", value: contracts.reduce((s,c)=>s+c.matCost,0)/1e9, color:T.blue },
    { name:"Gia công",      value: contracts.reduce((s,c)=>s+c.fabCost,0)/1e9, color:T.gold },
    { name:"Lắp đặt",       value: contracts.reduce((s,c)=>s+c.instCost,0)/1e9, color:T.green },
    { name:"Khác",          value: contracts.reduce((s,c)=>s+c.othCost,0)/1e9, color:T.purple },
  ], [contracts]);

  const phaseBar = useMemo(() => PHASES.map(p => ({
    name: p.short,
    "NS": +contracts.filter(c=>c.phase===p.id).reduce((s,c)=>s+c.matCost+c.fabCost+c.instCost+c.othCost,0).toFixed(0)/1e9,
    "TT": +contracts.filter(c=>c.phase===p.id).reduce((s,c)=>s+c.paid,0).toFixed(0)/1e9,
    color: p.color,
  })), [contracts]);

  const weightBar = useMemo(() => contracts.map(c => ({
    name: c.code,
    "KL HĐ": c.weight,
    "Gia công": c.fabTon,
    "Lắp đặt": c.instTon,
  })), [contracts]);

  const monthFlow = [
    {m:"T1",gc:45,ld:0,plan:60},   {m:"T2",gc:95,ld:30,plan:120},
    {m:"T3",gc:140,ld:85,plan:180},{m:"T4",gc:210,ld:140,plan:240},
    {m:"T5",gc:290,ld:195,plan:300},{m:"T6",gc:374,ld:273,plan:360},
  ];

  const evm = useMemo(() => contracts.map(c => {
    const budget = c.matCost+c.fabCost+c.instCost+c.othCost;
    return {
      name: c.code,
      PV: +(budget/1e9*0.65).toFixed(2),
      EV: +(budget/1e9*c.overallPct/100).toFixed(2),
      AC: +(c.paid/1e9).toFixed(2),
    };
  }), [contracts]);

  const radarData = useMemo(() => contracts.map(c => ({
    subject: c.code,
    SPI: Math.round(c.spi * 100),
    CPI: Math.round(c.cpi * 100),
    GC: c.fabPct,
    LD: c.instPct,
    TT: Math.round(c.paid / (c.matCost+c.fabCost+c.instCost+c.othCost) * 100),
  })), [contracts]);

  const payTrend = [
    {m:"T1",tt:2.1,kh:2.5},{m:"T2",tt:3.2,kh:3.0},
    {m:"T3",tt:4.8,kh:4.5},{m:"T4",tt:3.9,kh:4.0},
    {m:"T5",tt:5.2,kh:5.0},{m:"T6",tt:6.1,kh:5.5},
  ];

  const filtered = contracts.filter(c => filterP === "all" || c.phase === filterP);

  const openModal = () => { setForm(FORM_EMPTY); setWizStep(0); setModal(true); };

  const saveContract = () => {
    const budget = +form.matCost + +form.fabCost + +form.instCost + +form.othCost;
    // Build milestones from form fields
    const milestones = [0,1,2,3,4,5].map(i=>({
      n:form[`ms${i}n`], d:form[`ms${i}d`], done:form[`ms${i}done`]||false
    })).filter(m=>m.n&&m.d);
    // Build payment schedule from form fields
    const payments = [0,1,2,3,4].map(i=>({
      s:form[`py${i}s`], a:+form[`py${i}a`]||0, d:form[`py${i}d`], st:"Chờ TT"
    })).filter(p=>p.s&&p.a>0);
    // Build risks
    const risks = [form.risk0,form.risk1,form.risk2].filter(r=>r&&r.trim());
    setContracts(cs => [...cs, {
      ...form, id: Date.now(),
      weight:+form.weight, unitPrice:+form.unitPrice,
      matCost:+form.matCost, fabCost:+form.fabCost, instCost:+form.instCost, othCost:+form.othCost,
      paid:+form.paid, fabPct:+form.fabPct, instPct:+form.instPct,
      overallPct: Math.round(+form.fabPct*.4 + +form.instPct*.6),
      spi:+form.spi, cpi:+form.cpi,
      fabTon: Math.round(+form.weight*(+form.fabPct)/100),
      instTon: Math.round(+form.weight*(+form.instPct)/100),
      tags: form.tags ? form.tags.split(",").map(t=>t.trim()) : [],
      milestones, payments, risks,
    }]);
    setModal(false);
  };

  // ─── NAV ──────────────────────────────────────────────────────────────────
  const NavBtn = ({ id, icon, label }) => (
    <button onClick={() => { setTab(id); setSel(null); }} style={{
      display:"flex", alignItems:"center", gap:9,
      padding:"10px 14px", borderRadius:9, width:"100%",
      background: tab===id ? T.gold+"18" : "transparent",
      color: tab===id ? T.gold : T.txt3,
      border: `1px solid ${tab===id ? T.gold+"40" : "transparent"}`,
      cursor:"pointer", fontSize:12, fontWeight: tab===id ? 700 : 500,
      fontFamily:"inherit", transition:"all .15s", textAlign:"left",
    }}>
      <span style={{fontSize:15}}>{icon}</span>{label}
    </button>
  );

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:T.bg, color:T.txt,
      fontFamily:"'DM Sans',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=DM+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:${T.bg}}
        ::-webkit-scrollbar-thumb{background:${T.bdr2};border-radius:2px}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        .fade{animation:fadeIn .3s ease}
        .hover-card:hover{border-color:${T.gold}44!important;transform:translateY(-1px);transition:all .2s}
        input,select{color-scheme:dark}
        h1,h2,h3{font-family:'Barlow Condensed',sans-serif;letter-spacing:-0.5px}
      `}</style>

      {/* ═══════ SIDEBAR ═══════ */}
      <aside style={{
        width:240, background:T.card, borderRight:`1px solid ${T.bdr}`,
        padding:"22px 14px", display:"flex", flexDirection:"column", gap:4, flexShrink:0
      }}>
        <div style={{padding:"0 4px 22px", borderBottom:`1px solid ${T.bdr}`, marginBottom:12}}>
          <div style={{fontSize:8, color:T.gold, letterSpacing:4, fontWeight:700, marginBottom:4, fontFamily:"'DM Sans',sans-serif"}}>
            ▲ STEEL CONTRACT MANAGER
          </div>
          <div style={{fontSize:22, fontWeight:900, color:T.txt, lineHeight:1.1, fontFamily:"'Barlow Condensed',sans-serif", letterSpacing:0}}>
            Kết cấu thép
          </div>
          <div style={{fontSize:10, color:T.txt3, marginTop:5, lineHeight:1.5, fontFamily:"'DM Sans',sans-serif", fontWeight:300}}>
            Cung cấp · Gia công · Lắp đặt
          </div>
        </div>

        <div style={{fontSize:8, color:T.txt3, padding:"2px 6px", letterSpacing:2, textTransform:"uppercase", marginBottom:4}}>
          Navigation
        </div>
        <NavBtn id="dash"   icon="▦" label="Dashboard tổng quan"/>
        <NavBtn id="list"   icon="≡" label="Danh sách HĐ"/>
        <NavBtn id="pmi"    icon="◈" label="Quy trình PMI"/>
        <NavBtn id="budget" icon="◎" label="Ngân sách & EVM"/>
        <NavBtn id="weight" icon="⬡" label="Khối lượng thép"/>

        {/* Phase mini stats */}
        <div style={{marginTop:16, padding:"14px 10px", background:T.bg, borderRadius:10, border:`1px solid ${T.bdr}`}}>
          <div style={{fontSize:8, color:T.txt3, letterSpacing:2, marginBottom:10, textTransform:"uppercase"}}>
            Giai đoạn PMI
          </div>
          {PHASES.map(p => {
            const count = contracts.filter(c => c.phase === p.id).length;
            return (
              <div key={p.id} style={{display:"flex", alignItems:"center", gap:6, marginBottom:7}}>
                <div style={{width:6, height:6, borderRadius:2, background:p.color, flexShrink:0}}/>
                <span style={{fontSize:10, color:T.txt2, flex:1}}>{p.label}</span>
                <span style={{
                  fontSize:9, color:p.color, fontWeight:900, fontFamily:"monospace",
                  background:p.color+"15", padding:"1px 6px", borderRadius:4
                }}>{count}</span>
              </div>
            );
          })}
        </div>

        <div style={{marginTop:"auto", padding:"10px 6px", borderTop:`1px solid ${T.bdr}`, fontSize:9, color:T.txt3}}>
          {contracts.length} hợp đồng · {agg.tWeight} tấn
        </div>
      </aside>

      {/* ═══════ MAIN CONTENT ═══════ */}
      <main style={{flex:1, overflow:"auto", padding:28}} className="fade">

        {/* ══════════════════════════════════════════
            DASHBOARD
        ══════════════════════════════════════════ */}
        {tab==="dash" && (
          <div>
            {/* Header */}
            <div style={{marginBottom:24}}>
              <div style={{fontSize:8, color:T.gold, letterSpacing:4, fontWeight:700, marginBottom:4, fontFamily:"'DM Sans',sans-serif"}}>
                STEEL CONTRACT MANAGEMENT SYSTEM
              </div>
              <h1 style={{fontSize:32, fontWeight:900, color:T.txt, letterSpacing:-0.5, fontFamily:"'Barlow Condensed',sans-serif"}}>
                Dashboard tổng quan
              </h1>
              <p style={{fontSize:13, color:T.txt3, marginTop:5, fontFamily:"'DM Sans',sans-serif", fontWeight:300}}>
                Theo dõi hợp đồng cung cấp – gia công – lắp đặt kết cấu thép theo chuẩn PMI
              </p>
            </div>

            {/* ── KPI Row ── */}
            <div style={{display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:12, marginBottom:20}}>
              <KpiCard label="Tổng giá trị" value={bil(agg.tBudget)} sub={contracts.length+" hợp đồng"} color={T.gold} icon="₫" pulse/>
              <KpiCard label="Đã thanh toán" value={bil(agg.tPaid)} sub={pct(agg.tPaid,agg.tBudget)+"% giải ngân"} color={T.green} icon="✓"/>
              <KpiCard label="Còn phải TT" value={bil(agg.tBudget-agg.tPaid)} sub={pct(agg.tBudget-agg.tPaid,agg.tBudget)+"%"} color={T.txt2} icon="◷"/>
              <KpiCard label="Tổng thép" value={agg.tWeight+"T"} sub={"LĐ: "+agg.tInstTon+"T"} color={T.cyan} icon="⚙"/>
              <KpiCard label="SPI trung bình" value={agg.avgSPI} sub={agg.avgSPI>=1?"✓ Đúng tiến độ":"⚠ Chậm"} color={agg.avgSPI>=1?T.green:T.gold} icon="⏱"/>
              <KpiCard label="CPI trung bình" value={agg.avgCPI} sub={agg.avgCPI>=1?"✓ Trong NS":"⚠ Vượt NS"} color={agg.avgCPI>=1?T.green:T.red} icon="◈"/>
            </div>

            {/* ── Row 2: Budget + Cost Pie + Phase dist ── */}
            <div style={{display:"grid", gridTemplateColumns:"1.6fr 1fr 1fr", gap:16, marginBottom:16}}>

              {/* Budget by phase */}
              <div style={{background:T.card, borderRadius:14, padding:20, border:`1px solid ${T.bdr}`}}>
                <SectionHead>Ngân sách theo giai đoạn PMI (tỷ ₫)</SectionHead>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={phaseBar} barGap={3}>
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} vertical={false}/>
                    <XAxis dataKey="name" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>v.toFixed(2)+" tỷ"}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Bar dataKey="NS" name="Ngân sách" fill={T.gold} radius={[4,4,0,0]} opacity={.7}/>
                    <Bar dataKey="TT" name="Đã TT" fill={T.green} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Cost pie */}
              <div style={{background:T.card, borderRadius:14, padding:20, border:`1px solid ${T.bdr}`}}>
                <SectionHead>Cơ cấu chi phí</SectionHead>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={costPie} cx="50%" cy="50%" innerRadius={38} outerRadius={65}
                      dataKey="value" paddingAngle={3}>
                      {costPie.map((e,i)=><Cell key={i} fill={e.color}/>)}
                    </Pie>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>v.toFixed(2)+" tỷ"}/>
                  </PieChart>
                </ResponsiveContainer>
                {costPie.map((e,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:10,marginBottom:4}}>
                    <div style={{width:8,height:8,borderRadius:2,background:e.color,flexShrink:0}}/>
                    <span style={{color:T.txt2,flex:1}}>{e.name}</span>
                    <span style={{color:e.color,fontWeight:700,fontFamily:"monospace"}}>{e.value.toFixed(1)}B</span>
                  </div>
                ))}
              </div>

              {/* Phase pipeline */}
              <div style={{background:T.card, borderRadius:14, padding:20, border:`1px solid ${T.bdr}`}}>
                <SectionHead>Pipeline PMI</SectionHead>
                {PHASES.map((p,i) => {
                  const cs = contracts.filter(c=>c.phase===p.id);
                  const budgetSum = cs.reduce((s,c)=>s+c.matCost+c.fabCost+c.instCost+c.othCost,0);
                  return (
                    <div key={p.id} style={{marginBottom:12}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <span style={{fontSize:11,color:p.color}}>{p.icon}</span>
                          <span style={{fontSize:11,color:T.txt2}}>{p.label}</span>
                        </div>
                        <div style={{display:"flex",gap:6,alignItems:"center"}}>
                          <span style={{fontSize:9,color:p.color,fontWeight:900}}>{cs.length} HĐ</span>
                          <span style={{fontSize:9,color:T.txt3}}>{bil(budgetSum)}</span>
                        </div>
                      </div>
                      <div style={{height:5,background:T.bdr,borderRadius:99}}>
                        <div style={{height:"100%",width:`${Math.min(cs.length/contracts.length*100*2,100)}%`,background:p.color,borderRadius:99}}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Row 3: Weight flow + Payment trend ── */}
            <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16}}>
              <div style={{background:T.card, borderRadius:14, padding:20, border:`1px solid ${T.bdr}`}}>
                <SectionHead>Tiến độ gia công & lắp đặt tích lũy (tấn)</SectionHead>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={monthFlow}>
                    <defs>
                      <linearGradient id="gGC" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={T.gold} stopOpacity={.25}/>
                        <stop offset="95%" stopColor={T.gold} stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="gLD" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={T.cyan} stopOpacity={.25}/>
                        <stop offset="95%" stopColor={T.cyan} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} vertical={false}/>
                    <XAxis dataKey="m" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>[v+" tấn"]}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Line type="monotone" dataKey="plan" name="Kế hoạch" stroke={T.bdr2} strokeDasharray="4 4" strokeWidth={1.5} dot={false}/>
                    <Area type="monotone" dataKey="gc" name="Gia công" stroke={T.gold} fill="url(#gGC)" strokeWidth={2}/>
                    <Area type="monotone" dataKey="ld" name="Lắp đặt" stroke={T.cyan} fill="url(#gLD)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={{background:T.card, borderRadius:14, padding:20, border:`1px solid ${T.bdr}`}}>
                <SectionHead>Dòng tiền thanh toán vs kế hoạch (tỷ ₫)</SectionHead>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={payTrend}>
                    <defs>
                      <linearGradient id="gTT" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={T.green} stopOpacity={.25}/>
                        <stop offset="95%" stopColor={T.green} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} vertical={false}/>
                    <XAxis dataKey="m" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>[v+" tỷ"]}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Line type="monotone" dataKey="kh" name="Kế hoạch" stroke={T.bdr2} strokeDasharray="4 4" strokeWidth={1.5} dot={false}/>
                    <Area type="monotone" dataKey="tt" name="Thanh toán" stroke={T.green} fill="url(#gTT)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ── Row 4: Contract cards ── */}
            <SectionHead>Hợp đồng đang theo dõi</SectionHead>
            <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12}}>
              {contracts.map(c => {
                const budget = c.matCost+c.fabCost+c.instCost+c.othCost;
                return (
                  <div key={c.id} className="hover-card"
                    onClick={()=>{setSel(c.id);setTab("list");}}
                    style={{
                      background:T.card, borderRadius:14, padding:18,
                      border:`1px solid ${T.bdr}`, cursor:"pointer"
                    }}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                      <div style={{flex:1,marginRight:12}}>
                        <div style={{fontSize:9,color:T.txt3,fontFamily:"'JetBrains Mono',monospace",marginBottom:3}}>{c.code}</div>
                        <div style={{fontSize:14,fontWeight:600,color:T.txt,lineHeight:1.3,fontFamily:"'DM Sans',sans-serif"}}>{c.name}</div>
                        <div style={{fontSize:11,color:T.txt3,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{c.client}</div>
                      </div>
                      <Chip phase={c.phase}/>
                    </div>
                    <div style={{display:"flex",gap:5,marginBottom:12,flexWrap:"wrap"}}>
                      {c.tags.map((t,i)=><TagBadge key={i} label={t}/>)}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                      <Bar2 value={c.fabPct} color={T.gold} label="Gia công xưởng"/>
                      <Bar2 value={c.instPct} color={T.cyan} label="Lắp đặt tại CT"/>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:10,borderTop:`1px solid ${T.bdr}`,paddingTop:10}}>
                      <span style={{color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>NS: <span style={{color:T.gold,fontWeight:700,fontFamily:"'Barlow Condensed',sans-serif",fontSize:13}}>{bil(budget)}</span></span>
                      <span style={{color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>TT: <span style={{color:T.green,fontWeight:700,fontFamily:"'Barlow Condensed',sans-serif",fontSize:13}}>{bil(c.paid)}</span></span>
                      <span style={{color:c.spi>=1?T.green:T.gold,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>SPI {c.spi}</span>
                      <span style={{color:c.cpi>=1?T.green:T.red,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>CPI {c.cpi}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            CONTRACT LIST
        ══════════════════════════════════════════ */}
        {tab==="list" && !sel && (
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22}}>
              <div>
                <div style={{fontSize:8,color:T.gold,letterSpacing:4,fontWeight:700,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>QUẢN LÝ HỢP ĐỒNG</div>
                <h1 style={{fontSize:30,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.5}}>Danh sách Hợp đồng</h1>
              </div>
              <button onClick={openModal} style={{
                background:T.gold, color:T.bg, border:"none", borderRadius:10,
                padding:"10px 20px", fontWeight:700, cursor:"pointer",
                fontSize:12, fontFamily:"'DM Sans',sans-serif"
              }}>+ Thêm hợp đồng</button>
            </div>

            {/* Filter tabs */}
            <div style={{display:"flex",gap:6,marginBottom:18,flexWrap:"wrap"}}>
              {[{id:"all",label:"Tất cả",color:T.txt2},...PHASES.map(p=>({id:p.id,label:p.label,color:p.color}))].map(f=>(
                <button key={f.id} onClick={()=>setFilterP(f.id)} style={{
                  padding:"6px 14px", borderRadius:8, fontSize:10, fontWeight:600,
                  cursor:"pointer", border:"1px solid",
                  borderColor: filterP===f.id ? f.color : T.bdr,
                  background: filterP===f.id ? f.color+"18" : "transparent",
                  color: filterP===f.id ? f.color : T.txt3, fontFamily:"inherit"
                }}>{f.label} {f.id!=="all"?`(${contracts.filter(c=>c.phase===f.id).length})`:""}</button>
              ))}
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {filtered.map(c => {
                const budget = c.matCost+c.fabCost+c.instCost+c.othCost;
                return (
                  <div key={c.id} className="hover-card" onClick={()=>setSel(c.id)}
                    style={{
                      background:T.card, borderRadius:12, padding:"16px 20px",
                      border:`1px solid ${T.bdr}`, cursor:"pointer",
                      display:"flex", alignItems:"center", gap:18
                    }}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
                        <span style={{fontSize:9,color:T.txt3,fontFamily:"'JetBrains Mono',monospace"}}>{c.code}</span>
                        <Chip phase={c.phase}/>
                        <span style={{fontSize:9,color:T.txt3,background:T.bdr,padding:"2px 8px",borderRadius:4}}>{c.type}</span>
                        {c.tags.map((t,i)=><TagBadge key={i} label={t}/>)}
                      </div>
                      <div style={{fontWeight:600,fontSize:14,color:T.txt,marginBottom:2,fontFamily:"'DM Sans',sans-serif"}}>{c.name}</div>
                      <div style={{fontSize:11,color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>{c.client} · {c.start} → {c.end}</div>
                    </div>
                    <div style={{textAlign:"center",minWidth:72}}>
                      <div style={{fontSize:20,fontWeight:900,color:T.gold,fontFamily:"monospace"}}>{c.weight}<span style={{fontSize:10}}>T</span></div>
                      <div style={{fontSize:8,color:T.txt3}}>Khối lượng</div>
                    </div>
                    <div style={{minWidth:160}}>
                      <Bar2 value={c.fabPct} color={T.gold} h={5} label="GC"/>
                      <div style={{marginTop:6}}/>
                      <Bar2 value={c.instPct} color={T.cyan} h={5} label="LĐ"/>
                    </div>
                    <div style={{textAlign:"right",minWidth:130}}>
                      <div style={{fontSize:14,fontWeight:900,color:T.gold,fontFamily:"monospace"}}>{bil(budget)}</div>
                      <div style={{fontSize:10,color:T.green}}>{bil(c.paid)} đã TT · {pct(c.paid,budget)}%</div>
                      <div style={{fontSize:10,color:c.spi>=1?T.green:T.gold}}>SPI {c.spi} · CPI {c.cpi}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            CONTRACT DETAIL
        ══════════════════════════════════════════ */}
        {tab==="list" && sel && selected && (
          <div>
            <button onClick={()=>setSel(null)} style={{
              background:"transparent", border:`1px solid ${T.bdr}`, borderRadius:8,
              padding:"6px 14px", color:T.txt3, cursor:"pointer", fontSize:11,
              marginBottom:20, fontFamily:"inherit"
            }}>← Quay lại danh sách</button>

            {/* Header */}
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:22}}>
              <div>
                <div style={{fontSize:9,color:T.txt3,fontFamily:"'JetBrains Mono',monospace",marginBottom:4}}>{selected.code} · {selected.type}</div>
                <h1 style={{fontSize:24,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.3,marginBottom:4}}>{selected.name}</h1>
                <div style={{fontSize:12,color:T.txt3,marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>{selected.client} · {selected.start} → {selected.end}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <Chip phase={selected.phase}/>
                  {selected.tags.map((t,i)=><TagBadge key={i} label={t}/>)}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,minWidth:340}}>
                {(() => {
                  const budget = selected.matCost+selected.fabCost+selected.instCost+selected.othCost;
                  return <>
                    <KpiCard label="Tổng ngân sách" value={bil(budget)} icon="₫" color={T.gold}/>
                    <KpiCard label="Đã thanh toán" value={bil(selected.paid)} sub={pct(selected.paid,budget)+"%"} icon="✓" color={T.green}/>
                    <KpiCard label="SPI" value={selected.spi} sub={selected.spi>=1?"Đúng tiến độ":"⚠ Chậm tiến độ"} icon="⏱" color={selected.spi>=1?T.green:T.gold}/>
                    <KpiCard label="CPI" value={selected.cpi} sub={selected.cpi>=1?"Trong ngân sách":"⚠ Vượt NS"} icon="◈" color={selected.cpi>=1?T.green:T.red}/>
                  </>;
                })()}
              </div>
            </div>

            {/* Progress */}
            <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`,marginBottom:14}}>
              <SectionHead>Tiến độ thi công</SectionHead>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:20}}>
                <Bar2 value={selected.fabPct} color={T.gold} h={12} label={`Gia công xưởng (${selected.fabTon}/${selected.weight} T)`}/>
                <Bar2 value={selected.instPct} color={T.cyan} h={12} label={`Lắp đặt tại CT (${selected.instTon}/${selected.weight} T)`}/>
                <Bar2 value={selected.overallPct} color={T.green} h={12} label="Tổng tiến độ HĐ"/>
              </div>
            </div>

            {/* 2-col: cost + milestones */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
              {/* Cost breakdown */}
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Cơ cấu chi phí</SectionHead>
                {(() => {
                  const budget = selected.matCost+selected.fabCost+selected.instCost+selected.othCost;
                  return [
                    {n:"Vật liệu thép",v:selected.matCost,c:T.blue},
                    {n:"Gia công xưởng",v:selected.fabCost,c:T.gold},
                    {n:"Lắp đặt tại CT",v:selected.instCost,c:T.green},
                    {n:"Chi phí khác",  v:selected.othCost,c:T.purple},
                  ].map((item,i)=>(
                    <div key={i} style={{marginBottom:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                        <span style={{fontSize:11,color:T.txt2}}>{item.n}</span>
                        <span style={{fontSize:11,color:item.c,fontWeight:700,fontFamily:"monospace"}}>{bilFull(item.v)}</span>
                      </div>
                      <Bar2 value={Math.round(item.v/budget*100)} color={item.c} h={5} showLabel={false}/>
                    </div>
                  ));
                })()}
              </div>

              {/* Milestones */}
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Milestones</SectionHead>
                <div style={{position:"relative"}}>
                  <div style={{position:"absolute",left:8,top:4,bottom:4,width:1,background:T.bdr}}/>
                  {selected.milestones.map((m,i)=>(
                    <div key={i} style={{display:"flex",gap:14,marginBottom:12,position:"relative"}}>
                      <div style={{
                        width:17,height:17,borderRadius:"50%",flexShrink:0,zIndex:1,
                        background: m.done ? T.green : T.bg,
                        border:`2px solid ${m.done?T.green:T.bdr2}`,
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:8,color:m.done?T.bg:T.txt3
                      }}>{m.done?"✓":"○"}</div>
                      <div>
                        <div style={{fontSize:12,fontWeight:m.done?500:400,color:m.done?T.txt:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>{m.n}</div>
                        <div style={{fontSize:9,color:T.txt3,fontFamily:"'JetBrains Mono',monospace"}}>{m.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Payment schedule */}
            <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`,marginBottom:14}}>
              <SectionHead>Lịch thanh toán theo đợt</SectionHead>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead>
                  <tr style={{borderBottom:`1px solid ${T.bdr}`}}>
                    {["Đợt thanh toán","Giá trị","Ngày dự kiến","Trạng thái"].map(h=>(
                      <th key={h} style={{padding:"8px 12px",textAlign:"left",fontSize:9,color:T.txt3,textTransform:"uppercase",letterSpacing:1}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selected.payments.map((p,i)=>(
                    <tr key={i} style={{borderBottom:`1px solid ${T.bdr}`}}>
                      <td style={{padding:"10px 12px",fontSize:12,color:T.txt}}>{p.s}</td>
                      <td style={{padding:"10px 12px",fontSize:12,color:T.gold,fontFamily:"'JetBrains Mono',monospace",fontWeight:600}}>{bilFull(p.a)}</td>
                      <td style={{padding:"10px 12px",fontSize:11,color:T.txt3,fontFamily:"'JetBrains Mono',monospace"}}>{p.d}</td>
                      <td style={{padding:"10px 12px"}}>
                        <TagBadge label={p.st}/>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Risks */}
            {selected.risks.length > 0 && (
              <div style={{background:T.red+"0C",borderRadius:14,padding:18,border:`1px solid ${T.red}25`}}>
                <SectionHead>⚠ Rủi ro cần xử lý</SectionHead>
                {selected.risks.map((r,i)=>(
                  <div key={i} style={{display:"flex",gap:10,alignItems:"center",marginBottom:7}}>
                    <span style={{color:T.red,fontSize:12}}>▸</span>
                    <span style={{fontSize:12,color:T.txt}}>{r}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════
            PMI PROCESS
        ══════════════════════════════════════════ */}
        {tab==="pmi" && (
          <div>
            <div style={{fontSize:8,color:T.gold,letterSpacing:4,fontWeight:700,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>PMBOK STANDARD</div>
            <h1 style={{fontSize:32,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.5,marginBottom:4}}>Quy trình PMI</h1>
            <p style={{fontSize:13,color:T.txt3,marginBottom:24,fontFamily:"'DM Sans',sans-serif",fontWeight:300}}>5 nhóm quy trình chuẩn PMI áp dụng cho hợp đồng kết cấu thép</p>

            {/* PMI Flow */}
            <div style={{display:"flex",alignItems:"stretch",gap:0,marginBottom:28,overflowX:"auto"}}>
              {PHASES.map((p,i)=>{
                const cs = contracts.filter(c=>c.phase===p.id);
                const budget = cs.reduce((s,c)=>s+c.matCost+c.fabCost+c.instCost+c.othCost,0);
                return (
                  <div key={p.id} style={{flex:1,minWidth:160,position:"relative"}}>
                    <div style={{
                      background:T.card, border:`1px solid ${p.color}35`,
                      borderLeft: i>0 ? "none":undefined,
                      borderRadius: i===0?"14px 0 0 14px": i===4?"0 14px 14px 0":0,
                      padding:"20px 16px", textAlign:"center", height:"100%"
                    }}>
                      <div style={{fontSize:24,color:p.color,marginBottom:6}}>{p.icon}</div>
                      <div style={{fontSize:10,fontWeight:700,color:p.color,marginBottom:2,fontFamily:"'JetBrains Mono',monospace"}}>{p.short}</div>
                      <div style={{fontSize:12,color:T.txt2,marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>{p.label}</div>
                      <div style={{fontSize:34,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",lineHeight:1}}>{cs.length}</div>
                      <div style={{fontSize:10,color:T.txt3,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>hợp đồng</div>
                      <div style={{fontSize:11,color:p.color,fontWeight:700,fontFamily:"'JetBrains Mono',monospace"}}>{bil(budget)}</div>
                    </div>
                    {i<4 && (
                      <div style={{
                        position:"absolute",right:-12,top:"50%",transform:"translateY(-50%)",
                        fontSize:20,color:p.color,zIndex:2,fontWeight:900
                      }}>›</div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* PMI checklists */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
              {PHASES.map(p=>{
                const cs = contracts.filter(c=>c.phase===p.id);
                return (
                  <div key={p.id} style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${p.color}25`}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                      <div style={{width:32,height:32,borderRadius:8,background:p.color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:p.color}}>{p.icon}</div>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:p.color}}>{p.label}</div>
                        <div style={{fontSize:10,color:T.txt3}}>{cs.length} HĐ đang ở giai đoạn này</div>
                      </div>
                    </div>
                    <div style={{marginBottom:cs.length?12:0}}>
                      {p.tasks.map((task,i)=>(
                        <div key={i} style={{display:"flex",gap:8,alignItems:"flex-start",marginBottom:7}}>
                          <div style={{width:14,height:14,borderRadius:3,border:`1.5px solid ${p.color}60`,flexShrink:0,marginTop:1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,color:p.color}}>✓</div>
                          <span style={{fontSize:11,color:T.txt2,lineHeight:1.4}}>{task}</span>
                        </div>
                      ))}
                    </div>
                    {cs.length > 0 && (
                      <div style={{borderTop:`1px solid ${T.bdr}`,paddingTop:10}}>
                        {cs.map(c=>(
                          <div key={c.id} style={{fontSize:10,color:T.txt3,marginBottom:3,display:"flex",alignItems:"center",gap:6}}>
                            <span style={{color:p.color}}>▸</span>
                            <span style={{fontFamily:"monospace",color:T.txt3}}>{c.code}</span>
                            <span style={{color:T.txt3}}>— {c.name.slice(0,40)}{c.name.length>40?"…":""}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            BUDGET & EVM
        ══════════════════════════════════════════ */}
        {tab==="budget" && (
          <div>
            <div style={{fontSize:8,color:T.gold,letterSpacing:4,fontWeight:700,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>TÀI CHÍNH & EVM</div>
            <h1 style={{fontSize:32,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.5,marginBottom:20}}>Ngân sách & Earned Value Management</h1>

            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12,marginBottom:20}}>
              <KpiCard label="Tổng NS" value={bil(agg.tBudget)} icon="₫" color={T.gold}/>
              <KpiCard label="Đã thanh toán" value={bil(agg.tPaid)} sub={pct(agg.tPaid,agg.tBudget)+"%"} icon="✓" color={T.green}/>
              <KpiCard label="Còn phải TT" value={bil(agg.tBudget-agg.tPaid)} sub={pct(agg.tBudget-agg.tPaid,agg.tBudget)+"%"} icon="⏳" color={T.txt2}/>
              <KpiCard label="SPI TB" value={agg.avgSPI} sub={agg.avgSPI>=1?"✓ On Schedule":"⚠ Behind"} icon="⏱" color={agg.avgSPI>=1?T.green:T.gold}/>
              <KpiCard label="CPI TB" value={agg.avgCPI} sub={agg.avgCPI>=1?"✓ On Budget":"⚠ Over"} icon="◈" color={agg.avgCPI>=1?T.green:T.red}/>
            </div>

            <div style={{display:"grid",gridTemplateColumns:"1.4fr 1fr",gap:16,marginBottom:16}}>
              {/* Stacked budget bar */}
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Ngân sách vs Thanh toán từng HĐ (tỷ ₫)</SectionHead>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={contracts.map(c=>({
                    name:c.code,
                    paid:+(c.paid/1e9).toFixed(2),
                    rem:+((c.matCost+c.fabCost+c.instCost+c.othCost-c.paid)/1e9).toFixed(2)
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} vertical={false}/>
                    <XAxis dataKey="name" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>v+" tỷ"}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Bar dataKey="paid" name="Đã thanh toán" stackId="a" fill={T.green}/>
                    <Bar dataKey="rem" name="Còn lại" stackId="a" fill={T.bdr2} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* EVM */}
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>EVM – PV / EV / AC</SectionHead>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={evm} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} horizontal={false}/>
                    <XAxis type="number" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis dataKey="name" type="category" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false} width={80}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>v+" tỷ"}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Bar dataKey="PV" name="Planned Value" fill={T.steel} radius={[0,3,3,0]}/>
                    <Bar dataKey="EV" name="Earned Value" fill={T.gold} radius={[0,3,3,0]}/>
                    <Bar dataKey="AC" name="Actual Cost" fill={T.cyan} radius={[0,3,3,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* SPI/CPI Radar */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1.6fr",gap:16,marginBottom:16}}>
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Radar – Hiệu suất dự án (%)</SectionHead>
                <ResponsiveContainer width="100%" height={230}>
                  <RadarChart data={[
                    {axis:"GC %",   v:Math.round(contracts.reduce((s,c)=>s+c.fabPct,0)/contracts.length)},
                    {axis:"LĐ %",   v:Math.round(contracts.reduce((s,c)=>s+c.instPct,0)/contracts.length)},
                    {axis:"SPI×100",v:Math.round(agg.avgSPI*100)},
                    {axis:"CPI×100",v:Math.round(agg.avgCPI*100)},
                    {axis:"TT %",   v:pct(agg.tPaid,agg.tBudget)},
                  ]}>
                    <PolarGrid stroke={T.bdr}/>
                    <PolarAngleAxis dataKey="axis" tick={{fill:T.txt2,fontSize:10}}/>
                    <PolarRadiusAxis angle={30} domain={[0,110]} tick={{fill:T.txt3,fontSize:9}}/>
                    <Radar dataKey="v" stroke={T.gold} fill={T.gold} fillOpacity={0.15}/>
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Detail table */}
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Bảng chi tiết ngân sách</SectionHead>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:10}}>
                    <thead>
                      <tr style={{borderBottom:`1px solid ${T.bdr}`}}>
                        {["Mã HĐ","Vật liệu","Gia công","Lắp đặt","Tổng NS","Đã TT","%TT","SPI","CPI"].map(h=>(
                          <th key={h} style={{padding:"7px 8px",textAlign:"left",color:T.txt3,fontWeight:700,letterSpacing:.5,textTransform:"uppercase",fontSize:8,whiteSpace:"nowrap"}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {contracts.map(c=>{
                        const b=c.matCost+c.fabCost+c.instCost+c.othCost;
                        return (
                          <tr key={c.id} style={{borderBottom:`1px solid ${T.bdr}`}}>
                            <td style={{padding:"9px 8px",fontFamily:"'JetBrains Mono',monospace",color:T.txt3,fontSize:10}}>{c.code}</td>
                            <td style={{padding:"9px 8px",color:T.blue,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>{bil(c.matCost)}</td>
                            <td style={{padding:"9px 8px",color:T.gold,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>{bil(c.fabCost)}</td>
                            <td style={{padding:"9px 8px",color:T.green,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>{bil(c.instCost)}</td>
                            <td style={{padding:"9px 8px",color:T.txt,fontFamily:"'JetBrains Mono',monospace",fontWeight:700,fontSize:10}}>{bil(b)}</td>
                            <td style={{padding:"9px 8px",color:T.green,fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>{bil(c.paid)}</td>
                            <td style={{padding:"9px 8px"}}>
                              <div style={{display:"flex",alignItems:"center",gap:5}}>
                                <div style={{width:32,height:4,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                                  <div style={{height:"100%",width:`${pct(c.paid,b)}%`,background:T.green,borderRadius:99}}/>
                                </div>
                                <span style={{color:T.txt3}}>{pct(c.paid,b)}%</span>
                              </div>
                            </td>
                            <td style={{padding:"9px 8px",fontWeight:700,color:c.spi>=1?T.green:T.gold}}>{c.spi}</td>
                            <td style={{padding:"9px 8px",fontWeight:700,color:c.cpi>=1?T.green:T.red}}>{c.cpi}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            WEIGHT TRACKING
        ══════════════════════════════════════════ */}
        {tab==="weight" && (
          <div>
            <div style={{fontSize:8,color:T.gold,letterSpacing:4,fontWeight:700,marginBottom:4,fontFamily:"'DM Sans',sans-serif"}}>THEO DÕI VẬT TƯ</div>
            <h1 style={{fontSize:32,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.5,marginBottom:20}}>Khối lượng thép – Gia công & Lắp đặt</h1>

            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
              <KpiCard label="Tổng KL hợp đồng" value={agg.tWeight+"T"} icon="⚙" color={T.gold}/>
              <KpiCard label="Đã gia công" value={agg.tFabTon+"T"} sub={pct(agg.tFabTon,agg.tWeight)+"%"} icon="🔧" color={T.gold}/>
              <KpiCard label="Đã lắp đặt" value={agg.tInstTon+"T"} sub={pct(agg.tInstTon,agg.tWeight)+"%"} icon="🏗" color={T.cyan}/>
              <KpiCard label="Còn lại lắp đặt" value={(agg.tWeight-agg.tInstTon)+"T"} sub={pct(agg.tWeight-agg.tInstTon,agg.tWeight)+"%"} icon="📦" color={T.txt2}/>
            </div>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Khối lượng thép từng HĐ (tấn)</SectionHead>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={weightBar} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} vertical={false}/>
                    <XAxis dataKey="name" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>[v+" tấn"]}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Bar dataKey="KL HĐ" fill={T.bdr2} radius={[4,4,0,0]}/>
                    <Bar dataKey="Gia công" fill={T.gold} radius={[4,4,0,0]}/>
                    <Bar dataKey="Lắp đặt" fill={T.cyan} radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
                <SectionHead>Tỷ lệ hoàn thành từng HĐ (%)</SectionHead>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={contracts.map(c=>({
                    name:c.code,
                    "GC%":c.fabPct,
                    "LĐ%":c.instPct,
                    "TC%":c.overallPct,
                  }))} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={T.bdr} horizontal={false}/>
                    <XAxis type="number" domain={[0,100]} tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis dataKey="name" type="category" tick={{fill:T.txt3,fontSize:10}} axisLine={false} tickLine={false} width={80}/>
                    <Tooltip contentStyle={TT_STYLE} formatter={v=>[v+"%"]}/>
                    <Legend wrapperStyle={{fontSize:10,color:T.txt2}}/>
                    <Bar dataKey="GC%" fill={T.gold} radius={[0,3,3,0]}/>
                    <Bar dataKey="LĐ%" fill={T.cyan} radius={[0,3,3,0]}/>
                    <Bar dataKey="TC%" fill={T.green} radius={[0,3,3,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{background:T.card,borderRadius:14,padding:20,border:`1px solid ${T.bdr}`}}>
              <SectionHead>Chi tiết tiến độ khối lượng từng hợp đồng</SectionHead>
              {contracts.map((c,idx)=>(
                <div key={c.id} style={{
                  marginBottom:idx<contracts.length-1?20:0,
                  paddingBottom:idx<contracts.length-1?20:0,
                  borderBottom:idx<contracts.length-1?`1px solid ${T.bdr}`:""
                }}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:700,color:T.txt}}>{c.name}</div>
                      <div style={{fontSize:10,color:T.txt3,marginTop:2}}>{c.code} · {c.type} · {c.weight} tấn</div>
                    </div>
                    <div style={{display:"flex",gap:8,alignItems:"center"}}>
                      <Chip phase={c.phase}/>
                      <div style={{fontSize:11,color:T.gold,fontFamily:"monospace",fontWeight:700}}>{c.weight}T</div>
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:16}}>
                    <Bar2 value={Math.round(c.fabTon/c.weight*100)} color={T.gold} h={8} label={`Gia công: ${c.fabTon}/${c.weight} T`}/>
                    <Bar2 value={Math.round(c.instTon/c.weight*100)} color={T.cyan} h={8} label={`Lắp đặt: ${c.instTon}/${c.weight} T`}/>
                    <Bar2 value={c.overallPct} color={T.green} h={8} label={`Tổng tiến độ: ${c.overallPct}%`}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>


      {/* ═══════ CONTRACT WIZARD ═══════ */}
      {modal && (() => {
        const totalBudget = +form.matCost + +form.fabCost + +form.instCost + +form.othCost;
        const steps = ["Thông tin HĐ","Khối lượng","Chi phí","Tiến độ & TT","PMI & Xác nhận"];

        const Lbl = ({children}) => (
          <div style={{fontSize:9,color:T.txt3,marginBottom:4,textTransform:"uppercase",
            letterSpacing:1.2,fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>{children}</div>
        );
        const Inp = ({k,t="text",p="",prefix=""}) => (
          <div style={{position:"relative"}}>
            {prefix&&<span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",
              fontSize:10,color:T.txt3,fontFamily:"'JetBrains Mono',monospace",pointerEvents:"none"}}>{prefix}</span>}
            <input type={t} value={form[k]||""} placeholder={p}
              onChange={e=>setForm(x=>({...x,[k]:e.target.value}))}
              style={{width:"100%",background:T.bg,border:`1px solid ${T.bdr}`,borderRadius:8,
                padding:prefix?"8px 12px 8px 26px":"8px 12px",color:T.txt,fontSize:12,outline:"none",
                fontFamily:t==="number"?"'JetBrains Mono',monospace":"'DM Sans',sans-serif",
                boxSizing:"border-box",transition:"border-color .15s"}}
              onFocus={e=>e.target.style.borderColor=T.gold}
              onBlur={e=>e.target.style.borderColor=T.bdr}/>
          </div>
        );
        const Sel = ({k,opts}) => (
          <select value={form[k]||""} onChange={e=>setForm(x=>({...x,[k]:e.target.value}))}
            style={{width:"100%",background:T.bg,border:`1px solid ${T.bdr}`,borderRadius:8,
              padding:"8px 12px",color:T.txt,fontSize:12,outline:"none",
              fontFamily:"'DM Sans',sans-serif",boxSizing:"border-box"}}>
            {opts.map(o=><option key={o.v||o} value={o.v||o}>{o.l||o}</option>)}
          </select>
        );
        const Row = ({children,cols="1fr 1fr",gap=12}) => (
          <div style={{display:"grid",gridTemplateColumns:cols,gap}}>{children}</div>
        );
        const Field = ({label,children}) => (
          <div><Lbl>{label}</Lbl>{children}</div>
        );
        const Hint = ({children}) => (
          <div style={{fontSize:9,color:T.txt3,marginTop:3,fontFamily:"'DM Sans',sans-serif"}}>{children}</div>
        );
        const Divider = ({label}) => (
          <div style={{display:"flex",alignItems:"center",gap:10,margin:"4px 0"}}>
            <div style={{flex:1,height:1,background:T.bdr}}/>
            <span style={{fontSize:9,color:T.txt3,textTransform:"uppercase",letterSpacing:1,fontFamily:"'DM Sans',sans-serif"}}>{label}</span>
            <div style={{flex:1,height:1,background:T.bdr}}/>
          </div>
        );

        return (
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.88)",display:"flex",
            alignItems:"center",justifyContent:"center",zIndex:1000}}>
            <div style={{background:T.card,borderRadius:20,width:760,maxHeight:"94vh",overflow:"hidden",
              border:`1px solid ${T.gold}35`,display:"flex",flexDirection:"column",
              boxShadow:`0 40px 80px rgba(0,0,0,.6)`}}>

              {/* Header + Steps */}
              <div style={{padding:"20px 28px 0",borderBottom:`1px solid ${T.bdr}`,flexShrink:0}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
                  <div>
                    <div style={{fontSize:8,color:T.gold,letterSpacing:4,fontWeight:700,
                      fontFamily:"'DM Sans',sans-serif",marginBottom:2}}>NHẬP LIỆU HỢP ĐỒNG KẾT CẤU THÉP</div>
                    <h2 style={{fontSize:22,fontWeight:900,color:T.txt,fontFamily:"'Barlow Condensed',sans-serif",
                      letterSpacing:-0.3,margin:0}}>{steps[wizStep]}</h2>
                  </div>
                  <button onClick={()=>setModal(false)} style={{background:T.bdr2,border:"none",
                    borderRadius:"50%",width:30,height:30,color:T.txt2,cursor:"pointer",
                    fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"inherit"}}>✕</button>
                </div>
                <div style={{display:"flex",gap:0,paddingBottom:14}}>
                  {steps.map((s,i)=>(
                    <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center"}}>
                      <div style={{display:"flex",alignItems:"center",width:"100%"}}>
                        {i>0&&<div style={{flex:1,height:2,background:i<=wizStep?T.gold:T.bdr,transition:"background .3s"}}/>}
                        <div style={{width:24,height:24,borderRadius:"50%",flexShrink:0,
                          background:i<wizStep?T.gold:i===wizStep?T.gold+"22":T.bdr,
                          border:`2px solid ${i<=wizStep?T.gold:T.bdr}`,
                          display:"flex",alignItems:"center",justifyContent:"center",
                          fontSize:9,fontWeight:800,color:i<wizStep?T.bg:i===wizStep?T.gold:T.txt3,
                          fontFamily:"'Barlow Condensed',sans-serif",transition:"all .3s"}}>
                          {i<wizStep?"✓":i+1}
                        </div>
                        {i<steps.length-1&&<div style={{flex:1,height:2,background:i<wizStep?T.gold:T.bdr,transition:"background .3s"}}/>}
                      </div>
                      <span style={{fontSize:8,color:i===wizStep?T.gold:T.txt3,marginTop:4,
                        fontFamily:"'DM Sans',sans-serif",fontWeight:i===wizStep?700:400,
                        whiteSpace:"nowrap",textAlign:"center"}}>{s}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Body */}
              <div style={{padding:"18px 28px",overflow:"auto",flex:1}}>

                {wizStep===0&&(
                  <div style={{display:"flex",flexDirection:"column",gap:11}}>
                    <Row cols="130px 1fr 140px">
                      <Field label="Mã HĐ *"><Inp k="code" p="KCT-24-005"/></Field>
                      <Field label="Chủ đầu tư / Nhà thầu chính *"><Inp k="client" p="Tên công ty đối tác"/></Field>
                      <Field label="Địa điểm"><Inp k="location" p="Tỉnh / TP"/></Field>
                    </Row>
                    <Field label="Tên công trình / Gói thầu *"><Inp k="name" p="VD: Nhà xưởng sản xuất A – KCN Bình Dương – Hạng mục kết cấu thép"/></Field>
                    <Row>
                      <Field label="Loại hợp đồng kết cấu thép (CC+GC+LĐ) *"><Sel k="type" opts={CONTRACT_TYPES}/></Field>
                      <Field label="Mác thép / Tiêu chuẩn vật liệu"><Sel k="steelGrade" opts={STEEL_GRADES}/></Field>
                    </Row>
                    <Row>
                      <Field label="Ngày ký hợp đồng *"><Inp k="start" t="date"/></Field>
                      <Field label="Ngày hoàn thành dự kiến *"><Inp k="end" t="date"/></Field>
                    </Row>
                    <Divider label="Phạm vi công việc — tích chọn hạng mục áp dụng"/>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                      {SCOPE_OPTS.map(s=>{
                        const checked=(form.scope||[]).includes(s);
                        return (
                          <div key={s} onClick={()=>setForm(x=>({...x,scope:checked?x.scope.filter(v=>v!==s):[...(x.scope||[]),s]}))}
                            style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",
                              borderRadius:8,cursor:"pointer",userSelect:"none",
                              background:checked?T.gold+"14":T.bg,
                              border:`1px solid ${checked?T.gold:T.bdr}`,transition:"all .15s"}}>
                            <div style={{width:14,height:14,borderRadius:3,flexShrink:0,
                              background:checked?T.gold:"transparent",
                              border:`2px solid ${checked?T.gold:T.bdr2}`,
                              display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                              {checked&&<span style={{color:T.bg,fontSize:9,fontWeight:900,lineHeight:1}}>✓</span>}
                            </div>
                            <span style={{fontSize:11,color:checked?T.txt:T.txt2,fontFamily:"'DM Sans',sans-serif"}}>{s}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {wizStep===1&&(
                  <div style={{display:"flex",flexDirection:"column",gap:11}}>
                    <div style={{background:T.bg,borderRadius:10,padding:"10px 14px",
                      border:`1px solid ${T.bdr}`,fontSize:11,color:T.txt2,fontFamily:"'DM Sans',sans-serif"}}>
                      <span style={{color:T.gold,fontWeight:700}}>{form.code}</span> · {form.name||"—"}
                    </div>
                    <Row>
                      <Field label="Tổng khối lượng thép HĐ (tấn) *">
                        <Inp k="weight" t="number" p="350"/>
                        <Hint>KL toàn bộ kết cấu thép theo HĐ, bao gồm hao hụt gia công</Hint>
                      </Field>
                      <Field label="Đơn giá trọn gói CC+GC+LĐ (₫/tấn)">
                        <Inp k="unitPrice" t="number" p="28500000" prefix="₫"/>
                        {form.weight&&form.unitPrice&&(
                          <div style={{marginTop:5,padding:"6px 10px",background:T.gold+"12",
                            borderRadius:6,border:`1px solid ${T.gold}25`,
                            display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                            <span style={{fontSize:10,color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>Giá trị HĐ ước tính</span>
                            <span style={{fontSize:14,fontWeight:900,color:T.gold,fontFamily:"'Barlow Condensed',sans-serif"}}>
                              {(+form.weight*+form.unitPrice/1e9).toFixed(3)} tỷ ₫
                            </span>
                          </div>
                        )}
                      </Field>
                    </Row>
                    <Divider label="Tiến độ thực tế hiện tại (%)"/>
                    <Row>
                      <Field label="% Gia công xưởng hoàn thành">
                        <Inp k="fabPct" t="number" p="0"/>
                        <div style={{marginTop:6}}>
                          <div style={{height:6,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                            <div style={{height:"100%",width:`${Math.min(+(form.fabPct||0),100)}%`,background:T.gold,borderRadius:99}}/>
                          </div>
                          <Hint>≈ {Math.round(+(form.weight||0)*(+(form.fabPct||0))/100)} / {form.weight||"?"} tấn đã gia công</Hint>
                        </div>
                      </Field>
                      <Field label="% Lắp dựng tại công trường hoàn thành">
                        <Inp k="instPct" t="number" p="0"/>
                        <div style={{marginTop:6}}>
                          <div style={{height:6,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                            <div style={{height:"100%",width:`${Math.min(+(form.instPct||0),100)}%`,background:T.cyan,borderRadius:99}}/>
                          </div>
                          <Hint>≈ {Math.round(+(form.weight||0)*(+(form.instPct||0))/100)} / {form.weight||"?"} tấn đã lắp dựng</Hint>
                        </div>
                      </Field>
                    </Row>
                    {(+form.fabPct>0||+form.instPct>0)&&(
                      <div style={{padding:"10px 14px",background:T.bg,borderRadius:10,border:`1px solid ${T.bdr}`,
                        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontSize:11,color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>Tổng tiến độ hợp đồng</span>
                        <div style={{display:"flex",alignItems:"center",gap:10}}>
                          <div style={{width:100,height:6,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                            <div style={{height:"100%",
                              width:`${Math.min(Math.round(+(form.fabPct||0)*.4++(form.instPct||0)*.6),100)}%`,
                              background:T.green,borderRadius:99}}/>
                          </div>
                          <span style={{fontSize:16,fontWeight:900,color:T.green,fontFamily:"'Barlow Condensed',sans-serif"}}>
                            {Math.min(Math.round(+(form.fabPct||0)*.4++(form.instPct||0)*.6),100)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {wizStep===2&&(
                  <div style={{display:"flex",flexDirection:"column",gap:11}}>
                    <div style={{background:T.gold+"0C",borderRadius:10,padding:"9px 14px",
                      border:`1px solid ${T.gold}25`,fontSize:11,color:T.txt2,fontFamily:"'DM Sans',sans-serif"}}>
                      Nhập chi tiết từng khoản mục — tổng ngân sách tự động tính bên dưới
                    </div>
                    <Row>
                      <Field label="Chi phí cung cấp vật liệu thép (₫)">
                        <Inp k="matCost" t="number" p="0" prefix="₫"/>
                        <Hint>Thép cây, thép hình, thép tấm, bu lông neo, vít...</Hint>
                      </Field>
                      <Field label="Chi phí gia công xưởng (₫)">
                        <Inp k="fabCost" t="number" p="0" prefix="₫"/>
                        <Hint>Nhân công cắt – hàn – khoan – chỉnh tại xưởng</Hint>
                      </Field>
                    </Row>
                    <Row>
                      <Field label="Chi phí lắp dựng tại công trường (₫)">
                        <Inp k="instCost" t="number" p="0" prefix="₫"/>
                        <Hint>Nhân công lắp dựng, cẩu máy, thiết bị hỗ trợ</Hint>
                      </Field>
                      <Field label="Chi phí khác (₫)">
                        <Inp k="othCost" t="number" p="0" prefix="₫"/>
                        <Hint>Vận chuyển, sơn, nghiệm thu, quản lý dự án...</Hint>
                      </Field>
                    </Row>
                    <div style={{background:T.bg,borderRadius:12,padding:"12px 16px",border:`1px solid ${T.bdr}`}}>
                      {[
                        {l:"Vật liệu thép",v:+form.matCost||0,c:T.blue},
                        {l:"Gia công xưởng",v:+form.fabCost||0,c:T.gold},
                        {l:"Lắp dựng CT",v:+form.instCost||0,c:T.green},
                        {l:"Chi phí khác",v:+form.othCost||0,c:T.purple},
                      ].map((it,i)=>(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:7}}>
                          <div style={{width:8,height:8,borderRadius:2,background:it.c,flexShrink:0}}/>
                          <span style={{fontSize:11,color:T.txt2,fontFamily:"'DM Sans',sans-serif",flex:1}}>{it.l}</span>
                          <div style={{width:90,height:4,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                            <div style={{height:"100%",
                              width:totalBudget?`${Math.round(it.v/totalBudget*100)}%`:"0%",
                              background:it.c,borderRadius:99}}/>
                          </div>
                          <span style={{fontSize:10,color:it.c,fontFamily:"'JetBrains Mono',monospace",
                            fontWeight:600,minWidth:55,textAlign:"right"}}>{(it.v/1e9).toFixed(3)}B</span>
                        </div>
                      ))}
                      <div style={{borderTop:`1px solid ${T.bdr}`,paddingTop:9,
                        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontSize:11,fontWeight:600,color:T.txt,fontFamily:"'DM Sans',sans-serif"}}>Tổng ngân sách HĐ</span>
                        <span style={{fontSize:22,fontWeight:900,color:T.gold,fontFamily:"'Barlow Condensed',sans-serif"}}>
                          {(totalBudget/1e9).toFixed(3)} tỷ ₫
                        </span>
                      </div>
                    </div>
                    <Field label="Đã tạm ứng / Đã thanh toán (₫)">
                      <Inp k="paid" t="number" p="0" prefix="₫"/>
                      {+form.paid>0&&totalBudget>0&&(
                        <div style={{marginTop:5}}>
                          <div style={{height:5,background:T.bdr,borderRadius:99,overflow:"hidden"}}>
                            <div style={{height:"100%",width:`${Math.min(+form.paid/totalBudget*100,100)}%`,
                              background:T.green,borderRadius:99}}/>
                          </div>
                          <Hint>Đã giải ngân {(+form.paid/totalBudget*100).toFixed(1)}% tổng ngân sách</Hint>
                        </div>
                      )}
                    </Field>
                  </div>
                )}

                {wizStep===3&&(
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    <Divider label="Mốc tiến độ — tích ✓ nếu đã hoàn thành"/>
                    <div style={{display:"flex",flexDirection:"column",gap:5}}>
                      {[0,1,2,3,4,5].map(i=>(
                        <div key={i} style={{display:"grid",gridTemplateColumns:"22px 1fr 130px",gap:8,alignItems:"center"}}>
                          <div onClick={()=>setForm(x=>({...x,[`ms${i}done`]:!x[`ms${i}done`]}))}
                            style={{width:20,height:20,borderRadius:5,cursor:"pointer",flexShrink:0,
                              background:form[`ms${i}done`]?T.green:"transparent",
                              border:`2px solid ${form[`ms${i}done`]?T.green:T.bdr2}`,
                              display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>
                            {form[`ms${i}done`]&&<span style={{color:T.bg,fontSize:10,fontWeight:900}}>✓</span>}
                          </div>
                          <Inp k={`ms${i}n`} p={`Mốc ${i+1}: tên milestone...`}/>
                          <Inp k={`ms${i}d`} t="date"/>
                        </div>
                      ))}
                    </div>
                    <Divider label="Lịch thanh toán theo đợt"/>
                    <div style={{background:T.bg,borderRadius:10,border:`1px solid ${T.bdr}`,overflow:"hidden"}}>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 150px 128px",
                        background:T.card2,borderBottom:`1px solid ${T.bdr}`}}>
                        {["Tên đợt thanh toán","Giá trị (₫)","Ngày dự kiến"].map(h=>(
                          <div key={h} style={{padding:"7px 10px",fontSize:8,color:T.txt3,
                            textTransform:"uppercase",letterSpacing:1,
                            fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>{h}</div>
                        ))}
                      </div>
                      {[0,1,2,3,4].map(i=>(
                        <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 150px 128px",
                          borderBottom:i<4?`1px solid ${T.bdr}`:"none"}}>
                          <div style={{padding:"5px 8px",borderRight:`1px solid ${T.bdr}`}}>
                            <Inp k={`py${i}s`} p={`Đợt ${i+1}...`}/>
                          </div>
                          <div style={{padding:"5px 8px",borderRight:`1px solid ${T.bdr}`}}>
                            <Inp k={`py${i}a`} t="number" p="0" prefix="₫"/>
                          </div>
                          <div style={{padding:"5px 8px"}}>
                            <Inp k={`py${i}d`} t="date"/>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Divider label="Rủi ro nhận diện ban đầu"/>
                    <div style={{display:"flex",flexDirection:"column",gap:6}}>
                      {[0,1,2].map(i=>(
                        <div key={i} style={{display:"flex",gap:8,alignItems:"center"}}>
                          <span style={{color:T.red,fontSize:13,flexShrink:0}}>▸</span>
                          <Inp k={`risk${i}`} p={`Rủi ro ${i+1}: VD biến động giá thép, chậm mặt bằng...`}/>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {wizStep===4&&(
                  <div style={{display:"flex",flexDirection:"column",gap:11}}>
                    <Row>
                      <Field label="Giai đoạn PMI hiện tại *">
                        <Sel k="phase" opts={PHASES.map(p=>({v:p.id,l:`${p.icon} ${p.label}`}))}/>
                      </Field>
                      <Field label="Tags phân loại (phân cách dấu phẩy)">
                        <Inp k="tags" p="Ưu tiên cao, Biến động giá, Rủi ro..."/>
                      </Field>
                    </Row>
                    <Row>
                      <Field label="SPI – Schedule Performance Index">
                        <Inp k="spi" t="number" p="1.0"/>
                        <Hint>Trên 1.0 = đúng tiến độ · Dưới 1.0 = chậm tiến độ</Hint>
                      </Field>
                      <Field label="CPI – Cost Performance Index">
                        <Inp k="cpi" t="number" p="1.0"/>
                        <Hint>Trên 1.0 = trong ngân sách · Dưới 1.0 = vượt chi phí</Hint>
                      </Field>
                    </Row>
                    <Field label="Ghi chú / Điều kiện kỹ thuật đặc biệt">
                      <textarea value={form.note||""} placeholder="Điều kiện thi công, yêu cầu đặc biệt..."
                        onChange={e=>setForm(x=>({...x,note:e.target.value}))} rows={2}
                        style={{width:"100%",background:T.bg,border:`1px solid ${T.bdr}`,borderRadius:8,
                          padding:"8px 12px",color:T.txt,fontSize:12,outline:"none",
                          fontFamily:"'DM Sans',sans-serif",resize:"vertical",boxSizing:"border-box"}}/>
                    </Field>
                    <div style={{background:T.bg,borderRadius:12,padding:14,border:`1px solid ${T.gold}30`}}>
                      <div style={{fontSize:8,color:T.gold,marginBottom:10,fontFamily:"'DM Sans',sans-serif",
                        fontWeight:700,textTransform:"uppercase",letterSpacing:2}}>Xác nhận thông tin hợp đồng</div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"7px 14px"}}>
                        {[
                          {l:"Mã HĐ",v:form.code||"—",mono:true},
                          {l:"Chủ đầu tư",v:form.client||"—"},
                          {l:"Địa điểm",v:form.location||"—"},
                          {l:"Loại KCT",v:(form.type||"").replace(/^CC\+GC\+LĐ /,""),small:true},
                          {l:"Mác thép",v:form.steelGrade||"—",mono:true},
                          {l:"Thời gian",v:form.start&&form.end?`${form.start} → ${form.end}`:"—",small:true},
                          {l:"Tổng KL",v:form.weight?form.weight+" T":"—",mono:true},
                          {l:"Tổng NS",v:totalBudget?(totalBudget/1e9).toFixed(3)+" tỷ":"—",accent:true},
                          {l:"Giai đoạn",v:PHASE_MAP[form.phase]?.label||"—"},
                          {l:"Phạm vi CV",v:(form.scope||[]).length+" khoản"},
                          {l:"Milestones",v:[0,1,2,3,4,5].filter(i=>form[`ms${i}n`]&&form[`ms${i}d`]).length+" mốc"},
                          {l:"Đợt TT",v:[0,1,2,3,4].filter(i=>+form[`py${i}a`]>0).length+" đợt"},
                        ].map((r,i)=>(
                          <div key={i}>
                            <div style={{fontSize:8,color:T.txt3,fontFamily:"'DM Sans',sans-serif",
                              textTransform:"uppercase",letterSpacing:1,marginBottom:1}}>{r.l}</div>
                            <div style={{fontSize:r.small?10:11,color:r.accent?T.gold:T.txt,
                              fontFamily:r.mono||r.accent?"'JetBrains Mono',monospace":"'DM Sans',sans-serif",
                              fontWeight:r.accent?700:500,lineHeight:1.3}}>{r.v}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div style={{padding:"12px 28px",borderTop:`1px solid ${T.bdr}`,
                display:"flex",gap:10,alignItems:"center",flexShrink:0,background:T.card2}}>
                {wizStep>0&&(
                  <button onClick={()=>setWizStep(s=>s-1)} style={{background:"transparent",
                    border:`1px solid ${T.bdr}`,borderRadius:8,padding:"9px 18px",
                    color:T.txt2,cursor:"pointer",fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>← Quay lại</button>
                )}
                <div style={{flex:1}}>
                  <div style={{fontSize:9,color:T.txt3,fontFamily:"'DM Sans',sans-serif"}}>
                    Bước {wizStep+1} / {steps.length}
                  </div>
                </div>
                {wizStep<steps.length-1?(
                  <button onClick={()=>setWizStep(s=>s+1)} style={{background:T.gold,border:"none",
                    borderRadius:9,padding:"10px 22px",color:T.bg,fontWeight:700,cursor:"pointer",
                    fontSize:13,fontFamily:"'DM Sans',sans-serif"}}>Tiếp theo →</button>
                ):(
                  <button onClick={saveContract} style={{background:T.green,border:"none",
                    borderRadius:9,padding:"10px 22px",color:"#fff",fontWeight:700,cursor:"pointer",
                    fontSize:13,fontFamily:"'DM Sans',sans-serif",boxShadow:`0 0 20px ${T.green}40`}}>
                    ✓ Lưu hợp đồng
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
