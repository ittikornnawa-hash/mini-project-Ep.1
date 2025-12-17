import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Layout, Map as MapIcon, Box, Search, DollarSign, Building, X, List, Layers, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';

// --- Configuration ---
const API_URL = 'http://localhost:8081'; 

// พิกัดเริ่มต้น: ลานพระบิดา ม.อ. หาดใหญ่ (Center)
const DEFAULT_CENTER = [7.0084, 100.4983];

// --- Helper Components ---
const AssetCard = ({ asset }) => {
  // คำนวณสถานะครุภัณฑ์ (ถ้าไม่มี field status ให้คำนวณจาก expire_date)
  let status = asset.status;
  if (!status && asset.expire_date) {
    const today = new Date();
    const exp = new Date(asset.expire_date);
    status = exp < today ? 'Expired' : 'Active';
  } else if (!status) {
    status = 'Active';
  }

  const statusColor = 
    status === 'Active' ? 'text-green-600 bg-green-50' : 
    status === 'Warning' ? 'text-yellow-600 bg-yellow-50' : 'text-red-600 bg-red-50';
  
  const StatusIcon = 
    status === 'Active' ? CheckCircle : 
    status === 'Warning' ? AlertTriangle : X;

  return (
    <div className="flex items-center justify-between p-3 mb-2 bg-white border border-gray-100 rounded-lg shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start space-x-3 overflow-hidden">
        <div className={`p-2 rounded-full flex-shrink-0 ${statusColor}`}>
          <StatusIcon size={16} />
        </div>
        <div className="min-w-0">
          <h4 className="font-medium text-gray-800 text-sm truncate">{asset.name}</h4>
          <p className="text-xs text-gray-500 truncate">{asset.asset_code} • {asset.brand_name || '-'}</p>
        </div>
      </div>
      <div className="text-right flex-shrink-0 ml-2">
        <span className="block font-semibold text-gray-700 text-sm">฿{asset.price ? Number(asset.price).toLocaleString() : '0'}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor} border border-opacity-20`}>
          {status}
        </span>
      </div>
    </div>
  );
};

// --- Main Application Component ---

export default function AssetMapSystem() {
  const [buildings, setBuildings] = useState([]); // State สำหรับเก็บข้อมูลตึกจาก API
  const [assetsData, setAssetsData] = useState([]); // State สำหรับเก็บข้อมูลครุภัณฑ์จาก API
  const [selectedLocationName, setSelectedLocationName] = useState(null);
  const [mapStyle, setMapStyle] = useState('street'); 
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersRef = useRef([]);

  // 1. Fetch Data from API (Real Data)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { headers: { 'Authorization': `Bearer ${token}` } };

        // Fetch Locations
        const locRes = await axios.get(`${API_URL}/api/locations`, headers);
        if (locRes.data) {
           // แปลงข้อมูล Location ให้เป็น Format ที่ Map ต้องการ
           const formattedBuildings = locRes.data.map(loc => ({
             id: loc.id,
             name: loc.location_name,
             lat: parseFloat(loc.latitude),
             lng: parseFloat(loc.longitude),
             description: loc.description || 'สถานที่ราชการ',
             color: '#3B82F6' // Default color
           })).filter(b => !isNaN(b.lat) && !isNaN(b.lng)); // กรองเฉพาะที่มีพิกัดถูกต้อง
           
           setBuildings(formattedBuildings);
        }

        // Fetch Assets
        const assetRes = await axios.get(`${API_URL}/api/assets`, headers);
        if (assetRes.data) {
           setAssetsData(assetRes.data);
        }

      } catch (error) {
        console.error("Error fetching data:", error);
        // Fallback Mock Data กรณีต่อ API ไม่ได้ เพื่อให้เห็นผลลัพธ์
        const mockFallback = [
           { id: 1, name: 'สำนักงานอธิการบดี ชั้น 2', lat: 7.0086, lng: 100.4981, color: '#3B82F6', description: 'สนอ.' },
           { id: 2, name: 'ศูนย์คอมพิวเตอร์', lat: 7.0076, lng: 100.4988, color: '#10B981', description: 'Computer Center' },
           { id: 3, name: 'หอสมุดคุณหญิงหลงฯ', lat: 7.0092, lng: 100.4993, color: '#8B5CF6', description: 'Library' }
        ];
        setBuildings(mockFallback);
      }
    };

    fetchData();
  }, []);

  // 2. Load Leaflet Script Safely
  useEffect(() => {
    if (document.getElementById('leaflet-css')) {
        setIsMapReady(true);
        return;
    }

    const link = document.createElement('link');
    link.id = 'leaflet-css';
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.crossOrigin = "anonymous"; // Important fix for Script Error
    script.onload = () => setIsMapReady(true);
    document.body.appendChild(script);
  }, []);

  // 3. Initialize Map
  useEffect(() => {
    if (!isMapReady || !mapContainerRef.current) return;

    if (!mapInstanceRef.current && window.L) {
      // Create Map centered at PSU Hat Yai
      const map = window.L.map(mapContainerRef.current, {
        zoomControl: false
      }).setView(DEFAULT_CENTER, 16);

      mapInstanceRef.current = map;

      // Add Tile Layer
      addTileLayer(map, mapStyle);
    }
  }, [isMapReady]);

  // Handle Map Style Changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    addTileLayer(mapInstanceRef.current, mapStyle);
  }, [mapStyle]);

  // Helper to switch tile layers
  const addTileLayer = (map, style) => {
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url = style === 'street' 
      ? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

    const attribution = style === 'street'
      ? '&copy; OpenStreetMap contributors'
      : 'Tiles &copy; Esri';

    const layer = window.L.tileLayer(url, { attribution }).addTo(map);
    tileLayerRef.current = layer;
  };

  // 4. Handle Markers & Selection (Core Logic)
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L || buildings.length === 0) return;

    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    buildings.forEach(building => {
      const isSelected = selectedLocationName === building.name;
      
      // Count assets in this building (Match by location_name or id)
      const assetCount = assetsData.filter(a => 
        a.location_name === building.name || a.location_id === building.id
      ).length;

      const marker = window.L.circleMarker([building.lat, building.lng], {
        color: 'white',
        fillColor: building.color || '#3B82F6',
        fillOpacity: 0.9,
        weight: 3,
        radius: isSelected ? 18 : 12
      }).addTo(map);

      // Tooltip logic
      marker.bindTooltip(
        `<div style="text-align: center; font-family: sans-serif;">
           <strong>${building.name}</strong><br/>
           <span style="font-size: 11px; color: #555;">${assetCount} รายการ</span>
         </div>`, 
        { direction: 'top', offset: [0, -10], opacity: 0.9, permanent: false }
      );

      marker.on('click', () => {
        setSelectedLocationName(building.name);
        setSidebarOpen(true);
        map.flyTo([building.lat, building.lng], 18, { duration: 1 });
      });

      markersRef.current.push(marker);
    });

  }, [isMapReady, buildings, assetsData, selectedLocationName, mapStyle]); 

  // 5. Data Filtering Logic for Sidebar
  const filteredAssets = useMemo(() => {
    let assets = assetsData;
    
    // Filter by selected building
    if (selectedLocationName) {
      assets = assets.filter(a => a.location_name === selectedLocationName);
    }
    
    // Filter by search term
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      assets = assets.filter(a => 
        (a.name && a.name.toLowerCase().includes(lower)) || 
        (a.asset_code && a.asset_code.toLowerCase().includes(lower)) ||
        (a.type_name && a.type_name.toLowerCase().includes(lower))
      );
    }
    return assets;
  }, [assetsData, selectedLocationName, searchTerm]);

  const selectedBuildingInfo = buildings.find(b => b.name === selectedLocationName);
  const totalValue = filteredAssets.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const totalItems = filteredAssets.length;

  return (
    <div className="flex h-screen w-full bg-gray-100 font-sans overflow-hidden">
      
      {/* 1. Sidebar (Asset List & Controls) */}
      <div className={`${sidebarOpen ? 'w-full md:w-96' : 'w-0'} flex-shrink-0 bg-white shadow-xl z-20 transition-all duration-300 flex flex-col border-r border-gray-200 absolute md:relative h-full`}>
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-blue-900 to-blue-700 text-white">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Layout size={20} />
              ระบบจัดการครุภัณฑ์
            </h1>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-white/80 hover:text-white">
              <X size={24} />
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
              <p className="text-xs text-blue-100">จำนวนรายการ</p>
              <p className="text-2xl font-bold">{totalItems}</p>
            </div>
            <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
              <p className="text-xs text-blue-100">มูลค่ารวม</p>
              <p className="text-xl font-bold">฿{(totalValue / 1000).toFixed(1)}k</p>
            </div>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="ค้นหาชื่อ, รหัส, หรือหมวดหมู่..." 
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          {selectedBuildingInfo && (
            <div className="mt-3 flex items-center justify-between bg-blue-50 text-blue-700 px-3 py-2 rounded-md text-sm animate-fade-in-up">
              <span className="font-medium truncate flex items-center gap-2">
                <Building size={14} /> {selectedBuildingInfo.name}
              </span>
              <button 
                onClick={() => setSelectedLocationName(null)}
                className="text-blue-400 hover:text-blue-600"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Asset List */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            รายการทรัพย์สิน ({filteredAssets.length})
          </h3>
          
          {filteredAssets.length > 0 ? (
            filteredAssets.map(asset => (
              <AssetCard key={asset.id} asset={asset} />
            ))
          ) : (
            <div className="text-center py-10 text-gray-400">
              <Box size={40} className="mx-auto mb-2 opacity-50" />
              <p>ไม่พบรายการครุภัณฑ์ในตึกนี้</p>
            </div>
          )}
        </div>
      </div>

      {/* 2. Main Map Area */}
      <div className="flex-1 relative h-full">
        
        {/* Toggle Sidebar Button */}
        {!sidebarOpen && (
          <button 
            onClick={() => setSidebarOpen(true)}
            className="absolute top-4 left-4 z-[1000] bg-white p-2 rounded-lg shadow-lg text-gray-700 hover:bg-gray-50 border border-gray-200"
          >
            <List size={24} />
          </button>
        )}

        {/* Map Style Controls */}
        <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden flex flex-col">
            <button 
              onClick={() => setMapStyle('street')}
              className={`p-2 px-3 text-xs font-medium flex items-center gap-2 ${mapStyle === 'street' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}
            >
              <MapIcon size={14} /> แผนที่ถนน
            </button>
            <div className="h-[1px] bg-gray-200"></div>
            <button 
              onClick={() => setMapStyle('satellite')}
              className={`p-2 px-3 text-xs font-medium flex items-center gap-2 ${mapStyle === 'satellite' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-50'}`}
            >
              <Layers size={14} /> ดาวเทียม
            </button>
          </div>
        </div>

        {/* Leaflet Map Container */}
        <div 
          ref={mapContainerRef} 
          className="w-full h-full bg-gray-200"
          style={{ zIndex: 0 }}
        />

        {/* Building Detail Overlay (Bottom) - Show when sidebar is closed */}
        {selectedBuildingInfo && !sidebarOpen && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-xl shadow-2xl p-4 w-11/12 max-w-md z-[1000] border border-gray-200 animate-fade-in-up">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-bold text-lg text-gray-800">{selectedBuildingInfo.name}</h2>
                <p className="text-sm text-gray-500">{selectedBuildingInfo.description}</p>
              </div>
              <button 
                onClick={() => setSidebarOpen(true)}
                className="text-blue-600 text-sm font-medium hover:underline"
              >
                ดูรายละเอียด
              </button>
            </div>
            <div className="mt-3 flex gap-4 text-sm">
              <div className="flex items-center gap-1 text-gray-600">
                <Box size={16} />
                <span>{filteredAssets.length} รายการ</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600">
                <DollarSign size={16} />
                <span>{totalValue.toLocaleString()} บาท</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}