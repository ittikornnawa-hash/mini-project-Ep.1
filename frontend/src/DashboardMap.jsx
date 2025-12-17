import React, { useState, useEffect, useCallback, useMemo } from 'react';

// ==========================================
// CONFIGURATION
// ==========================================
const API_URL = 'http://localhost:8081';

// พิกัดจำลองสำหรับแผนที่ CSS (Mapping ชื่อตึก -> ตำแหน่ง %)
const PSU_LOCATIONS_PCT = {
  'อาคารบริหาร คณะวิศวกรรมศาสตร์': { top: 30, left: 60 },
  'สำนักงานอธิการบดี ชั้น 2': { top: 40, left: 45 },
  'สนง.อธิการบดี ชั้น 5': { top: 40, left: 45 },
  'ตึกอธิการบดี': { top: 40, left: 45 },
  'หอสมุดคุณหญิงหลงฯ ชั้น 3': { top: 45, left: 50 },
  'หอสมุดคุณหญิงหลงฯ ชั้น 4': { top: 45, left: 50 },
  'Co-working หอสมุด': { top: 45, left: 50 },
  'ศูนย์คอมพิวเตอร์': { top: 48, left: 48 },
  'ศูนย์คอมพิวเตอร์ ชั้น 1': { top: 48, left: 48 },
  'อาคารเรียนรวม (LRC)': { top: 55, left: 50 },
  'โถงชั้น 1 LRC': { top: 55, left: 50 },
  'ฝ่ายทะเบียน LRC': { top: 55, left: 50 },
  'ร้านกาแฟ LRC': { top: 55, left: 50 },
  'โรงพยาบาลสงขลานครินทร์': { top: 20, left: 30 },
  'รพ.สงขลานครินทร์': { top: 20, left: 30 },
  'คณะแพทยศาสตร์': { top: 25, left: 35 },
  'โถงรับรอง คณะแพทย์ฯ': { top: 25, left: 35 },
  'โรงยิมเนเซียม': { top: 70, left: 40 },
  'ศูนย์กีฬา': { top: 70, left: 40 },
  'ป้อมยามหน้ามอ': { top: 40, left: 70 },
  'โรงอาหารโรงช้าง': { top: 30, left: 55 },
  'ตึกฟักทอง': { top: 35, left: 35 },
  'คณะวิทยาศาสตร์': { top: 35, left: 35 },
  'อุทยานวิทยาศาสตร์': { top: 85, left: 80 },
  'Data Center': { top: 48, left: 48 },
  'อาคาร 60 ปี': { top: 80, left: 45 },
};

// ==========================================
// STYLES
// ==========================================
const styles = `
  .map-container {
    background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
    padding: 24px; border: 1px solid #e2e8f0; height: 100%;
  }
  .simple-map-wrapper {
    position: relative; width: 100%; height: 600px;
    background-color: #eef2f6;
    background-image: linear-gradient(rgba(200, 200, 200, 0.1) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(200, 200, 200, 0.1) 1px, transparent 1px);
    background-size: 20px 20px;
    border-radius: 12px; overflow: hidden; border: 2px solid #e2e8f0;
  }
  .map-road-main { position: absolute; background: #cbd5e1; height: 12px; width: 100%; top: 60%; transform: rotate(-5deg); }
  .map-pond { position: absolute; width: 120px; height: 80px; background: #bfdbfe; border-radius: 40% 60% 70% 30%; top: 20%; right: 15%; opacity: 0.6; }
  
  .map-pin {
    position: absolute; width: 24px; height: 24px;
    transform: translate(-50%, -100%); cursor: pointer; z-index: 10;
    transition: all 0.2s ease;
  }
  .map-pin:hover { transform: translate(-50%, -120%) scale(1.2); z-index: 20; }
  .pin-head {
    width: 100%; height: 100%; border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg); border: 2px solid white;
    box-shadow: 0 4px 6px rgba(0,0,0,0.2);
    display: flex; align-items: center; justify-content: center;
  }
  .pin-dot { width: 6px; height: 6px; background: white; border-radius: 50%; }
  
  .pin-tooltip {
    position: absolute; bottom: 35px; left: 50%; transform: translateX(-50%);
    background: white; padding: 12px; border-radius: 8px;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); min-width: 200px;
    opacity: 0; pointer-events: none; transition: all 0.2s; z-index: 100;
    text-align: left; border: 1px solid #e2e8f0;
  }
  .map-pin:hover .pin-tooltip { opacity: 1; pointer-events: auto; bottom: 40px; }
  
  .badge-stat { font-size: 0.8rem; padding: 2px 6px; border-radius: 4px; color: white; font-weight: bold; }
  .bg-success { background-color: #10b981; }
  .bg-warning { background-color: #f59e0b; }
  .bg-danger { background-color: #ef4444; }
  
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
  .kpi-card { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
  .kpi-value { font-size: 1.8rem; font-weight: 800; color: #1e293b; margin-top: 8px; }
  .kpi-label { color: #64748b; font-size: 0.9rem; }
`;

// ==========================================
// SUB-COMPONENTS
// ==========================================
const SimpleMap = ({ pins }) => {
  const getColor = (status) => {
    if (status === 'expired') return '#ef4444';
    if (status === 'warning') return '#f59e0b';
    return '#10b981';
  };

  return (
    <div className="simple-map-wrapper">
      <div className="map-road-main"></div>
      <div className="map-pond"></div>
      <div style={{position:'absolute', top:'10px', left:'10px', background:'rgba(255,255,255,0.9)', padding:'6px 12px', borderRadius:'6px', fontSize:'12px', fontWeight:'bold', color:'#475569', boxShadow:'0 2px 4px rgba(0,0,0,0.05)'}}>
        📍 PSU Hatyai Campus (Simulated)
      </div>

      {pins.map((loc, idx) => {
        if (!loc.coords) return null;
        const color = getColor(loc.pinStatus);
        return (
          <div key={idx} className="map-pin" style={{ top: `${loc.coords.top}%`, left: `${loc.coords.left}%` }}>
            <div className="pin-head" style={{ backgroundColor: color }}>
              <div className="pin-dot"></div>
            </div>
            
            <div className="pin-tooltip">
              <div style={{fontWeight:'700', fontSize:'0.95rem', marginBottom:'8px', color:'#1e293b', borderBottom:'1px solid #f1f5f9', paddingBottom:'4px'}}>
                {loc.name}
              </div>
              <div style={{display:'flex', justifyContent:'space-between', marginBottom:'4px', fontSize:'0.85rem'}}>
                <span style={{color:'#64748b'}}>สถานะ:</span>
                {loc.expired > 0 ? <span className="badge-stat bg-danger">พบของหมดอายุ</span> :
                 loc.warning > 0 ? <span className="badge-stat bg-warning">ใกล้หมดอายุ</span> :
                 <span className="badge-stat bg-success">ปกติ</span>}
              </div>
              <div style={{fontSize:'0.8rem', color:'#475569'}}>
                <div>ทั้งหมด: <b>{loc.total}</b> รายการ</div>
                <div>(ปกติ {loc.good} / เตือน {loc.warning} / หมด {loc.expired})</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function DashboardMap() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch Data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // เรียก API เดียวกับ Dashboard ปกติ
      const res = await fetch(`${API_URL}/api/assets`, { 
        headers: { 'Authorization': `Bearer ${token}` } 
      });
      const data = await res.json();
      if (Array.isArray(data)) setAssets(data);
    } catch (err) {
      console.error("Error fetching assets for map:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Process Data
  const { kpi, locationPins } = useMemo(() => {
    const today = new Date();
    const res = { total: 0, good: 0, warning: 0, expired: 0 };
    const locMap = {};

    assets.forEach(a => {
      res.total++;
      let status = 'good';
      if (a.expire_date) {
        const days = Math.ceil((new Date(a.expire_date) - today) / (86400000));
        if (days < 0) { status = 'expired'; res.expired++; }
        else if (days <= 90) { status = 'warning'; res.warning++; }
        else { res.good++; }
      }

      // Group by Location Name
      const locName = a.location_name || 'ไม่ระบุ';
      if (!locMap[locName]) {
        locMap[locName] = { 
          name: locName, 
          // ใช้พิกัดจำลองจากชื่อสถานที่ ถ้าไม่มีให้สุ่มแถวๆ กลางแผนที่
          coords: PSU_LOCATIONS_PCT[locName] || { top: 50 + (Math.random()*20-10), left: 50 + (Math.random()*20-10) },
          total: 0, expired: 0, warning: 0, good: 0
        };
      }
      
      const loc = locMap[locName];
      loc.total++;
      loc[status]++;
    });

    const pins = Object.values(locMap).map(l => {
      let pinStatus = 'good';
      if (l.expired > 0) pinStatus = 'expired'; 
      else if (l.warning > 0) pinStatus = 'warning'; 
      return { ...l, pinStatus };
    });

    return { kpi: res, locationPins: pins };
  }, [assets]);

  return (
    <div>
      <style>{styles}</style>
      
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px'}}>
        <div>
          <h2 style={{margin:0, color:'#1e293b'}}>แผนที่สถานะครุภัณฑ์ (Asset Map)</h2>
          <p style={{margin:'4px 0 0', color:'#64748b'}}>ภาพรวมตำแหน่งที่ตั้งและการแจ้งเตือนหมดอายุ</p>
        </div>
        <button onClick={fetchData} style={{padding:'8px 16px', background:'white', border:'1px solid #cbd5e1', borderRadius:'6px', cursor:'pointer'}}>
          {loading ? 'กำลังโหลด...' : 'รีเฟรชข้อมูล'}
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card" style={{borderLeft:'4px solid #3b82f6'}}>
          <div className="kpi-label">ครุภัณฑ์ทั้งหมด</div>
          <div className="kpi-value" style={{color:'#3b82f6'}}>{kpi.total}</div>
        </div>
        <div className="kpi-card" style={{borderLeft:'4px solid #10b981'}}>
          <div className="kpi-label">ใช้งานปกติ</div>
          <div className="kpi-value" style={{color:'#10b981'}}>{kpi.good}</div>
        </div>
        <div className="kpi-card" style={{borderLeft:'4px solid #f59e0b'}}>
          <div className="kpi-label">ใกล้หมดอายุ (90วัน)</div>
          <div className="kpi-value" style={{color:'#f59e0b'}}>{kpi.warning}</div>
        </div>
        <div className="kpi-card" style={{borderLeft:'4px solid #ef4444'}}>
          <div className="kpi-label">หมดอายุแล้ว</div>
          <div className="kpi-value" style={{color:'#ef4444'}}>{kpi.expired}</div>
        </div>
      </div>

      <div className="map-container">
        <SimpleMap pins={locationPins} />
        <div style={{marginTop:'16px', display:'flex', gap:'16px', fontSize:'0.85rem', color:'#64748b'}}>
          <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
            <div style={{width:12, height:12, background:'#ef4444', borderRadius:'50%'}}></div> พบของหมดอายุ
          </div>
          <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
            <div style={{width:12, height:12, background:'#f59e0b', borderRadius:'50%'}}></div> ใกล้หมดอายุ
          </div>
          <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
            <div style={{width:12, height:12, background:'#10b981', borderRadius:'50%'}}></div> ปกติ
          </div>
        </div>
      </div>
    </div>
  );
}