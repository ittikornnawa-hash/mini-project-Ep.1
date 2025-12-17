// --- 1. IMPORT LIBRARIES ---
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const jwt = require('jsonwebtoken');

// --- 2. INITIALIZE APP ---
const app = express();
app.use(cors()); 
app.use(express.json()); 

// --- 3. DATABASE CONNECTION ---
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', 
  database: 'inventory_db2' 
});

db.connect(err => {
  if (err) {
    console.error('!!! FATAL DATABASE ERROR !!!', err);
    return;
  }
  console.log('✅ Connected to MySQL database: inventory_db2');
});

// --- Helper Function: Upsert Location ---
// ฟังก์ชันสำหรับ เพิ่ม หรือ อัปเดต Location อัตโนมัติ
const upsertLocation = (location_name, latitude, longitude) => {
  if (!location_name) return;
  
  // เช็คว่ามีสถานที่นี้หรือยัง
  const checkSql = "SELECT id FROM locations WHERE location_name = ?";
  db.query(checkSql, [location_name], (err, results) => {
    if (err) return console.error("Location check error:", err);

    if (results.length > 0) {
      // มีแล้ว -> อัปเดตพิกัด (เผื่อมีการแก้ไข)
      if (latitude && longitude) {
        const updateSql = "UPDATE locations SET latitude = ?, longitude = ? WHERE location_name = ?";
        db.query(updateSql, [latitude, longitude, location_name], (err) => {
           if (err) console.error("Location update error:", err);
        });
      }
    } else {
      // ยังไม่มี -> เพิ่มใหม่
      const insertSql = "INSERT INTO locations (location_name, latitude, longitude) VALUES (?, ?, ?)";
      db.query(insertSql, [location_name, latitude, longitude], (err) => {
         if (err) console.error("Location insert error:", err);
      });
    }
  });
};

// --- 4. MIDDLEWARE ---
const verifyToken = (req, res, next) => next(); 
const verifyAdmin = (req, res, next) => next();

// --- 5. AUTHENTICATION API ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = "SELECT * FROM users WHERE username = ?";
  db.query(sql, [username], (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (results.length === 0) return res.status(401).json({ message: 'Invalid username or password' });

    const user = results[0];
    if (password !== user.password) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role, username: user.username }, 
      'YOUR_SECRET_KEY', 
      { expiresIn: '24h' }
    );
    res.json({ message: 'Login successful', token: token });
  });
});

// --- 6. ASSETS API ---

app.get('/api/assets', (req, res) => {
  const sql = `
    SELECT a.*,
           t.name AS type_name, b.name AS brand_name
    FROM assets a
    LEFT JOIN asset_types t ON a.type_id = t.id
    LEFT JOIN brands b ON a.brand_id = b.id
    ORDER BY a.id DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json(results);
  });
});

app.post('/api/assets', (req, res) => {
  const { asset_code, name, type_id, brand_id, location_name, latitude, longitude, purchase_date, expire_date, price, status } = req.body;
  
  // 1. บันทึก Asset
  const sql = `INSERT INTO assets 
    (asset_code, name, type_id, brand_id, location_name, latitude, longitude, purchase_date, expire_date, price, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
  db.query(sql, [asset_code, name, type_id, brand_id, location_name, latitude, longitude, purchase_date, expire_date, price, status || 'Active'], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Error creating asset' });
    }
    
    // 2. [AUTO SAVE] บันทึก Location ไปพร้อมกันเลย
    upsertLocation(location_name, latitude, longitude);

    res.status(201).json({ message: 'Asset created', assetId: result.insertId });
  });
});

app.put('/api/assets/:id', (req, res) => {
  const { id } = req.params;
  const { asset_code, name, type_id, brand_id, location_name, latitude, longitude, purchase_date, expire_date, price, status } = req.body;
  
  const sql = `UPDATE assets SET 
    asset_code = ?, name = ?, type_id = ?, brand_id = ?, location_name = ?, 
    latitude = ?, longitude = ?, 
    purchase_date = ?, expire_date = ?, price = ?, status = ? 
    WHERE id = ?`;
    
  db.query(sql, [asset_code, name, type_id, brand_id, location_name, latitude, longitude, purchase_date, expire_date, price, status, id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Error updating asset' });
    }

    // 2. [AUTO SAVE] อัปเดต Location ด้วย
    upsertLocation(location_name, latitude, longitude);

    res.json({ message: 'Asset updated' });
  });
});

app.delete('/api/assets/:id', (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM assets WHERE id = ?";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ message: 'Error deleting asset' });
    res.json({ message: 'Asset deleted' });
  });
});

// --- 7. CATEGORIES API ---
app.get('/api/categories', async (req, res) => {
  try {
    const [types] = await db.promise().query("SELECT * FROM asset_types");
    const [brands] = await db.promise().query("SELECT * FROM brands");
    res.json({ types, brands });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// --- 8. LOCATIONS API ---
app.get('/api/locations', (req, res) => {
  const sql = "SELECT * FROM locations ORDER BY location_name ASC";
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Server error fetching locations' });
    }
    res.json(results);
  });
});

// --- 9. START SERVER ---
const PORT = 8081;
app.listen(PORT, () => {
  console.log(`🚀 Backend server is running on http://localhost:${PORT}`);
});