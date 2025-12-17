import React, { useState, useEffect, useCallback, useMemo, useRef, createContext, useContext } from 'react';
import axios from 'axios';
// ลบ import lucide-react ออกเพื่อแก้ปัญหา version conflict
// import { Users, Lock, Unlock, LogIn } from 'lucide-react'; 

// ==========================================
// 0. MOCK AUTH CONTEXT & PROVIDER (UPGRADED for Roles)
// ==========================================
const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  // จำลองฐานข้อมูลผู้ใช้ พร้อม Role
  const [users, setUsers] = useState([
    { id: 1, username: 'Admin User', role: 'admin' },
    { id: 2, username: 'SubAdmin User', role: 'subadmin' },
    { id: 3, username: 'General User', role: 'user' }, 
  ]);

  // จำลองการ Login (เริ่มต้นเป็น Admin เพื่อให้เห็นสิทธิ์ครบ)
  const [currentUser, setCurrentUser] = useState(users[0]);

  // ฟังก์ชันสำหรับ Admin เปลี่ยน Role ของ User
  const changeUserRole = (targetUserId, newRole) => {
    // ป้องกันไม่ให้ใครแก้สิทธิ์ของ Admin หลัก (ID 1)
    if (targetUserId === 1) {
        alert("ไม่สามารถเปลี่ยนสิทธิ์ของ Admin หลักได้");
        return;
    }

    setUsers(prevUsers => {
      const newUsers = prevUsers.map(u => {
        if (u.id === targetUserId) {
          return { ...u, role: newRole };
        }
        return u;
      });
      
      // อัปเดต currentUser ถ้าเป็นคนเดียวกัน
      const updatedCurrentUser = newUsers.find(u => u.id === currentUser.id);
      if (updatedCurrentUser) setCurrentUser(updatedCurrentUser);

      return newUsers;
    });
  };

  // ฟังก์ชันจำลองการสลับบัญชี (Login As) เพื่อทดสอบ
  const loginAs = (targetUserId) => {
    const targetUser = users.find(u => u.id === targetUserId);
    if (targetUser) {
      setCurrentUser(targetUser);
    }
  };

  const logout = () => {
    alert('ออกจากระบบเรียบร้อย (จำลอง: รีเซ็ตกลับเป็น Admin)');
    setCurrentUser(users[0]);
  };

  return (
    <AuthContext.Provider value={{ user: currentUser, allUsers: users, changeUserRole, loginAs, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// ==========================================
// 1. CONFIG & UTILS
// ==========================================
const API_URL = 'http://localhost:8081';
const LOGO_URL = "https://huso.psu.ac.th/th/wp-content/uploads/2023/04/PSU_Logo_text_Eng_Color_2.png";
const DEFAULT_CENTER = [7.0084, 100.4983]; // พิกัดกลาง ม.อ. หาดใหญ่

// พิกัดตึกมาตรฐานใน ม.อ. (Master Data)
const PSU_LOCATIONS_FALLBACK = {
  "ลานพระบิดา": [7.008450, 100.498300],
  "สำนักงานอธิการบดี ชั้น 2": [7.008600, 100.498100],
  "ศูนย์คอมพิวเตอร์ ชั้น 1": [7.007600, 100.498800],
  "หอสมุดคุณหญิงหลงฯ ชั้น 3": [7.009200, 100.499300],
  "โรงพยาบาลสงขลานครินทร์": [7.011500, 100.495500],
  "ตึกฟักทอง (คณะวิทย์)": [7.006200, 100.498200],
  "อาคารบริหาร คณะวิศวะฯ": [7.005500, 100.501500],
  "โรงอาหารโรงช้าง": [7.008000, 100.500000],
  "คณะวิทยาการจัดการ": [7.004500, 100.502500],
  "อุทยานวิทยาศาสตร์": [7.002500, 100.503500],
  "คณะศิลปศาสตร์": [7.006000, 100.497500],
  "คณะนิติศาสตร์": [7.005000, 100.496500],
  "ศูนย์กีฬา (Sport Center)": [7.010500, 100.496500],
  "หอพักนักศึกษา": [7.011500, 100.500500],
  "Data Center": [7.007550, 100.498750]
};

const calculateStatus = (expireDate) => {
  if (!expireDate) return { label: 'ปกติ', class: 'status-good', color: 'var(--success)', days: null };
  const today = new Date();
  const exp = new Date(expireDate);
  const diffTime = exp - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'หมดอายุ', class: 'status-expired', color: 'var(--danger)', days: diffDays };
  if (diffDays <= 90) return { label: 'ใกล้หมด', class: 'status-warning', color: 'var(--warning)', days: diffDays };
  return { label: 'ปกติ', class: 'status-good', color: 'var(--success)', days: diffDays };
};

// ==========================================
// 2. ICONS
// ==========================================
const Icons = {
  List: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  Map: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>,
  Search: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Filter: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  X: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Settings: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  LogOut: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  Building: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="22.01"/><line x1="15" y1="22" x2="15" y2="22.01"/><line x1="12" y1="22" x2="12" y2="22.01"/><rect x="8" y="6" width="8" height="2"/><rect x="8" y="10" width="8" height="2"/><rect x="8" y="14" width="8" height="2"/></svg>,
  Layers: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>,
  User: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Lock: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Users: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  LogIn: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/></svg>,
  Shield: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  UserCheck: (p) => <svg {...p} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>
};

// ==========================================
// 3. SUB-COMPONENTS
// ==========================================

const MapPickerModal = ({ initialLat, initialLng, onConfirm, onCancel }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [selectedCoords, setSelectedCoords] = useState(
    initialLat && initialLng ? [parseFloat(initialLat), parseFloat(initialLng)] : DEFAULT_CENTER
  );

  useEffect(() => {
    const cssUrl = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    const jsUrl = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

    if (!document.querySelector(`link[href="${cssUrl}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssUrl;
      document.head.appendChild(link);
    }

    const initMap = () => {
      if (!mapContainerRef.current || mapInstanceRef.current || !window.L) return;

      try {
        const map = window.L.map(mapContainerRef.current).setView(selectedCoords, 16);
        
        // ใช้ OpenStreetMap (แผนที่ถนน)
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        const marker = window.L.marker(selectedCoords, { draggable: true }).addTo(map);
        
        marker.on('dragend', function (e) {
          const { lat, lng } = marker.getLatLng();
          setSelectedCoords([lat, lng]);
        });

        map.on('click', function (e) {
          const { lat, lng } = e.latlng;
          marker.setLatLng([lat, lng]);
          setSelectedCoords([lat, lng]);
        });

        mapInstanceRef.current = map;
        setTimeout(() => {
            if (map && typeof map.invalidateSize === 'function') {
                map.invalidateSize();
            }
        }, 200);
      } catch (err) {
        console.error("Map Picker init error:", err);
      }
    };

    if (window.L) {
      initMap();
    } else {
      let script = document.querySelector(`script[src="${jsUrl}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = jsUrl;
        script.async = true;
        script.crossOrigin = "anonymous";
        script.onload = initMap;
        document.body.appendChild(script);
      } else {
        script.addEventListener('load', initMap);
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); mapInstanceRef.current = null; } catch (e) {}
      }
    };
  }, []);

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3><i className="fas fa-map-marker-alt"></i> ปักหมุดสถานที่ตั้ง (ตำแหน่งใหม่)</h3>
          <button className="btn-close" onClick={onCancel}>&times;</button>
        </div>
        <div className="modal-body">
          <div ref={mapContainerRef} style={{ width: '100%', height: '400px', borderRadius: '8px' }}></div>
          <div style={{ marginTop: '10px', fontSize: '0.9rem', color: '#64748b' }}>
            พิกัดที่เลือก: <strong>{selectedCoords[0].toFixed(6)}, {selectedCoords[1].toFixed(6)}</strong>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>ยกเลิก</button>
          <button className="btn btn-primary" onClick={() => onConfirm(selectedCoords)}>ยืนยันตำแหน่ง</button>
        </div>
      </div>
    </div>
  );
};

// Component: หน้าจัดการผู้ใช้งาน (สำหรับ Admin เท่านั้น)
const UserManagementPage = () => {
    const { allUsers, changeUserRole, loginAs } = useAuth();

    return (
        <div className="card">
            <div className="card-header">
                <div className="card-title-text"><div className="card-icon-bg"><Icons.Users size={18}/></div> จัดการสิทธิ์ผู้ใช้งาน</div>
            </div>
            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th style={{width: '10%'}}>ID</th>
                            <th style={{width: '30%'}}>ชื่อผู้ใช้งาน</th>
                            <th style={{width: '20%'}}>บทบาทปัจจุบัน</th>
                            <th style={{width: '20%'}}>เปลี่ยนบทบาท</th>
                            <th style={{width: '20%', textAlign: 'center'}}>การกระทำ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allUsers.map(u => (
                            <tr key={u.id}>
                                <td>{u.id}</td>
                                <td style={{fontWeight: 500}}>
                                    {u.username} 
                                    {u.role === 'admin' && <span style={{marginLeft: 8, fontSize: '0.7rem', color: '#3b82f6', background: '#eff6ff', padding: '2px 6px', borderRadius: 4}}>Admin</span>}
                                    {u.role === 'subadmin' && <span style={{marginLeft: 8, fontSize: '0.7rem', color: '#16a34a', background: '#dcfce7', padding: '2px 6px', borderRadius: 4}}>SubAdmin</span>}
                                </td>
                                <td>
                                    {u.role === 'admin' && <span style={{color: '#3b82f6', fontWeight: 'bold'}}>Admin</span>}
                                    {u.role === 'subadmin' && <span style={{color: '#16a34a', fontWeight: 'bold'}}>SubAdmin</span>}
                                    {u.role === 'user' && <span style={{color: '#64748b'}}>User</span>}
                                </td>
                                <td>
                                    {u.role !== 'admin' && (
                                        <select 
                                            className="form-control" 
                                            value={u.role}
                                            style={{padding: '4px 8px', fontSize: '0.85rem'}}
                                            onChange={(e) => changeUserRole(u.id, e.target.value)}
                                        >
                                            <option value="user">User (View Only)</option>
                                            <option value="subadmin">SubAdmin (Edit)</option>
                                        </select>
                                    )}
                                </td>
                                <td style={{textAlign: 'center'}}>
                                    <button 
                                        className="btn btn-outline" 
                                        style={{padding: '4px 10px', fontSize: '0.8rem'}}
                                        onClick={() => loginAs(u.id)}
                                    >
                                        <Icons.LogIn size={14} style={{marginRight: 4}} /> จำลองใช้งาน
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const PageHeader = () => {
  const { user, logout } = useAuth();
  
  // Display role text
  let roleLabel = 'ผู้ใช้งานทั่วไป';
  let roleColor = '#64748b';
  let roleBg = '#f1f5f9';
  
  if (user.role === 'admin') {
      roleLabel = 'ผู้ดูแลระบบ (Admin)';
      roleColor = '#1e40af';
      roleBg = '#dbeafe';
  } else if (user.role === 'subadmin') {
      roleLabel = 'เจ้าหน้าที่ (SubAdmin)';
      roleColor = '#166534';
      roleBg = '#dcfce7';
  }

  return (
    <div className="section-header">
      <div className="header-left">
        <img src={LOGO_URL} alt="PSU Logo" className="dashboard-logo" />
        <div className="section-title-container">
          <h1 className="section-title">ทะเบียนคุมครุภัณฑ์</h1>
          <div className="section-subtitle">ระบบบริหารจัดการข้อมูลครุภัณฑ์ราชการ</div>
        </div>
      </div>
      <div className="header-right">
        {/* ส่วนแสดง User และปุ่ม Logout */}
        <div className="user-profile">
            <span className="user-name">
                {user.role === 'admin' ? '👑 ' : user.role === 'subadmin' ? '🛡️ ' : '👤 '} 
                {user.username} 
            </span>
            <div className="role-badge" style={{
                fontSize: '0.75rem', 
                backgroundColor: roleBg,
                color: roleColor,
                padding: '2px 8px',
                borderRadius: '10px',
                marginLeft: '5px'
            }}>
                {roleLabel}
            </div>
            
            <button onClick={logout} className="logout-btn" title="ออกจากระบบ" style={{marginLeft: '10px'}}>
                <Icons.LogOut size={16} />
            </button>
        </div>
      </div>
    </div>
  );
};

// Component: ฟอร์มเพิ่ม/แก้ไขข้อมูล
const AssetForm = ({ formData, onChange, onSubmit, onCancel, categories, isEditing, onLocationSelect, availableLocations }) => {
  const [showMap, setShowMap] = useState(false);

  // เมื่อเลือกชื่อตึกจาก Dropdown -> หาพิกัดแล้วเติมให้อัตโนมัติ
  const handlePresetLocationChange = (e) => {
    const locName = e.target.value;
    const event = { target: { name: 'location_name', value: locName } };
    onChange(event);

    if (availableLocations[locName]) {
      const [lat, lng] = availableLocations[locName];
      onLocationSelect(lat, lng);
    }
  };

  const handleMapConfirm = (coords) => {
    onLocationSelect(coords[0], coords[1]);
    setShowMap(false);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-text">
          <div className="card-icon-bg"><i className={`fas ${isEditing ? 'fa-edit' : 'fa-plus'}`}></i></div>
          {isEditing ? 'แก้ไขข้อมูลครุภัณฑ์' : 'เพิ่มรายการครุภัณฑ์ใหม่'}
        </div>
      </div>
      <form onSubmit={onSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>รหัสครุภัณฑ์ <span className="text-danger">*</span></label>
            <input className="form-control" name="asset_code" value={formData.asset_code} onChange={onChange} placeholder="เช่น 123-456-789" required />
          </div>
          <div className="form-group">
            <label>ชื่อรายการ <span className="text-danger">*</span></label>
            <input className="form-control" name="name" value={formData.name} onChange={onChange} placeholder="เช่น โต๊ะทำงาน" required />
          </div>
          <div className="form-group">
            <label>ประเภท <span className="text-danger">*</span></label>
            <select className="form-control" name="type_id" value={formData.type_id} onChange={onChange} required>
              <option value="">-- เลือกประเภท --</option>
              {categories.types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>ยี่ห้อ</label>
            <select className="form-control" name="brand_id" value={formData.brand_id} onChange={onChange}>
              <option value="">-- เลือกยี่ห้อ --</option>
              {categories.brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          
          {/* ส่วนเลือกสถานที่ตั้ง */}
          <div className="form-group location-group" style={{ gridColumn: 'span 2' }}>
            <label>สถานที่ตั้ง & พิกัด</label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{flex: 1, position: 'relative'}}>
                <input 
                    className="form-control" 
                    name="location_name" 
                    value={formData.location_name} 
                    onChange={onChange} 
                    placeholder="เลือกตึกที่มี หรือพิมพ์ชื่อใหม่..." 
                    list="location-options" 
                />
                <datalist id="location-options">
                    {Object.keys(availableLocations).map((locName) => (
                        <option key={locName} value={locName} />
                    ))}
                </datalist>
              </div>

              {/* ปุ่มเลือกด่วน */}
              <select 
                 className="form-control" 
                 style={{width: 'auto', maxWidth: '200px'}}
                 onChange={handlePresetLocationChange}
                 value={availableLocations[formData.location_name] ? formData.location_name : ""}
              >
                 <option value="" disabled>เลือกตึกที่มีอยู่...</option>
                 {Object.keys(availableLocations).map((locName) => (
                    <option key={locName} value={locName}>{locName}</option>
                 ))}
              </select>

              <button type="button" className="btn btn-outline" onClick={() => setShowMap(true)}>
                <i className="fas fa-map-marker-alt"></i> ปักหมุดเอง
              </button>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
               <input className="form-control" name="latitude" value={formData.latitude || ''} onChange={onChange} placeholder="ละติจูด (Lat)" readOnly style={{ backgroundColor: '#f1f5f9', fontSize: '0.85rem' }} />
               <input className="form-control" name="longitude" value={formData.longitude || ''} onChange={onChange} placeholder="ลองจิจูด (Lng)" readOnly style={{ backgroundColor: '#f1f5f9', fontSize: '0.85rem' }} />
            </div>
          </div>

          <div className="form-group">
            <label>วันที่ซื้อ</label>
            <input type="date" className="form-control" name="purchase_date" value={formData.purchase_date} onChange={onChange} />
          </div>
          <div className="form-group">
            <label>วันหมดอายุ</label>
            <input type="date" className="form-control" name="expire_date" value={formData.expire_date} onChange={onChange} />
          </div>
          <div className="form-group">
            <label>ราคา</label>
            <input type="number" className="form-control" name="price" value={formData.price} onChange={onChange} placeholder="0.00" />
          </div>
        </div>
        <div className="btn-area">
          {isEditing && <button type="button" className="btn btn-secondary" onClick={onCancel}>ยกเลิก</button>}
          <button type="submit" className="btn btn-primary">
            <i className="fas fa-save"></i> {isEditing ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
          </button>
        </div>
      </form>
      {showMap && <MapPickerModal initialLat={formData.latitude} initialLng={formData.longitude} onConfirm={handleMapConfirm} onCancel={() => setShowMap(false)} />}
    </div>
  );
};

const AssetTable = ({ assets, canEdit, onEdit, onDelete, searchTerm, onSearchChange }) => {
  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-text"><div className="card-icon-bg"><i className="fas fa-list-ul"></i></div> รายการทั้งหมด ({assets.length})</div>
        <div className="search-wrapper">
          <i className="fas fa-search search-icon"></i>
          <input type="text" className="search-input" placeholder="ค้นหา..." value={searchTerm} onChange={onSearchChange} />
        </div>
      </div>
      <div className="table-container">
        <div style={{overflowX: 'auto'}}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{width:'10%'}}>รหัส</th>
                <th style={{width:'20%'}}>ชื่อรายการ</th>
                <th style={{width:'10%'}}>ประเภท</th>
                <th style={{width:'15%'}}>สถานที่</th>
                <th style={{width:'15%'}}>วันหมดอายุ</th>
                <th style={{width:'15%'}}>สถานะ</th>
                <th style={{width:'10%', textAlign:'right'}}>ราคา</th>
                {/* ซ่อนคอลัมน์จัดการสำหรับ User ที่ไม่มีสิทธิ์ */}
                {canEdit && <th style={{width:'10%', textAlign:'center'}}>จัดการ</th>}
              </tr>
            </thead>
            <tbody>
              {assets.length > 0 ? assets.map(asset => {
                const status = calculateStatus(asset.expire_date);
                return (
                  <tr key={asset.id} style={{borderLeft: `5px solid ${status.color}`}}>
                    <td><span className="badge-code">{asset.asset_code}</span></td>
                    <td style={{fontWeight: 500}}>{asset.name}</td>
                    <td>{asset.type_name}</td>
                    <td>
                      {asset.location_name}
                      {asset.latitude && <div style={{fontSize:'0.7rem', color:'#94a3b8'}}><i className="fas fa-map-pin"></i> มีพิกัด</div>}
                    </td>
                    <td>{asset.expire_date ? new Date(asset.expire_date).toLocaleDateString('th-TH') : '-'}</td>
                    <td>
                      <span className={`status-badge ${status.class}`}>{status.label}</span>
                      {status.days !== null && <span className={`days-remaining ${status.days < 0 ? 'text-danger' : status.days <= 90 ? 'text-warning' : 'text-muted'}`}>{status.days < 0 ? `เกิน ${Math.abs(status.days)} วัน` : `เหลือ ${status.days} วัน`}</span>}
                    </td>
                    <td style={{textAlign:'right', fontFamily:'monospace'}}>{asset.price ? Number(asset.price).toLocaleString() : '-'}</td>
                    {/* ซ่อนปุ่มแก้ไข/ลบสำหรับ User ที่ไม่มีสิทธิ์ */}
                    {canEdit && (
                      <td>
                        <div style={{display:'flex', gap:'6px', justifyContent:'center'}}>
                          <button className="btn-action btn-edit" onClick={() => onEdit(asset)} title="แก้ไข">✎</button>
                          <button className="btn-action btn-delete" onClick={() => onDelete(asset.id)} title="ลบ">🗑</button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="empty-state"><i className="fas fa-inbox"></i><br/>ไม่พบข้อมูลที่ค้นหา</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const KpiBox = ({ label, value, color }) => (
  <div className="kpi-card" style={{ borderLeft: `4px solid ${color}` }}>
    <span className="kpi-label">{label}</span>
    <div className="kpi-value" style={{ color: color }}>{value}</div>
  </div>
);

// --- Leaflet Map ---
const LeafletMap = ({ locations, assets, filter, onSelectLocation, selectedLocationName, mapStyle }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);
  const tileLayerRef = useRef(null);

  useEffect(() => {
    const cssUrl = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    const jsUrl = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = cssUrl;
      document.head.appendChild(link);
    }
    
    const handleInit = () => {
      try { initMap(); } catch (e) { console.error("Map Init Failed:", e); }
    };

    if (window.L && typeof window.L.map === 'function') {
      handleInit();
    } else {
      let script = document.querySelector(`script[src="${jsUrl}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = jsUrl;
        script.async = true;
        script.crossOrigin = "anonymous";
        script.onload = handleInit;
        script.onerror = () => console.error("Failed to load Leaflet script");
        document.body.appendChild(script);
      } else {
        script.addEventListener('load', handleInit);
      }
    }

    return () => {
      if (mapInstance.current) {
        try { mapInstance.current.remove(); mapInstance.current = null; } catch (e) {}
      }
    };
  }, []);

  const initMap = () => {
    if (!mapRef.current || mapInstance.current || !window.L || typeof window.L.map !== 'function') return;
    if (mapRef.current._leaflet_id) return;

    try {
      const map = window.L.map(mapRef.current).setView([7.0084, 100.4983], 16);
      mapInstance.current = map;
      
      // Initial Layer
      updateTileLayer(map, 'street'); // Default to street
      
      setTimeout(() => {
         if (map && typeof map.invalidateSize === 'function') {
             map.invalidateSize();
         }
      }, 500); 
      
      updateMarkers();
    } catch(e) { console.error("Error creating Leaflet map:", e); }
  };

  const updateTileLayer = (map, style) => {
     if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
     
     if (style === 'satellite') {
         const satLayer = window.L.layerGroup([
            window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { 
              attribution: 'Tiles &copy; Esri'
            }),
            window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}')
         ]);
         satLayer.addTo(map);
         tileLayerRef.current = satLayer;
     } else {
         const osmLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
         }).addTo(map);
         tileLayerRef.current = osmLayer;
     }
  };

  // Watch for style changes
  useEffect(() => {
     if (mapInstance.current && window.L) {
         updateTileLayer(mapInstance.current, mapStyle);
     }
  }, [mapStyle]);

  const updateMarkers = () => {
    if (!mapInstance.current || !window.L) return;
    try {
      markersRef.current.forEach(m => mapInstance.current.removeLayer(m));
      markersRef.current = [];

      const locationStats = {};
      
      // Group assets by location (Clustering)
      assets.forEach(asset => {
        let latLng = null;
        if (locations[asset.location_name]) {
           latLng = locations[asset.location_name];
        } else if (asset.latitude && asset.longitude) {
           latLng = [parseFloat(asset.latitude), parseFloat(asset.longitude)];
        }

        if (latLng) {
          if (!locationStats[asset.location_name]) {
            locationStats[asset.location_name] = { total: 0, expired: 0, warning: 0, active: 0, latLng: latLng };
          }
          const stats = locationStats[asset.location_name];
          stats.total++;
          if (asset.status === 'Expired') stats.expired++;
          else if (asset.status === 'Warning') stats.warning++;
          else stats.active++;
        }
      });

      Object.entries(locationStats).forEach(([name, stats]) => {
        let show = true;
        if (filter === 'expired' && stats.expired === 0) show = false;
        if (filter === 'warning' && stats.warning === 0) show = false;
        if (!show) return;

        const color = stats.expired > 0 ? '#ef4444' : (stats.warning > 0 ? '#f59e0b' : '#10b981');
        const isSelected = selectedLocationName === name;
        
        const marker = window.L.circleMarker(stats.latLng, {
          radius: isSelected ? 16 : 12,
          fillColor: color,
          color: '#fff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(mapInstance.current);

        marker.bindTooltip(`
          <div style="text-align:center">
            <b>${name}</b><br/>
            <span style="font-size:11px">${stats.total} รายการ</span>
            ${stats.expired > 0 ? `<br/><span style="color:red;font-size:10px">เสีย ${stats.expired}</span>` : ''}
          </div>
        `, { direction: 'top', offset: [0, -10] });

        marker.on('click', () => {
          onSelectLocation(name, stats);
          try { mapInstance.current.flyTo(stats.latLng, 18, { duration: 1 }); } catch(e) {}
        });
        markersRef.current.push(marker);
      });
    } catch(e) { console.error("Error updating markers:", e); }
  };

  useEffect(() => { updateMarkers(); }, [assets, filter, selectedLocationName, locations]);
  return <div ref={mapRef} style={{ width: '100%', height: '100%' }}></div>;
};

// ==========================================
// 4. MAIN COMPONENT (DashboardContent)
// ==========================================
const DashboardContent = () => {
  const { user } = useAuth();
  
  // ตรวจสอบสิทธิ์: 'admin' หรือ 'subadmin' แก้ไขได้
  const canEdit = user && (user.role === 'admin' || user.role === 'subadmin');
  const isAdmin = user && user.role === 'admin';
  const isViewOnly = !canEdit;

  const [currentPage, setCurrentPage] = useState('map');
  const [mapStyle, setMapStyle] = useState('street'); 
  const [categories, setCategories] = useState({ types: [], brands: [] });
  const [assets, setAssets] = useState([]);
  
  const [locationCoords, setLocationCoords] = useState(PSU_LOCATIONS_FALLBACK); 
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [sidebarItems, setSidebarItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const isMounted = useRef(true);
  
  const initialForm = { asset_code: '', name: '', type_id: '', brand_id: '', location_name: '', latitude: '', longitude: '', purchase_date: '', expire_date: '', price: '' };
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);

  const fetchData = useCallback(async () => {
    if(!isMounted.current) return;
    setLoading(true);
    try { 
        const token = localStorage.getItem('token');
        const headers = token ? { headers: { 'Authorization': `Bearer ${token}` } } : {};

        try {
            const assetRes = await axios.get(`${API_URL}/api/assets`, headers);
            if (Array.isArray(assetRes.data)) {
                if(isMounted.current) setAssets(assetRes.data); 
            }
        } catch(e) { console.warn("API assets fetch failed"); }
        
        try {
            const locRes = await axios.get(`${API_URL}/api/locations`, headers);
            if (Array.isArray(locRes.data)) {
                const locMap = locRes.data.reduce((acc, curr) => {
                    const lat = parseFloat(curr.latitude);
                    const lng = parseFloat(curr.longitude);
                    if (curr.location_name && !isNaN(lat) && !isNaN(lng)) {
                        acc[curr.location_name] = [lat, lng];
                    }
                    return acc;
                }, {});
                if(isMounted.current) setLocationCoords(prev => ({ ...prev, ...locMap }));
            }
        } catch(e) { console.warn("API locations fetch failed."); }

    } catch (err) { 
        console.error("General Fetch Error:", err);
    } finally { 
        if(isMounted.current) setLoading(false); 
    }
  }, []);
  
  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchCategories = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/categories`, { headers: { 'Authorization': `Bearer ${token}` } });
      setCategories(response.data); 
    } catch (error) { 
        setCategories({ 
            types: [{id: 1, name: 'Computer'}, {id: 2, name: 'Furniture'}], 
            brands: [{id: 1, name: 'Dell'}, {id: 2, name: 'HP'}] 
        });
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const kpi = useMemo(() => {
    const stats = { total: assets.length, active: 0, warning: 0, expired: 0 };
    assets.forEach(a => {
      const status = a.status || (calculateStatus(a.expire_date).days < 0 ? 'Expired' : 'Active');
      if (status === 'Active') stats.active++;
      else if (status === 'Warning') stats.warning++;
      else stats.expired++;
    });
    return stats;
  }, [assets]);

  const handleSelectLocation = (locName) => {
    setSelectedLocation(locName);
    const items = assets.filter(a => a.location_name === locName);
    setSidebarItems(items);
  };

  const handleInputChange = (e) => {
    if (!canEdit) return;
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLocationSelect = (lat, lng) => {
    if (!canEdit) return;
    setFormData(prev => ({ ...prev, latitude: lat, longitude: lng }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) {
        alert('สิทธิ์การใช้งานของคุณไม่สามารถบันทึกข้อมูลได้');
        return;
    }
    const token = localStorage.getItem('token');
    const headers = token ? { headers: { 'Authorization': `Bearer ${token}` } } : {};
    
    const newAssetData = {
      ...formData,
      latitude: formData.latitude ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude ? parseFloat(formData.longitude) : null,
      type_name: categories.types.find(t => t.id == formData.type_id)?.name || 'Unknown', 
      status: calculateStatus(formData.expire_date).days < 0 ? 'Expired' : 'Active'
    };

    setAssets(prev => [ { ...newAssetData, id: Date.now() }, ...prev]);
    
    if (newAssetData.location_name && newAssetData.latitude) {
        setLocationCoords(prev => ({
            ...prev,
            [newAssetData.location_name]: [newAssetData.latitude, newAssetData.longitude]
        }));
    }

    try {
        if (editingId) {
            await axios.put(`${API_URL}/api/assets/${editingId}`, newAssetData, headers);
        } else {
            await axios.post(`${API_URL}/api/assets`, newAssetData, headers);
        }
        alert('บันทึกข้อมูลสำเร็จ');
    } catch (error) {
        alert('บันทึกไม่สำเร็จ (ตรวจสอบ Server)');
    }
    
    setEditingId(null);
    setFormData(initialForm);
  };

  const handleEdit = (asset) => {
    if (!canEdit) return;
    setEditingId(asset.id);
    setFormData({ 
      ...asset, 
      latitude: asset.latitude || '', 
      longitude: asset.longitude || '',
      purchase_date: asset.purchase_date ? asset.purchase_date.split('T')[0] : '',
      expire_date: asset.expire_date ? asset.expire_date.split('T')[0] : ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
        alert('สิทธิ์การใช้งานของคุณไม่สามารถลบข้อมูลได้');
        return;
    }
    if (window.confirm('ยืนยันการลบข้อมูล?')) {
      const token = localStorage.getItem('token');
      setAssets(prev => prev.filter(a => a.id !== id));
      try {
        await axios.delete(`${API_URL}/api/assets/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
      } catch (error) { console.warn("API Delete failed"); }
    }
  };

  const getStatusClass = (s) => {
    if (s === 'Active') return 'status-active';
    if (s === 'Warning') return 'status-warning';
    return 'status-expired';
  };

  const filteredAssets = useMemo(() => {
    if (!searchTerm) return assets;
    const term = searchTerm.toLowerCase();
    return assets.filter(asset => 
      (asset.asset_code && asset.asset_code.toLowerCase().includes(term)) || 
      (asset.name && asset.name.toLowerCase().includes(term)) ||
      (asset.location_name && asset.location_name.toLowerCase().includes(term))
    );
  }, [assets, searchTerm]);

  return (
    <div className="page-wrapper">
      <style>{DASHBOARD_STYLES}</style>
      <div className="app-container">
        <aside className="sidebar">
          <div className="sidebar-brand">Asset Manager</div>
          <ul className="nav-menu">
            <li className="nav-item">
              <a href="#" className={`nav-link ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>
                <Icons.List size={18} /> ทะเบียนครุภัณฑ์
              </a>
            </li>
            <li className="nav-item">
              <a href="#" className={`nav-link ${currentPage === 'map' ? 'active' : ''}`} onClick={() => setCurrentPage('map')}>
                <Icons.Map size={18} /> แผนที่ครุภัณฑ์ (Map)
              </a>
            </li>
            {isAdmin && (
              <li className="nav-item">
                 <a href="#" className={`nav-link ${currentPage === 'users' ? 'active' : ''}`} onClick={() => setCurrentPage('users')}>
                    <Icons.Users size={18} /> จัดการผู้ใช้งาน
                 </a>
              </li>
            )}
            <li className="nav-item">
              <a href="#" className="nav-link" onClick={() => window.location.reload()}>
                <Icons.LogOut size={18} /> รีเซ็ตระบบ
              </a>
            </li>
          </ul>
        </aside>

        <div className="main-content">
          <PageHeader />

          <div style={{ padding: '24px' }}>
            {currentPage === 'users' ? (
                <UserManagementPage />
            ) : currentPage === 'map' ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ margin: 0 }}>Asset Map Dashboard</h2>
                  <div style={{ position: 'relative' }}>
                    <Icons.Search style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} size={18} />
                    <input type="text" className="search-input" placeholder="ค้นหาครุภัณฑ์..." />
                  </div>
                </div>

                <div className="kpi-grid">
                  <KpiBox label="ทั้งหมด" value={kpi.total} color="#3b82f6" />
                  <KpiBox label="ปกติ" value={kpi.active} color="#166534" />
                  <KpiBox label="ตรวจสอบ" value={kpi.warning} color="#f59e0b" />
                  <KpiBox label="จำหน่าย/เสีย" value={kpi.expired} color="#ef4444" />
                </div>

                <div style={{ height: '600px', position: 'relative' }}>
                  
                  {/* แถบแจ้งเตือน User View Only */}
                  {isViewOnly && (
                    <div style={{
                       position: 'absolute', top: 0, left: 0, right: 0, 
                       background: '#fffbeb', color: '#b45309', 
                       padding: '8px 12px', fontSize: '0.85rem', fontWeight: 'bold',
                       display: 'flex', alignItems: 'center', gap: '8px', zIndex: 100,
                       borderBottom: '1px solid #fcd34d'
                    }}>
                       <Icons.Lock size={14} /> คุณอยู่ในโหมด "ผู้ใช้งานทั่วไป" - สามารถดูข้อมูลได้เท่านั้น ไม่สามารถแก้ไขหรือเพิ่มข้อมูลได้
                    </div>
                  )}

                  <div className="map-card" style={{ paddingTop: isViewOnly ? '40px' : '0' }}>
                    <div className="filter-bar" style={{ top: isViewOnly ? '55px' : '15px' }}>
                      <button 
                        className={`filter-btn ${mapStyle === 'street' ? 'active' : ''}`} 
                        onClick={() => setMapStyle('street')}
                        style={{marginRight: '10px'}}
                      >
                         <Icons.Map size={12} style={{marginRight: 4}}/> แผนที่ถนน
                      </button>
                      <button 
                        className={`filter-btn ${mapStyle === 'satellite' ? 'active' : ''}`} 
                        onClick={() => setMapStyle('satellite')}
                        style={{marginRight: '20px'}}
                      >
                         <Icons.Layers size={12} style={{marginRight: 4}}/> ดาวเทียม
                      </button>

                      <div style={{display:'inline-block', width:'1px', height:'14px', background:'#ddd', verticalAlign:'middle', marginRight:'20px'}}></div>

                      <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
                      <button className={`filter-btn ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>Normal</button>
                      <button className={`filter-btn ${filter === 'warning' ? 'active' : ''}`} onClick={() => setFilter('warning')}>Warning</button>
                      <button className={`filter-btn ${filter === 'expired' ? 'active' : ''}`} onClick={() => setFilter('expired')}>Expired</button>
                    </div>
                    {loading ? (
                      <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%'}}>Loading Data...</div>
                    ) : (
                      <LeafletMap 
                        locations={locationCoords} 
                        assets={assets} 
                        filter={filter} 
                        selectedLocationName={selectedLocation}
                        onSelectLocation={handleSelectLocation} 
                        mapStyle={mapStyle}
                      />
                    )}
                  </div>

                  <div className={`map-sidebar ${selectedLocation ? 'open' : ''}`}>
                    <div className="sidebar-header">
                      <h3 style={{ margin: 0 }}>{selectedLocation}</h3>
                      <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setSelectedLocation(null)}>
                        <Icons.X size={20} />
                      </button>
                    </div>
                    <div className="sidebar-content">
                      <div style={{ marginBottom: '15px', color: '#64748b', fontSize: '0.9rem' }}>
                        รายการครุภัณฑ์ ({sidebarItems.length})
                      </div>
                      {sidebarItems.map(item => (
                        <div key={item.id} className="item-row">
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.name}</div>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{item.asset_code}</div>
                          </div>
                          <span className={`status-badge ${getStatusClass(item.status || 'Active')}`}>
                            {item.status || 'Active'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {isViewOnly && (
                    <div style={{
                       background: '#fffbeb', color: '#b45309', 
                       padding: '12px', borderRadius: '8px', marginBottom: '20px',
                       display: 'flex', alignItems: 'center', gap: '10px',
                       border: '1px solid #fcd34d'
                    }}>
                       <Icons.Lock size={18} /> 
                       <strong>View Only Mode:</strong> คุณไม่มีสิทธิ์ในการเพิ่ม แก้ไข หรือลบข้อมูล
                    </div>
                )}

                {/* แสดงฟอร์มเฉพาะถ้ามีสิทธิ์ (Admin/SubAdmin) */}
                {canEdit && (
                  <AssetForm 
                    formData={formData} 
                    onChange={handleInputChange} 
                    onSubmit={handleSubmit} 
                    onCancel={() => { setEditingId(null); setFormData(initialForm); }} 
                    categories={categories}
                    isEditing={!!editingId}
                    onLocationSelect={handleLocationSelect}
                    availableLocations={locationCoords} 
                  />
                )}
                <AssetTable 
                  assets={filteredAssets} 
                  canEdit={canEdit}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  searchTerm={searchTerm}
                  onSearchChange={(e) => setSearchTerm(e.target.value)}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. STYLES
// ==========================================
const DASHBOARD_STYLES = `
  :root { --primary: #0f172a; --accent: #3b82f6; --accent-hover: #2563eb; --text-dark: #1e293b; --text-gray: #64748b; --border: #e2e8f0; --bg-card: #ffffff; --bg-page: #f1f5f9; --danger: #ef4444; --warning: #f59e0b; --success: #10b981; }
  .page-wrapper { padding: 0; max-width: 100%; margin: 0 auto; font-family: 'Sarabun', sans-serif; animation: fadeIn 0.5s ease-out; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  
  .section-header { margin-bottom: 25px; display: flex; justify-content: space-between; align-items: center; background-color: var(--bg-card); padding: 20px 30px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); border: 1px solid var(--border); border-left: 6px solid var(--accent); }
  .header-left { display: flex; align-items: center; gap: 20px; }
  .dashboard-logo { height: 50px; width: auto; object-fit: contain; transition: transform 0.3s ease; }
  .dashboard-logo:hover { transform: scale(1.05); }
  .section-title { font-size: 1.5rem; font-weight: 700; color: var(--text-dark); margin: 0; line-height: 1.2; }
  .section-subtitle { color: var(--text-gray); font-size: 0.9rem; margin-top: 2px; }
  
  .header-right { display: flex; align-items: center; }
  
  .card { background: var(--bg-card); border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); border: 1px solid var(--border); padding: 25px; margin-bottom: 30px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 1px solid var(--border); flex-wrap: wrap; gap: 15px; }
  .card-title-text { font-size: 1.1rem; font-weight: 600; color: var(--primary); display: flex; align-items: center; gap: 10px; }
  .card-icon-bg { background-color: #eff6ff; color: var(--accent); width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; }

  .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; }
  .form-group { display: flex; flex-direction: column; gap: 6px; }
  .form-group label { font-size: 0.9rem; color: var(--text-gray); font-weight: 500; }
  .form-control { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.95rem; box-sizing: border-box; transition: all 0.2s; font-family: 'Sarabun', sans-serif; background-color: #f8fafc; }
  .form-control:focus { outline: none; border-color: var(--accent); background-color: #fff; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15); }

  .btn-area { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; padding-top: 15px; border-top: 1px dashed var(--border); }
  .btn { padding: 10px 20px; border: none; border-radius: 6px; font-size: 0.9rem; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 8px; font-family: 'Sarabun', sans-serif; transition: all 0.2s; white-space: nowrap; }
  .btn-primary { background-color: var(--accent); color: white; }
  .btn-primary:hover { background-color: var(--accent-hover); transform: translateY(-1px); }
  .btn-secondary { background-color: #fff; color: var(--text-gray); border: 1px solid #cbd5e1; }
  .btn-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; color: var(--text-dark); }
  .btn-outline { background-color: white; border: 1px solid var(--accent); color: var(--accent); }
  .btn-outline:hover { background-color: #eff6ff; }
  .btn-action { width: 32px; height: 32px; padding: 0; border-radius: 6px; display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; transition: all 0.2s; }
  .btn-edit { background-color: #eff6ff; color: var(--accent); border: 1px solid #dbeafe; }
  .btn-edit:hover { background-color: #dbeafe; transform: scale(1.05); }
  .btn-delete { background-color: #fef2f2; color: var(--danger); border: 1px solid #fee2e2; }
  .btn-delete:hover { background-color: #fee2e2; transform: scale(1.05); }
  .btn-close { background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #94a3b8; }

  .toggle-switch { position: relative; display: inline-block; width: 40px; height: 20px; }
  .toggle-switch input { opacity: 0; width: 0; height: 0; }
  .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; }
  .slider:before { position: absolute; content: ""; height: 16px; width: 16px; left: 2px; bottom: 2px; background-color: white; transition: .4s; }
  input:checked + .slider { background-color: #3b82f6; }
  input:checked + .slider:before { transform: translateX(20px); }
  .slider.round { border-radius: 34px; }
  .slider.round:before { border-radius: 50%; }

  .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; animation: fadeIn 0.2s; }
  .modal-content { background: white; padding: 0; border-radius: 12px; width: 90%; max-width: 600px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); overflow: hidden; display: flex; flex-direction: column; }
  .modal-header { padding: 15px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
  .modal-header h3 { margin: 0; font-size: 1.1rem; color: var(--primary); display: flex; align-items: center; gap: 8px; }
  .modal-body { padding: 20px; }
  .modal-footer { padding: 15px 20px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 10px; background: #f8fafc; }

  .search-wrapper { position: relative; width: 100%; max-width: 250px; }
  .search-input { width: 100%; padding: 9px 12px 9px 35px; border: 1px solid #cbd5e1; border-radius: 20px; font-size: 0.95rem; outline: none; font-family: 'Sarabun', sans-serif; transition: all 0.3s; background-color: #f8fafc; box-sizing: border-box; }
  .search-input:focus { border-color: var(--accent); background-color: #fff; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
  .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.9rem; pointer-events: none; }
  .table-container { border-radius: 12px; overflow: hidden; border: 1px solid var(--border); }
  .data-table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
  .data-table th { text-align: left; padding: 14px 16px; background-color: #f8fafc; color: var(--text-gray); font-weight: 700; border-bottom: 1px solid var(--border); text-transform: uppercase; font-size: 0.85rem; letter-spacing: 0.5px; white-space: nowrap; }
  .data-table td { padding: 14px 16px; border-bottom: 1px solid #f1f5f9; color: var(--text-dark); vertical-align: middle; }
  .data-table tr:last-child td { border-bottom: none; }
  .data-table tr { transition: background-color 0.2s; }
  .data-table tr:hover { background-color: #f8fafc; }

  .badge-code { background-color: #eff6ff; color: #1d4ed8; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-weight: 600; font-size: 0.9rem; border: 1px solid #dbeafe; display: inline-block; }
  .empty-state { text-align: center; padding: 60px; color: #94a3b8; }
  .empty-state i { font-size: 3.5rem; margin-bottom: 15px; opacity: 0.4; }
  .status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; white-space: nowrap; border: 1px solid transparent; }
  .status-good { background-color: #ecfdf5; color: var(--success); border-color: #d1fae5; }
  .status-warning { background-color: #fffbeb; color: var(--warning); border-color: #fef3c7; }
  .status-expired { background-color: #fef2f2; color: var(--danger); border-color: #fee2e2; }
  .days-remaining { font-size: 0.75rem; display: block; margin-top: 2px; font-weight: 500; }
  .text-danger { color: var(--danger); }
  .text-warning { color: var(--warning); }
  .text-muted { color: var(--text-gray); }
  i { font-style: normal; }
  
  .app-container { display: grid; grid-template-columns: 280px 1fr; min-height: 100vh; }
  .sidebar { background-color: #0f172a; color: #cbd5e1; display: flex; flex-direction: column; height: 100vh; position: sticky; top: 0; }
  .sidebar-brand { padding: 20px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.1); font-weight: bold; color: white; font-size: 1.2rem; }
  .nav-menu { list-style: none; padding: 20px 10px; margin: 0; }
  .nav-item { margin-bottom: 5px; }
  .nav-link { display: flex; align-items: center; gap: 12px; padding: 12px 15px; color: #cbd5e1; text-decoration: none; border-radius: 8px; cursor: pointer; transition: all 0.2s; }
  .nav-link:hover { background: rgba(255,255,255,0.1); color: white; }
  .nav-link.active { background: #3b82f6; color: white; }
  .main-content { overflow-y: auto; height: 100vh; }
  .top-header { background: white; padding: 15px 30px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 40; }
  
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 24px; }
  .kpi-card { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; position: relative; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
  .kpi-value { font-size: 2rem; font-weight: bold; margin: 10px 0 0 0; }
  .kpi-label { font-size: 0.9rem; color: #64748b; }
  .filter-bar { position: absolute; top: 15px; left: 15px; z-index: 1000; display: flex; gap: 8px; }
  .filter-btn { padding: 6px 12px; border-radius: 20px; border: none; font-size: 0.85rem; font-weight: 600; cursor: pointer; background: white; color: #334155; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: all 0.2s; }
  .filter-btn.active { background: #3b82f6; color: white; }
  
  .map-card { background: white; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); height: 100%; position: relative; overflow: hidden; border: 1px solid #e2e8f0; }
  .map-sidebar { position: absolute; top: 0; right: 0; bottom: 0; width: 350px; background: white; border-left: 1px solid #e2e8f0; z-index: 1000; transform: translateX(100%); transition: transform 0.3s ease; display: flex; flex-direction: column; }
  .map-sidebar.open { transform: translateX(0); }
  .sidebar-header { padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
  .sidebar-content { flex: 1; overflow-y: auto; padding: 20px; }
  .item-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
`;

export default function App() {
  return (
    <AuthProvider>
      <DashboardContent />
    </AuthProvider>
  );
}