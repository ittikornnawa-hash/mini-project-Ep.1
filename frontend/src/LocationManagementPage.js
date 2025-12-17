import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';

// ใช้ CSS ชุดเดียวกับ DashboardPage เพื่อความเหมือนกัน
const styles = `
  :root {
    --primary: #0f172a;      /* Navy Dark */
    --accent: #3b82f6;       /* Blue 500 */
    --text-dark: #1e293b;    
    --text-gray: #64748b;    
    --border: #e2e8f0;      
    --bg-card: #ffffff;
  }

  .page-wrapper {
    padding: 30px;
    max-width: 1000px;
    margin: 0 auto;
    animation: fadeIn 0.5s ease-out;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .page-header {
    margin-bottom: 25px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .page-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--primary);
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .page-subtitle { color: var(--text-gray); font-size: 0.95rem; margin-top: 5px; }

  /* Card Styles */
  .card {
    background: var(--bg-card);
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    border: 1px solid var(--border);
    padding: 25px;
    margin-bottom: 30px;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  
  .card:hover {
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  }

  .card-header {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--primary);
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* Form */
  .form-row {
    display: flex;
    gap: 15px;
    align-items: flex-end; 
  }

  .form-group {
    flex-grow: 1;
  }

  .form-group label {
    display: block;
    font-size: 0.9rem;
    color: var(--text-gray);
    margin-bottom: 6px;
    font-weight: 500;
  }

  .form-control {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 0.95rem;
    box-sizing: border-box;
    transition: border-color 0.2s;
    font-family: 'Sarabun', sans-serif;
  }
  
  .form-control:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
  }

  /* Buttons */
  .btn {
    padding: 10px 20px;
    border: none;
    border-radius: 6px;
    font-size: 0.95rem;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'Sarabun', sans-serif;
    transition: all 0.2s;
    white-space: nowrap;
  }

  .btn-primary { background-color: var(--accent); color: white; }
  .btn-primary:hover { background-color: #2563eb; transform: translateY(-1px); }
  
  .btn-secondary { background-color: #f1f5f9; color: var(--text-gray); border: 1px solid #e2e8f0; }
  .btn-secondary:hover { background-color: #e2e8f0; }

  .btn-danger { background-color: #fef2f2; color: #ef4444; border: 1px solid #fee2e2; }
  .btn-danger:hover { background-color: #fee2e2; }

  .btn-action { width: 34px; height: 34px; padding: 0; justify-content: center; border-radius: 6px; }

  /* Table */
  .table-container {
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--border);
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.95rem;
  }

  .data-table th {
    text-align: left;
    padding: 12px 20px;
    background-color: #f8fafc;
    color: var(--text-gray);
    font-weight: 600;
    border-bottom: 1px solid var(--border);
  }

  .data-table td {
    padding: 12px 20px;
    border-bottom: 1px solid var(--border);
    color: var(--text-dark);
  }

  .data-table tr:last-child td { border-bottom: none; }
  .data-table tr:hover { background-color: #f8fafc; }

  .badge-id {
    background-color: #f1f5f9;
    color: var(--text-gray);
    padding: 2px 8px;
    border-radius: 4px;
    font-family: monospace;
    font-size: 0.85rem;
    border: 1px solid #e2e8f0;
  }
  
  .empty-state {
    text-align: center;
    padding: 40px;
    color: var(--text-gray);
  }
  .empty-state i { font-size: 3rem; margin-bottom: 10px; opacity: 0.4; }
`;

const API_URL = 'http://localhost:8081';

function CategoryManager({ title, apiEndpoint, icon }) {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const navigate = useNavigate();

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('token');
    return { headers: { 'Authorization': `Bearer ${token}` } };
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    navigate('/');
  }, [navigate]);

  const fetchItems = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/categories`, getAuthHeaders());
      if (apiEndpoint === 'brands') setItems(response.data.brands);
      if (apiEndpoint === 'types') setItems(response.data.types);
    } catch (error) {
      if (error.response?.status === 401) handleLogout();
    }
  }, [apiEndpoint, getAuthHeaders, handleLogout]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/${apiEndpoint}`, { name }, getAuthHeaders());
      setName('');
      fetchItems(); 
      
      Swal.fire({
        icon: 'success',
        title: 'เพิ่มข้อมูลสำเร็จ',
        text: `เพิ่ม ${title} เรียบร้อยแล้ว`,
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'อาจมีชื่อซ้ำ หรือปัญหาการเชื่อมต่อ',
        confirmButtonColor: '#d33'
      });
    }
  };

  const handleDelete = async (id) => {
    Swal.fire({
      title: 'ยืนยันการลบ?',
      text: "คุณต้องการลบข้อมูลนี้ใช่หรือไม่? หากมีการใช้งานอยู่จะไม่สามารถลบได้",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'ใช่, ลบเลย!',
      cancelButtonText: 'ยกเลิก'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await axios.delete(`${API_URL}/api/${apiEndpoint}/${id}`, getAuthHeaders());
          fetchItems(); 
          Swal.fire(
            'ลบสำเร็จ!',
            'ข้อมูลถูกลบออกจากระบบแล้ว.',
            'success'
          )
        } catch (error) {
          Swal.fire(
            'ลบไม่สำเร็จ!',
            `อาจมีครุภัณฑ์กำลังใช้งาน ${title} นี้อยู่`,
            'error'
          )
        }
      }
    })
  };

  return (
    <div className="page-wrapper">
      <style>{styles}</style>
      
      <div className="page-header">
        <div>
          <div className="page-title">
            <i className={`fas ${icon}`}></i> จัดการข้อมูล{title}
          </div>
          <div className="page-subtitle">เพิ่ม หรือลบข้อมูล{title}ในระบบ</div>
        </div>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary">
          <i className="fas fa-arrow-left"></i> กลับหน้าหลัก
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
            <i className="fas fa-plus-circle" style={{color:'var(--accent)'}}></i> เพิ่ม{title}ใหม่
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>ชื่อ{title}</label>
              <input 
                className="form-control" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder={`ระบุชื่อ${title}...`} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <i className="fas fa-save"></i> บันทึก
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
            <i className="fas fa-list"></i> รายการทั้งหมด ({items.length})
          </div>
        </div>
        <div className="table-container">
          {items.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '15%' }}>ID</th>
                  <th>ชื่อ {title}</th>
                  <th style={{ width: '15%', textAlign:'center' }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td><span className="badge-id">#{item.id}</span></td>
                    <td style={{fontWeight:'500', color:'#334155'}}>{item.name}</td>
                    <td style={{textAlign:'center'}}>
                      <div style={{display:'flex', justifyContent:'center'}}>
                        <button onClick={() => handleDelete(item.id)} className="btn btn-action btn-danger" title="ลบ">
                          <i className="fas fa-trash-alt"></i> 
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <i className="fas fa-folder-open"></i>
              <p>ยังไม่มีข้อมูลในระบบ</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BrandManagementPage() {
  return <CategoryManager title="ยี่ห้อ" apiEndpoint="brands" icon="fa-copyright" />;
}
export function TypeManagementPage() {
  return <CategoryManager title="ประเภท" apiEndpoint="types" icon="fa-layer-group" />;
}