import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext'; 
import Swal from 'sweetalert2'; // Import SweetAlert2

const LOGO_URL = "https://huso.psu.ac.th/th/wp-content/uploads/2023/04/PSU_Logo_text_Eng_Color_2.png";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600&display=swap');
  @import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css');

  body {
    margin: 0;
    font-family: 'Sarabun', sans-serif;
    background-color: #f8fafc;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    background-image: radial-gradient(#e2e8f0 1px, transparent 1px);
    background-size: 20px 20px;
  }

  .login-card {
    background: white;
    width: 100%;
    max-width: 400px;
    padding: 40px;
    border-radius: 12px;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    text-align: center;
    border-top: 6px solid #0035ad; /* สีน้ำเงิน PSU */
  }

  .logo-container {
    margin-bottom: 25px;
    padding-bottom: 20px;
    border-bottom: 1px solid #f1f5f9;
  }

  .logo-img {
    max-width: 240px; /* ขนาดโลโก้ในหน้า Login */
    height: auto;
  }

  .login-title {
    font-size: 1.1rem;
    font-weight: 600;
    color: #1e293b;
    margin-bottom: 25px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }

  .form-group {
    margin-bottom: 20px;
    text-align: left;
  }

  .form-label {
    display: block;
    font-size: 0.9rem;
    font-weight: 500;
    color: #475569;
    margin-bottom: 8px;
  }

  .input-wrapper {
    position: relative;
  }

  .input-wrapper i {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: #94a3b8;
  }

  .form-input {
    width: 100%;
    padding: 12px 12px 12px 40px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-size: 1rem;
    box-sizing: border-box;
    transition: all 0.2s;
    background-color: #f8fafc;
  }

  .form-input:focus {
    outline: none;
    border-color: #3b82f6;
    background-color: #fff;
    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
  }

  .btn-login {
    width: 100%;
    padding: 14px;
    background-color: #0035ad; /* สีน้ำเงิน PSU */
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
    margin-top: 10px;
  }

  .btn-login:hover {
    background-color: #1e40af;
  }
  
  .btn-login:disabled {
    background-color: #94a3b8;
    cursor: not-allowed;
  }

  /* สไตล์สำหรับลิงก์สมัครสมาชิก */
  .register-link {
    margin-top: 20px;
    font-size: 0.9rem;
    color: #64748b;
  }

  .register-link a {
    color: #3b82f6;
    text-decoration: none;
    font-weight: 600;
    margin-left: 5px;
    transition: color 0.2s;
  }

  .register-link a:hover {
    color: #1e40af;
    text-decoration: underline;
  }
`;

const API_URL = 'http://localhost:8081';

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); 
  const navigate = useNavigate();
  const { login } = useAuth(); 

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/login`, { username, password });
      login(response.data.token); 
      
      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
        didOpen: (toast) => {
          toast.addEventListener('mouseenter', Swal.stopTimer)
          toast.addEventListener('mouseleave', Swal.resumeTimer)
        }
      })
      
      Toast.fire({
        icon: 'success',
        title: 'เข้าสู่ระบบสำเร็จ'
      })

      navigate('/dashboard');
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เข้าสู่ระบบไม่สำเร็จ',
        text: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
        confirmButtonColor: '#0035ad',
        confirmButtonText: 'ตกลง'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{styles}</style>
      
      <div className="login-card">
        <div className="logo-container">
          <img src={LOGO_URL} alt="PSU Logo" className="logo-img" />
        </div>
        
        <div className="login-title">ลงชื่อเข้าใช้งานระบบ</div>
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">ชื่อผู้ใช้งาน</label>
            <div className="input-wrapper">
              <i className="fas fa-user"></i>
              <input 
                className="form-input"
                type="text" 
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                required 
                disabled={loading}
                placeholder="Username"
              />
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">รหัสผ่าน</label>
            <div className="input-wrapper">
              <i className="fas fa-lock"></i>
              <input 
                className="form-input"
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                disabled={loading}
                placeholder="Password"
              />
            </div>
          </div>
          
          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* [NEW] ส่วนลิงก์สมัครสมาชิก */}
        <div className="register-link">
          ยังไม่มีบัญชีผู้ใช้? 
          <Link to="/register">ลงทะเบียนใหม่</Link>
        </div>

      </div>
    </>
  );
}

export default LoginPage;