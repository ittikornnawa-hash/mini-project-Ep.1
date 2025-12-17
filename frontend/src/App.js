import React, { useState, useEffect, useCallback, useMemo, createContext, useContext, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';

// --- IMPORTS: เรียกใช้ไฟล์เดิมของคุณ ---
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';
import DashboardPage from './DashboardPage';
import AdminDashboard from './AdminDashboard'; 
import { BrandManagementPage, TypeManagementPage } from './LocationManagementPage'; 
import { AuthProvider, useAuth } from './AuthContext'; 

// ==========================================
// 1. CONFIGURATION
// ==========================================
const API_URL = 'http://localhost:8081'; // URL API
const LOGO_URL = "https://huso.psu.ac.th/th/wp-content/uploads/2023/04/PSU_Logo_text_Eng_Color_2.png";

// [REAL API SERVICE] เชื่อมต่อ SQL ผ่าน API (ลบ Mock ทิ้งแล้ว)
const apiService = {
  fetchLocations: async () => {
    try {
      const response = await fetch(`${API_URL}/api/locations`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error("Error fetching locations from SQL:", error);
      return [];
    }
  },
  fetchAssets: async () => {
    try {
      const response = await fetch(`${API_URL}/api/assets`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error("Error fetching assets from SQL:", error);
      return [];
    }
  }
};

// ==========================================
// 2. ICONS & STYLES (คงเดิมตามที่คุณส่งมา)
// ==========================================
const Icons = {
  List: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  Map: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>,
  Tag: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  Box: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  PieChart: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>,
  Settings: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  LogOut: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  X: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
};

const appStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&display=swap');
  @import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css');
  :root { --sidebar-bg: #0f172a; --sidebar-text: #cbd5e1; --active-bg: #3b82f6; --header-bg: #ffffff; --bg-content: #f1f5f9; --text-main: #334155; --border-color: #e2e8f0; --color-primary: #3b82f6; --color-success: #10b981; --color-warning: #f59e0b; --color-danger: #ef4444; }
  body { font-family: 'Sarabun', sans-serif; margin: 0; background-color: var(--bg-content); color: var(--text-main); }
  .app-container { display: grid; grid-template-columns: 280px 1fr; min-height: 100vh; }
  .sidebar { background-color: var(--sidebar-bg); color: var(--sidebar-text); display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; box-shadow: 4px 0 15px rgba(0,0,0,0.05); z-index: 50; }
  .sidebar-brand { height: 140px; display: flex; align-items: center; justify-content: center; background-color: #020617; border-bottom: 1px solid rgba(255,255,255,0.08); padding: 10px; }
  .sidebar-logo-img { width: 150px; max-width: 100%; height: auto; opacity: 1; transition: transform 0.3s ease; }
  .sidebar-logo-img:hover { transform: scale(1.05); }
  .nav-menu { list-style: none; padding: 20px 15px; margin: 0; flex-grow: 1; overflow-y: auto; }
  .nav-item a { display: flex; align-items: center; gap: 14px; padding: 14px 20px; color: var(--sidebar-text); text-decoration: none; border-radius: 8px; transition: all 0.2s ease; font-weight: 500; margin-bottom: 8px; font-size: 1rem; }
  .nav-item a:hover { background-color: rgba(255,255,255,0.08); color: #fff; transform: translateX(5px); }
  .nav-item a.active { background-color: var(--active-bg); color: #fff; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3); }
  .nav-item i { width: 24px; text-align: center; font-size: 1.1rem; }
  .main-content { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
  .top-header { height: 70px; background-color: var(--header-bg); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; padding: 0 40px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); flex-shrink: 0; }
  .header-title { font-size: 1.15rem; font-weight: 600; color: #1e293b; letter-spacing: 0.5px; }
  .user-profile { display: flex; align-items: center; gap: 15px; padding: 6px 15px; background-color: #f8fafc; border-radius: 30px; border: 1px solid #e2e8f0; transition: all 0.2s; }
  .user-profile:hover { border-color: #cbd5e1; background-color: #f1f5f9; }
  .avatar { width: 36px; height: 36px; background-color: #3b82f6; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1rem; box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3); }
  .user-info { display: flex; flex-direction: column; line-height: 1.2; margin-right: 5px; }
  .user-name { display: block; font-weight: 600; font-size: 0.9rem; color: #0f172a; }
  .user-role { display: block; font-size: 0.75rem; color: #64748b; text-transform: uppercase; }
  .logout-btn { margin-left: 8px; background: white; border: 1px solid #fee2e2; color: #ef4444; cursor: pointer; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
  .logout-btn:hover { background-color: #ef4444; color: white; transform: rotate(90deg); }
  .content-area { flex-grow: 1; overflow-y: auto; padding: 0; }
  
  /* Map Styles */
  .map-card { background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); padding: 0; height: 700px; display: flex; flex-direction: column; margin-bottom: 32px; border: 1px solid #e2e8f0; position: relative; overflow: hidden; }
  .leaflet-container { width: 100%; height: 100%; z-index: 10; font-family: 'Sarabun', sans-serif; }
  .leaflet-popup-content-wrapper { border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
  .leaflet-popup-content { margin: 12px; }
  .map-sidebar { position: absolute; top: 0; right: 0; bottom: 0; width: 320px; background: white; border-left: 1px solid #e2e8f0; padding: 24px; box-shadow: -4px 0 15px rgba(0,0,0,0.05); z-index: 40; transform: translateX(100%); transition: transform 0.3s ease; overflow-y: auto; }
  .map-sidebar.open { transform: translateX(0); }
  .detail-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; }
  .close-detail { background: none; border: none; font-size: 1.2rem; cursor: pointer; color: #94a3b8; padding: 4px; }
  .close-detail:hover { color: #ef4444; }
  .detail-list-item { padding: 12px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; }
  .detail-list-item:last-child { border-bottom: none; }
  .grid-kpi { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; margin-bottom: 32px; }
  .card-kpi { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); position: relative; overflow: hidden; }
  .kpi-stripe { position: absolute; left: 0; top: 0; bottom: 0; width: 6px; }
  .kpi-val { font-size: 2.2rem; font-weight: 800; margin: 8px 0; }
  .kpi-label { color: #64748b; font-size: 0.9rem; font-weight: 600; }
  .chart-card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
  .filter-pill { padding: 6px 12px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; font-size: 0.85rem; font-weight: 600; color: #334155; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.05); transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
  .filter-pill:hover { background: #f1f5f9; }
  .filter-pill.active { background: var(--color-primary); color: white; border-color: var(--color-primary); }
  .badge { padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; display: inline-block; }
  .badge-success { background: #dcfce7; color: #166534; }
  .badge-warning { background: #fef9c3; color: #854d0e; }
  .badge-danger { background: #fee2e2; color: #991b1b; }
`;

// ==========================================
// 3. MAP COMPONENTS (Helper UI)
// ==========================================
const KpiBox = ({ label, value, color }) => (
  <div className="card-kpi"><div className="kpi-stripe" style={{ background: color }}></div><div className="kpi-label">{label}</div><div className="kpi-val" style={{ color }}>{value}</div></div>
);

const ChartBar = ({ label, value, max, color }) => (
  <div style={{ marginBottom: '12px' }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '4px', fontWeight: '600', color: '#475569' }}><span>{label}</span><span>{value}</span></div><div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '4px' }}><div style={{ width: `${(value / max) * 100}%`, height: '100%', background: color, borderRadius: '4px', transition: 'width 0.5s' }}></div></div></div>
);

// [LEAFLET MAP] - Satellite View + Cleanup
const LeafletMap = ({ pins, filter, onSelect, selectedId }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  // Load Leaflet Scripts Logic (with safety check)
  useEffect(() => {
    // Check if scripts already exist
    if (!document.querySelector('link[href*="leaflet.css"]')) {
        const link = document.createElement('link'); 
        link.rel = 'stylesheet'; 
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; 
        document.head.appendChild(link);
    }
    
    // Function to ensure map initializes only after L is ready
    const tryInitMap = () => {
        if (window.L && mapContainerRef.current && !mapInstanceRef.current) {
            initMap();
        }
    };

    if (!window.L) {
        const script = document.createElement('script'); 
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; 
        script.async = true; 
        script.onload = tryInitMap;
        document.body.appendChild(script);
    } else {
        tryInitMap();
    }

    // Cleanup on unmount to prevent "Script error"
    return () => {
        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
            mapInstanceRef.current = null;
        }
    };
  }, []); // Empty dependency to run once

  const initMap = () => {
    if (!mapContainerRef.current) return;
    
    const map = window.L.map(mapContainerRef.current).setView([7.0084, 100.4983], 16);
    
    // [Esri Satellite Layer]
    window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { 
      attribution: 'Tiles &copy; Esri', maxZoom: 19 
    }).addTo(map);
    
    // [Labels Overlay]
    window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { 
       maxZoom: 19 
    }).addTo(map);

    mapInstanceRef.current = map;
    // Initial marker render
    updateMarkers(map, pins, filter, selectedId);
  };

  // Helper to update markers
  const updateMarkers = (map, currentPins, currentFilter, currentSelectedId) => {
    if (!map || !window.L) return;
    
    // Clear old markers
    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    const filtered = currentPins.filter(p => currentFilter === 'all' || p.pinStatus === currentFilter);
    filtered.forEach(loc => {
      const latLng = loc.latLng;
      if (!latLng) return;

      const color = loc.pinStatus === 'expired' ? '#ef4444' : loc.pinStatus === 'warning' ? '#f59e0b' : '#10b981';
      const marker = window.L.circleMarker(latLng, { 
        color: 'white', fillColor: color, fillOpacity: 0.9, weight: 2, radius: currentSelectedId === loc.name ? 12 : 8 
      }).addTo(map);

      marker.bindTooltip(
        `<div style="text-align:center"><b>${loc.name}</b><br/><span style="font-size:10px">${loc.total} items</span></div>`, 
        { direction: 'top', offset: [0, -10] }
      );
      marker.on('click', () => { 
          onSelect(loc); 
          map.flyTo(latLng, 18, { duration: 1 }); 
      });
      markersRef.current.push(marker);
    });
  };

  // Effect to update markers when data changes
  useEffect(() => {
    if (mapInstanceRef.current) {
        updateMarkers(mapInstanceRef.current, pins, filter, selectedId);
    }
  }, [pins, filter, selectedId]);

  return <div ref={mapContainerRef} style={{ width: '100%', height: '100%', zIndex: 0 }} />;
};

// [DASHBOARD MAP] - Fetch SQL Data (Locations & Assets)
const DashboardMap = () => {
  const [assets, setAssets] = useState([]);
  const [locationCoords, setLocationCoords] = useState({});
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { 
        const token = localStorage.getItem('token');
        
        // 1. Fetch Assets (API)
        const assetRes = await fetch(`${API_URL}/api/assets`, { headers: { 'Authorization': `Bearer ${token}` } });
        const assetData = await assetRes.json();
        if (Array.isArray(assetData)) setAssets(assetData); 
        
        // 2. Fetch Locations (API - SQL)
        const locRes = await fetch(`${API_URL}/api/locations`, { headers: { 'Authorization': `Bearer ${token}` } });
        const locData = await locRes.json();
        
        if (Array.isArray(locData)) {
            // Map location_name to [lat, lng]
            const locMap = locData.reduce((acc, curr) => {
                if (curr.location_name && curr.latitude && curr.longitude) {
                    acc[curr.location_name] = [parseFloat(curr.latitude), parseFloat(curr.longitude)];
                }
                return acc;
            }, {});
            setLocationCoords(locMap);
        }
    } catch (err) { console.error("Error fetching map data:", err); } finally { setLoading(false); }
  }, []);
  
  useEffect(() => { fetchData(); }, [fetchData]);

  const { kpi, locationPins, brandStats, searchOptions } = useMemo(() => {
    const res = { total: 0, good: 0, warning: 0, expired: 0 };
    const locMap = {};
    const brandCount = {};
    
    assets.forEach(a => {
      res.total++;
      let status = 'good';
      if (a.status === 'Expired') status = 'expired';
      else if (a.status === 'Warning' || a.status === 'Near Expiry') status = 'warning';
      
      const locName = a.location_name || 'ไม่ระบุ';
      if (!locMap[locName]) { locMap[locName] = { name: locName, total: 0, expired: 0, warning: 0, good: 0, items: [] }; }
      const loc = locMap[locName]; 
      loc.total++; 
      if(status === 'expired') loc.expired++;
      else if(status === 'warning') loc.warning++;
      else loc.good++;
      
      loc.items.push(a);

      const brand = a.brand_name || 'Others';
      brandCount[brand] = (brandCount[brand] || 0) + 1;
    });
    
    // ** สำคัญ ** กรองเฉพาะตึกที่มีพิกัดจาก Database (SQL)
    const pins = Object.values(locMap)
      .filter(l => locationCoords[l.name]) 
      .map(l => { 
        let pinStatus = 'good'; 
        if (l.expired > 0) pinStatus = 'expired'; 
        else if (l.warning > 0) pinStatus = 'warning'; 
        // แนบพิกัดจริง
        return { ...l, pinStatus, latLng: locationCoords[l.name] }; 
      });

    const brands = Object.entries(brandCount).map(([k, v]) => ({ label: k, value: v })).sort((a, b) => b.value - a.value).slice(0, 5);
    return { kpi: res, locationPins: pins, brandStats: brands, searchOptions: Object.keys(locMap) };
  }, [assets, locationCoords]);

  const handleSelectLocation = (loc) => { setSelectedLocation(loc); };
  const handleSearch = (e) => { const found = locationPins.find(l => l.name === e.target.value); if(found) setSelectedLocation(found); };

  const kpiTotal = useMemo(() => {
    let t=0, g=0, w=0, e=0;
    locationPins.forEach(l => { t+=l.total; g+=l.good; w+=l.warning; e+=l.expired; });
    return { total: t, good: g, warning: w, expired: e };
  }, [locationPins]);

  return (
    <div style={{position:'relative', height:'100%', overflow:'hidden', padding: '24px'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px'}}>
        <div><h1 style={{fontSize:'1.8rem', fontWeight:'800', margin:0, color:'#1e293b'}}>Asset Map Dashboard</h1><p style={{margin:'4px 0 0', color:'#64748b'}}>แผนที่สถานะครุภัณฑ์ (SQL Real Data)</p></div>
        <div style={{display:'flex', gap:'10px'}}>
           <select className="form-input" style={{width:'200px', padding:'8px', borderRadius:'8px', border:'1px solid #ddd'}} onChange={handleSearch}><option value="">-- ค้นหาตึก --</option>{searchOptions.map(o => <option key={o} value={o}>{o}</option>)}</select>
           <button className="btn-primary" style={{width:'auto', padding:'8px 16px', borderRadius:'8px', cursor:'pointer'}} onClick={fetchData}>{loading ? 'Loading...' : 'Refresh'}</button>
        </div>
      </div>
      <div className="grid-kpi">
        <KpiBox label="ทั้งหมด" value={kpiTotal.total} color="#3b82f6" />
        <KpiBox label="ปกติ" value={kpiTotal.good} color="#10b981" />
        <KpiBox label="ตรวจสอบ" value={kpiTotal.warning} color="#f59e0b" />
        <KpiBox label="หมดอายุ" value={kpiTotal.expired} color="#ef4444" />
      </div>
      <div style={{display:'flex', gap:'24px', height:'600px'}}>
        <div style={{flex:1, position:'relative'}}>
           <div className="map-card" style={{height:'100%', marginBottom:0, overflow:'hidden', padding:0}}>
             <div style={{position:'absolute', top:16, left:16, zIndex:20, display:'flex', gap:8}}>
                <button onClick={() => setFilter('all')} className={`filter-pill ${filter === 'all' ? 'active' : ''}`} style={{background: filter === 'all' ? '#3b82f6' : 'white', color: filter === 'all' ? 'white' : '#333'}}>All</button>
                <button onClick={() => setFilter('good')} className={`filter-pill ${filter === 'good' ? 'active' : ''}`} style={{background: filter === 'good' ? '#10b981' : 'white', color: filter === 'good' ? 'white' : '#10b981'}}>Good</button>
                <button onClick={() => setFilter('warning')} className={`filter-pill ${filter === 'warning' ? 'active' : ''}`} style={{background: filter === 'warning' ? '#f59e0b' : 'white', color: filter === 'warning' ? 'white' : '#f59e0b'}}>Warning</button>
                <button onClick={() => setFilter('expired')} className={`filter-pill ${filter === 'expired' ? 'active' : ''}`} style={{background: filter === 'expired' ? '#ef4444' : 'white', color: filter === 'expired' ? 'white' : '#ef4444'}}>Expired</button>
             </div>
             <LeafletMap pins={locationPins} filter={filter} onSelect={handleSelectLocation} selectedId={selectedLocation?.name} />
           </div>
        </div>
        <div className={`map-sidebar ${selectedLocation ? 'open' : ''}`}>
           {selectedLocation ? (
             <>
               <div className="detail-header"><div><h3 style={{margin:0, fontSize:'1.2rem'}}>{selectedLocation.name}</h3><span style={{fontSize:'0.9rem', color:'#64748b'}}>ทั้งหมด {selectedLocation.total} รายการ</span></div><button className="close-detail" onClick={()=>setSelectedLocation(null)}><Icons.X size={20} /></button></div>
               <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'8px', marginBottom:'20px'}}>
                  <div style={{textAlign:'center', padding:'8px', background:'#ecfdf5', borderRadius:'8px', color:'#047857'}}><div style={{fontWeight:'bold', fontSize:'1.2rem'}}>{selectedLocation.good}</div><div style={{fontSize:'0.75rem'}}>ปกติ</div></div>
                  <div style={{textAlign:'center', padding:'8px', background:'#fffbeb', borderRadius:'8px', color:'#b45309'}}><div style={{fontWeight:'bold', fontSize:'1.2rem'}}>{selectedLocation.warning}</div><div style={{fontSize:'0.75rem'}}>เตือน</div></div>
                  <div style={{textAlign:'center', padding:'8px', background:'#fef2f2', borderRadius:'8px', color:'#b91c1c'}}><div style={{fontWeight:'bold', fontSize:'1.2rem'}}>{selectedLocation.expired}</div><div style={{fontSize:'0.75rem'}}>หมดอายุ</div></div>
               </div>
               <h4 style={{margin:'0 0 12px 0', fontSize:'0.95rem', color:'#334155'}}>รายการครุภัณฑ์ในอาคาร</h4>
               <div style={{overflowY:'auto', maxHeight:'calc(100% - 180px)'}}>
                  {selectedLocation.items.map((item, idx) => (
                    <div key={idx} className="detail-list-item">
                       <div style={{flex:1, marginRight:'8px'}}><div style={{fontWeight:'600', fontSize:'0.9rem', color:'#1e293b', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{item.name}</div><div style={{fontSize:'0.8rem', color:'#64748b'}}>{item.asset_code}</div></div>
                       <span className={`badge badge-${item.status==='Active'?'success':item.status==='Expired'?'danger':'warning'}`}>{item.status}</span>
                    </div>
                  ))}
               </div>
             </>
           ) : (
             <div style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', color:'#94a3b8'}}><Icons.Map size={48} color="#cbd5e1" /><p style={{marginTop:'16px'}}>เลือกอาคารในแผนที่<br/>เพื่อดูรายละเอียด</p></div>
           )}
        </div>
      </div>
      <div style={{background:'white', padding:'24px', borderRadius:'16px', border:'1px solid #e2e8f0', marginTop:'24px'}}><h3 style={{marginTop:0, marginBottom:'20px'}}>🏷️ Top 5 Brands in Map</h3>{brandStats.map((b, i) => <ChartBar key={i} label={b.label} value={b.value} max={brandStats[0]?.value} color="#6366f1" />)}</div>
    </div>
  );
};

// ==========================================
// 6. LAYOUT & ROUTES (Unchanged)
// ==========================================
const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const handleLogout = () => { logout(); window.location.href = '/'; };
  return (
    <>
      <style>{appStyles}</style>
      <div className="app-container">
        <aside className="sidebar">
          <div className="sidebar-brand"><img src={LOGO_URL} alt="Logo" className="sidebar-logo-img" /></div>
          <ul className="nav-menu">
            <li className="nav-item"><NavLink to="/dashboard" className={({ isActive }) => isActive ? "active" : ""}><Icons.List size={18} /> ทะเบียนครุภัณฑ์</NavLink></li>
            <li className="nav-item"><NavLink to="/asset-map" className={({ isActive }) => isActive ? "active" : ""}><Icons.Map size={18} /> แผนที่ครุภัณฑ์ (Map)</NavLink></li>
            {user && user.role === 'admin' && (
              <>
                <li className="nav-item"><NavLink to="/brands" className={({ isActive }) => isActive ? "active" : ""}><Icons.Tag size={18} /> ข้อมูลยี่ห้อ</NavLink></li>
                <li className="nav-item"><NavLink to="/types" className={({ isActive }) => isActive ? "active" : ""}><Icons.Box size={18} /> ข้อมูลประเภท</NavLink></li>
                <li className="nav-item"><NavLink to="/admin-stats" className={({ isActive }) => isActive ? "active" : ""}><Icons.PieChart size={18} /> Admin Dashboard</NavLink></li>
              </>
            )}
          </ul>
        </aside>
        <div className="main-content">
          <header className="top-header">
            <div className="header-title">ระบบบริหารจัดการทรัพย์สินและครุภัณฑ์</div>
            <div className="user-profile">
              <div className="avatar"><Icons.Settings size={18} /></div>
              <div className="user-info"><span className="user-name">{user ? user.username : 'Admin'}</span><span className="user-role">{user ? user.role : 'Administrator'}</span></div>
              <button onClick={handleLogout} className="logout-btn"><Icons.LogOut size={16} /></button>
            </div>
          </header>
          <div className="content-area">{children}</div>
        </div>
      </div>
    </>
  );
};

// [ADDED] Admin Guard
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user || user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
};

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />
          <Route path="/brands" element={<ProtectedRoute><AppLayout><BrandManagementPage /></AppLayout></ProtectedRoute>} />
          <Route path="/types" element={<ProtectedRoute><AppLayout><TypeManagementPage /></AppLayout></ProtectedRoute>} />
          <Route path="/admin-stats" element={<ProtectedRoute><AppLayout><AdminDashboard /></AppLayout></ProtectedRoute>} />
          
          {/* [ADDED] Asset Map with Admin Guard */}
          <Route path="/asset-map" element={
            <AdminRoute>
              <AppLayout><DashboardMap /></AppLayout>
            </AdminRoute>
          } />
          
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;