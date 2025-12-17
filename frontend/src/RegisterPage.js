import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext'; 
import Swal from 'sweetalert2';

const LOGO_URL = "https://huso.psu.ac.th/th/wp-content/uploads/2023/04/PSU_Logo_text_Eng_Color_2.png";

const styles = `
  /* (ใช้สไตล์เดียวกับ LoginPage เพื่อความสวยงาม) */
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
    background: white; width: 100%; max-width: 400px; padding: 40px;
    border-radius: 12px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
    text-align: center; border-top: 6px solid #0035ad;
  }
  .logo-img { max-width: 240px; margin-bottom: 20px; }
  .login-title { font-size: 1.3rem; font-weight: 600; color: #1e293b; margin-bottom: 25px; }
  .form-group { margin-bottom: 20px; text-align: left; }
  .form-label { display: block; font-size: 0.9rem; font-weight: 500; color: #475569; margin-bottom: 8px; }
  .input-wrapper { position: relative; }
  .input-wrapper i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .form-input {
    width: 100%; padding: 12px 12px 12px 40px; border: 1px solid #cbd5e1;
    border-radius: 8px; font-size: 1rem; box-sizing: border-box; background-color: #f8fafc;
  }
  .form-input:focus { outline: none; border-color: #3b82f6; background-color: #fff; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); }
  .btn-login {
    width: 100%; padding: 14px; background-color: #0035ad; color: white;
    border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer;
    transition: background 0.2s; margin-top: 10px;
  }
  .btn-login:hover { background-color: #1e40af; }
  .link-text { margin-top: 20px; font-size: 0.9rem; color: #64748b; }
  .link-text a { color: #3b82f6; text-decoration: none; font-weight: 600; }
  .link-text a:hover { text-decoration: underline; }
`;

function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const navigate = useNavigate();
  const { register } = useAuth();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      Swal.fire('รหัสผ่านไม่ตรงกัน', 'กรุณากรอกรหัสผ่านให้ตรงกัน', 'warning');
      return;
    }

    const result = await register(username, password);
    if (result.success) {
      Swal.fire('สมัครสมาชิกสำเร็จ', 'กรุณาเข้าสู่ระบบ', 'success').then(() => {
        navigate('/');
      });
    } else {
      Swal.fire('สมัครไม่สำเร็จ', result.message, 'error');
    }
  };

  return (
    <>
      <style>{styles}</style>
      <div className="login-card">
        <img src={LOGO_URL} alt="PSU Logo" className="logo-img" />
        <div className="login-title">สมัครสมาชิก</div>
        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label className="form-label">ชื่อผู้ใช้งาน</label>
            <div className="input-wrapper">
              <i className="fas fa-user"></i>
              <input className="form-input" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="ตั้งชื่อผู้ใช้งาน" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">รหัสผ่าน</label>
            <div className="input-wrapper">
              <i className="fas fa-lock"></i>
              <input className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="ตั้งรหัสผ่าน" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">ยืนยันรหัสผ่าน</label>
            <div className="input-wrapper">
              <i className="fas fa-check-circle"></i>
              <input className="form-input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="ยืนยันรหัสผ่าน" />
            </div>
          </div>
          <button type="submit" className="btn-login">สมัครสมาชิก</button>
          <div className="link-text">มีบัญชีอยู่แล้ว? <Link to="/">เข้าสู่ระบบ</Link></div>
        </form>
      </div>
    </>
  );
}

export default RegisterPage;