import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios'; // เพิ่ม axios

const AuthContext = createContext(null);
const API_URL = 'http://localhost:8081';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setUser({ 
          username: decoded.username, 
          role: decoded.role 
        });
      } catch (e) {
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const login = (token) => {
    localStorage.setItem('token', token);
    const decoded = jwtDecode(token);
    setUser({ 
        username: decoded.username, 
        role: decoded.role 
    });
  };

  // [NEW] ฟังก์ชัน Register
  const register = async (username, password) => {
    try {
      await axios.post(`${API_URL}/api/register`, { username, password });
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'การสมัครสมาชิกผิดพลาด' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);