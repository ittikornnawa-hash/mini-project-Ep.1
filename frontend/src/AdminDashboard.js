import React, { useState, useEffect, useCallback, useMemo } from 'react';

// ==========================================
// 1. CONFIGURATION
// ==========================================
const API_URL = 'http://localhost:8081';
const LOGO_URL = "https://huso.psu.ac.th/th/wp-content/uploads/2023/04/PSU_Logo_text_Eng_Color_2.png";

// ==========================================
// 2. STYLES (Refactored for Clean Layout)
// ==========================================
const styles = `
  :root {
    /* Theme Colors */
    --bg-body: #f8fafc;
    --bg-card: #ffffff;
    --bg-sidebar: #0f172a;
    
    /* Text Colors */
    --text-primary: #1e293b;
    --text-secondary: #64748b;
    --text-muted: #94a3b8;
    
    /* Borders & Shadows */
    --border-color: #e2e8f0;
    --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
    
    /* Brand Colors */
    --color-primary: #3b82f6;
    --color-success: #10b981;
    --color-warning: #f59e0b;
    --color-danger: #ef4444;
    --color-purple: #8b5cf6;
    
    /* Dimensions */
    --sidebar-width: 260px;
    --header-height: 80px;
    --radius-md: 12px;
    --radius-lg: 16px;
  }

  [data-theme="dark"] {
    --bg-body: #0f172a;
    --bg-card: #1e293b;
    --bg-sidebar: #020617;
    --text-primary: #f1f5f9;
    --text-secondary: #94a3b8;
    --text-muted: #475569;
    --border-color: #334155;
    --shadow-sm: none;
    --shadow-md: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
  }

  * { box-sizing: border-box; }
  body { font-family: 'Inter', 'Sarabun', sans-serif; background: var(--bg-body); color: var(--text-primary); margin: 0; transition: background 0.3s ease; }

  /* --- LAYOUT CONTAINERS --- */
  .app-container { display: flex; min-height: 100vh; }
  
  .sidebar {
    width: var(--sidebar-width);
    background: var(--bg-sidebar);
    color: white;
    padding: 24px;
    display: flex;
    flex-direction: column;
    position: sticky;
    top: 0;
    height: 100vh;
    flex-shrink: 0;
    z-index: 50;
  }

  .main-content {
    flex: 1;
    padding: 32px 40px;
    overflow-y: auto;
    max-height: 100vh;
  }

  /* --- COMPONENTS: SIDEBAR --- */
  .logo-wrapper { display: flex; justify-content: center; margin-bottom: 48px; padding: 12px 0; }
  .logo-img { height: 32px; width: auto; object-fit: contain; filter: brightness(0) invert(1) opacity(0.9); transition: transform 0.3s; }
  .logo-img:hover { transform: scale(1.05); opacity: 1; }

  .nav-menu { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .nav-item {
    display: flex; align-items: center; gap: 12px;
    padding: 12px 16px;
    border-radius: var(--radius-md);
    color: #94a3b8;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }
  .nav-item:hover { background: rgba(255, 255, 255, 0.05); color: white; }
  .nav-item.active { background: linear-gradient(135deg, var(--color-primary), #2563eb); color: white; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3); }

  /* --- COMPONENTS: HEADER --- */
  .header-bar {
    height: var(--header-height);
    display: flex; justify-content: space-between; align-items: center;
    margin-bottom: 20px;
  }
  .page-info h1 { font-size: 1.75rem; font-weight: 800; margin: 0 0 4px 0; color: var(--text-primary); letter-spacing: -0.5px; }
  .page-info p { margin: 0; color: var(--text-secondary); font-size: 0.95rem; }

  .action-bar { display: flex; gap: 16px; align-items: center; }
  
  .search-input-wrapper { position: relative; width: 280px; }
  .search-input {
    width: 100%;
    padding: 10px 16px 10px 44px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    color: var(--text-primary);
    font-size: 0.95rem;
    outline: none;
    transition: all 0.2s;
    box-shadow: var(--shadow-sm);
  }
  .search-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15); }
  .search-icon-pos { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-secondary); pointer-events: none; }

  .tool-btn {
    width: 42px; height: 42px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    color: var(--text-secondary);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: var(--shadow-sm);
  }
  .tool-btn:hover { background: var(--bg-body); color: var(--color-primary); transform: translateY(-2px); }
  .tool-btn.danger:hover { color: var(--color-danger); }

  /* --- COMPONENTS: CARDS --- */
  .grid-kpi { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; margin-bottom: 32px; }
  
  .card-base {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
    transition: transform 0.3s ease, box-shadow 0.3s ease;
    overflow: hidden;
  }
  .card-base:hover { transform: translateY(-4px); box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.1); border-color: #cbd5e1; }

  .kpi-inner { padding: 24px; display: flex; justify-content: space-between; align-items: flex-start; position: relative; }
  .kpi-stripe { position: absolute; top: 0; left: 0; bottom: 0; width: 4px; }
  
  .kpi-title { font-size: 0.875rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
  .kpi-stat { font-size: 2rem; font-weight: 800; color: var(--text-primary); line-height: 1.1; }
  .kpi-sub { font-size: 0.8rem; font-weight: 600; margin-top: 8px; display: flex; align-items: center; gap: 4px; }
  
  .kpi-icon-box {
    width: 52px; height: 52px;
    border-radius: var(--radius-md);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.5rem;
  }

  /* --- COMPONENTS: CHARTS --- */
  .grid-charts-row1 { display: grid; grid-template-columns: 1.2fr 0.8fr 1fr; gap: 24px; margin-bottom: 24px; }
  .grid-charts-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }

  .chart-container { padding: 24px; height: 100%; display: flex; flex-direction: column; min-height: 380px; }
  .chart-head { display: flex; align-items: center; gap: 10px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid var(--border-color); }
  .chart-head h3 { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
  .chart-content { flex: 1; display: flex; align-items: center; justify-content: center; width: 100%; position: relative; }

  /* --- UTILS --- */
  .text-center { text-align: center; }
  .loading-box { padding: 60px; color: var(--text-muted); font-style: italic; }
  .error-banner { 
    background: #fef2f2; border: 1px solid #fee2e2; color: #ef4444; 
    padding: 16px 20px; border-radius: var(--radius-md); margin-bottom: 24px; 
    display: flex; align-items: center; justify-content: space-between; 
  }
  .link-btn { background: none; border: none; color: inherit; text-decoration: underline; font-weight: 600; cursor: pointer; }
  
  .skeleton { background: linear-gradient(90deg, var(--border-color) 25%, var(--bg-card) 50%, var(--border-color) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: var(--radius-md); }
  @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* Responsive */
  @media (max-width: 1400px) {
    .grid-charts-row1 { grid-template-columns: 1fr 1fr; }
    .grid-charts-row1 > *:last-child { grid-column: span 2; }
  }
  @media (max-width: 1024px) {
    .sidebar { display: none; }
    .grid-kpi { grid-template-columns: 1fr 1fr; }
    .grid-charts-row1, .grid-charts-row2 { grid-template-columns: 1fr; }
    .grid-charts-row1 > *:last-child { grid-column: span 1; }
  }
  @media (max-width: 640px) {
    .grid-kpi { grid-template-columns: 1fr; }
    .header-bar { flex-direction: column; height: auto; align-items: flex-start; gap: 16px; }
    .action-bar { width: 100%; flex-wrap: wrap; }
    .search-input-wrapper { width: 100%; }
  }
`;

// ==========================================
// 3. ASSETS & ICONS
// ==========================================
const Icon = ({ path, className = "", size = 24, color = "currentColor" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ width: size, height: size }}>
    {path}
  </svg>
);

const Icons = {
  Box: <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />,
  CheckCircle: <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3" />,
  AlertTriangle: <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01" />,
  XOctagon: <path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2zM15 9l-6 6M9 9l6 6" />,
  PieChart: <path d="M21.21 15.89A10 10 0 1 1 8 2.83M22 12A10 10 0 0 0 12 2v10z" />,
  BarChart2: <path d="M18 20V10M12 20V4M6 20v14" />,
  Tag: <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" />,
  RefreshCw: <g><path d="M23 4v6h-6M1 20v-6h6" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></g>,
  Moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  Sun: <g><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></g>,
  Search: <g><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></g>,
  LogOut: <g><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></g>,
  Settings: <g><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></g>,
  TrendingUp: <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />,
  MapPin: <g><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></g>,
  Calendar: <g><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></g>
};

// ==========================================
// 4. SUB-COMPONENTS
// ==========================================

const CountUp = ({ end, duration = 1000, prefix = "" }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end); clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [end, duration]);
  return <>{prefix}{count.toLocaleString()}</>;
};

const KpiCard = ({ title, value, iconPath, color, subValue }) => (
  <div className="card-base">
    <div className="kpi-stripe" style={{ background: color }}></div>
    <div className="kpi-inner">
      <div>
        <div className="kpi-title">{title}</div>
        <div className="kpi-stat"><CountUp end={parseInt(value.replace(/,/g, ''))} prefix={subValue ? '' : ''} /></div>
        {subValue && <div className="kpi-sub" style={{ color: color }}><Icon path={Icons.TrendingUp} size={16} color={color} /> {subValue}</div>}
      </div>
      <div className="kpi-icon-box" style={{ backgroundColor: `${color}15` }}>
        <Icon path={iconPath} size={28} color={color} />
      </div>
    </div>
  </div>
);

const ChartPanel = ({ title, icon, color, children }) => (
  <div className="card-base chart-container">
    <div className="chart-head">
      <Icon path={icon} color={color} size={22} />
      <h3>{title}</h3>
    </div>
    <div className="chart-content">
      {children}
    </div>
  </div>
);

// --- CHART VISUALIZATIONS ---

const VerticalBarChart = ({ data }) => {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '240px', width: '100%', padding: '0 10px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', height: '100%', justifyContent: 'flex-end', gap: '10px' }}>
          <div style={{
            height: `${(d.value / max) * 100}%`, width: '40%', maxWidth: '40px', minWidth: '20px',
            background: d.color, borderRadius: '6px 6px 0 0',
            transition: 'height 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)', minHeight: '4px', position: 'relative',
            opacity: 0.85
          }}>
             {d.value > 0 && <div style={{position:'absolute', top:'-25px', left:'50%', transform:'translateX(-50%)', fontSize:'0.75rem', fontWeight:'700', color:'var(--text-secondary)'}}>{d.value}</div>}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textAlign: 'center' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
};

const HorizontalBarChart = ({ data }) => {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', padding: '0 5px' }}>
      {data.length > 0 ? data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
            <span style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{width:'20px', height:'20px', background:`${d.color}20`, color:d.color, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.7rem'}}>{i+1}</span>
              {d.label}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>{d.value}</span>
          </div>
          <div style={{ height: '8px', width: '100%', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(d.value / max) * 100}%`, background: d.color, borderRadius: '4px', transition: 'width 1s ease' }}></div>
          </div>
        </div>
      )) : <div className="text-center" style={{color:'var(--text-muted)'}}>ไม่มีข้อมูล</div>}
    </div>
  );
};

const DoughnutChart = ({ data }) => {
  const total = data.reduce((a, b) => a + b.value, 0);
  let cumulative = 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <div style={{ position: 'relative', width: '180px', height: '180px' }}>
        <svg viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
          {total === 0 ? (
            <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="var(--border-color)" strokeWidth="4" />
          ) : data.map((d, i) => {
            if (d.value === 0) return null;
            const percent = (d.value / total) * 100;
            const dashArray = `${percent} ${100 - percent}`;
            const offset = 100 - cumulative;
            cumulative += percent;
            return <circle key={i} cx="18" cy="18" r="15.915" fill="transparent" stroke={d.color} strokeWidth="4" strokeDasharray={dashArray} strokeDashoffset={offset} strokeLinecap="round" />;
          })}
        </svg>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)' }}>{total}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '24px', width: '100%' }}>
        {data.slice(0, 6).map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: d.color }}></div>
            <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.label}</span>
            <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 5. MAIN LOGIC & COMPONENT
// ==========================================
export default function DashboardPage() {
  // States
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState('light');
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Auth States
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Helpers
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      localStorage.setItem('token', data.token);
      setToken(data.token);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setAssets([]);
  };

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/assets`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) { handleLogout(); throw new Error("Session expired."); }
        throw new Error(`Server Error: ${res.status}`);
      }
      const data = await res.json();
      if (Array.isArray(data)) { setAssets(data); setFilteredAssets(data); }
    } catch (err) {
      console.error(err);
      setError(err.message.includes('Failed to fetch') ? "เชื่อมต่อ Server ไม่ได้" : err.message);
    } finally {
      setTimeout(() => setLoading(false), 500);
    }
  }, [token]);

  useEffect(() => { if (token) fetchData(); }, [token, fetchData]);

  useEffect(() => {
    const lower = searchTerm.toLowerCase();
    const filtered = assets.filter(a => 
      (a.name && a.name.toLowerCase().includes(lower)) ||
      (a.asset_code && a.asset_code.toLowerCase().includes(lower)) ||
      (a.type_name && a.type_name.toLowerCase().includes(lower)) ||
      (a.brand_name && a.brand_name.toLowerCase().includes(lower))
    );
    setFilteredAssets(filtered);
  }, [searchTerm, assets]);

  // Calculations
  const { kpi, charts } = useMemo(() => {
    const today = new Date();
    const res = { total: 0, good: 0, warning: 0, expired: 0, value: 0 };
    const catCount = {}, brandCount = {}, locCount = {}, yearCount = {};

    filteredAssets.forEach(a => {
      res.total++;
      res.value += Number(a.price) || 0;
      let days = null;
      if (a.expire_date) days = Math.ceil((new Date(a.expire_date) - today) / (86400000));
      
      if (days !== null && days < 0) res.expired++;
      else if (days !== null && days <= 90) res.warning++;
      else res.good++;

      const cat = a.type_name || 'อื่นๆ'; catCount[cat] = (catCount[cat] || 0) + 1;
      const brand = a.brand_name || 'อื่นๆ'; brandCount[brand] = (brandCount[brand] || 0) + 1;
      const loc = a.location_name || 'ไม่ระบุ'; locCount[loc] = (locCount[loc] || 0) + 1;
      if (a.purchase_date) { const y = new Date(a.purchase_date).getFullYear(); yearCount[y] = (yearCount[y] || 0) + 1; }
    });

    const sortVal = (obj) => Object.keys(obj).map(k => ({ label: k, value: obj[k] })).sort((a,b) => b.value - a.value);
    
    return {
      kpi: res,
      charts: {
        pie: sortVal(catCount).map((d, i) => ({ ...d, color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][i%5] })),
        bar: [
          { label: 'ปกติ', value: res.good, color: '#10b981' },
          { label: 'ใกล้หมด', value: res.warning, color: '#f59e0b' },
          { label: 'หมดอายุ', value: res.expired, color: '#ef4444' }
        ],
        brands: sortVal(brandCount).slice(0, 5).map((d) => ({ ...d, color: '#6366f1' })),
        locations: sortVal(locCount).slice(0, 5).map((d) => ({ ...d, color: '#f59e0b' })),
        years: Object.keys(yearCount).sort().map(y => ({ label: y, value: yearCount[y], color: '#3b82f6' }))
      }
    };
  }, [filteredAssets]);

  // --- RENDERING ---

  if (!token) {
    return (
      <div className="login-container">
        <style>{styles}</style>
        <div className="login-card">
          <div style={{display:'flex', justifyContent:'center', marginBottom:'24px'}}>
             <div style={{width:'64px', height:'64px', background:'linear-gradient(135deg, #3b82f6, #2563eb)', borderRadius:'16px', display:'flex', alignItems:'center', justifyContent:'center', color:'white', boxShadow:'0 10px 25px -5px rgba(59, 130, 246, 0.5)'}}>
               <Icon path={Icons.Box} size={32} color="white" />
             </div>
          </div>
          <h2 className="login-title">Asset Admin</h2>
          <p className="login-subtitle">ระบบจัดการครุภัณฑ์ Inventory DB2</p>
          {loginError && <div className="error-msg">{loginError}</div>}
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" type="text" value={username} onChange={e => setUsername(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Logging in...' : 'Sign In'}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout" data-theme={theme}>
      <style>{styles}</style>
     

      {/* Main Content */}
      <main className="main-content">
        <header className="header-bar">
          <div className="page-info">
            <h1>Overview</h1>
            <p>สรุปข้อมูลสถานะครุภัณฑ์ทั้งหมด</p>
          </div>
          <div className="action-bar">
            <div className="search-input-wrapper">
              <Icon path={Icons.Search} className="search-icon-pos" size={18} />
              <input 
                type="text" 
                className="search-input" 
                placeholder="ค้นหา..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="tool-btn" onClick={toggleTheme}><Icon path={theme === 'light' ? Icons.Moon : Icons.Sun} size={20} /></button>
            <button className="tool-btn" onClick={fetchData}><Icon path={Icons.RefreshCw} className={loading ? 'animate-spin' : ''} size={20} /></button>
            <button className="tool-btn danger" onClick={handleLogout}><Icon path={Icons.LogOut} size={20} /></button>
          </div>
        </header>

        {error && (
          <div className="error-banner">
            <div style={{display:'flex', alignItems:'center', gap:'12px'}}>
              <Icon path={Icons.AlertTriangle} /> <span>{error}</span>
            </div>
            <button className="link-btn" onClick={fetchData}>ลองใหม่</button>
          </div>
        )}

        {loading && !error ? (
          <div className="loading-box text-center">กำลังโหลดข้อมูล...</div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid-kpi">
              <KpiCard title="ทั้งหมด" value={kpi.total.toString()} subValue={`฿${kpi.value.toLocaleString()}`} iconPath={Icons.Box} color="#3b82f6" />
              <KpiCard title="ปกติ" value={kpi.good.toString()} iconPath={Icons.CheckCircle} color="#10b981" />
              <KpiCard title="ตรวจสอบ" value={kpi.warning.toString()} iconPath={Icons.AlertTriangle} color="#f59e0b" />
              <KpiCard title="หมดอายุ" value={kpi.expired.toString()} iconPath={Icons.XOctagon} color="#ef4444" />
            </div>

            {/* Row 1 Charts */}
            <div className="grid-charts-row1">
              <ChartPanel title="สถานะการใช้งาน" icon={Icons.BarChart2} color="var(--color-primary)">
                <VerticalBarChart data={charts.bar} />
              </ChartPanel>
              <ChartPanel title="สัดส่วนหมวดหมู่" icon={Icons.PieChart} color="var(--color-purple)">
                <DoughnutChart data={charts.pie} />
              </ChartPanel>
              <ChartPanel title="แบรนด์ยอดนิยม" icon={Icons.Tag} color="var(--color-warning)">
                <HorizontalBarChart data={charts.brands} />
              </ChartPanel>
            </div>

            {/* Row 2 Charts */}
            <div className="grid-charts-row2">
              <ChartPanel title="สถานที่ตั้ง (Top 5)" icon={Icons.MapPin} color="#6366f1">
                <HorizontalBarChart data={charts.locations} />
              </ChartPanel>
             
            </div>
          </>
        )}
      </main>
    </div>
  );
}