// File: main-6.js

// Import class Route từ route.js
import { Route } from './route.js';

// Khởi tạo instance của Route để gọi getRouteInstance
// (Trong route.js, bạn đang tạo window.routeInstance = new Route();
// Tuy nhiên, việc tạo instance trong main-6.js là cách tốt hơn cho Module ES6)
const routeInstance = new Route();


// *************** CÁC ĐIỂM CỐ ĐỊNH (Theo yêu cầu mới) ***************
// Điểm A: 21.0012532 (latA), 105.8166275 (lonA)
// Điểm B: 20.9647433 (latB), 105.8272272 (lonB)
// Lưu ý: Các hàm maplibregl thường dùng format [lon, lat]
const FIXED_LAT_A = 21.0012532;
const FIXED_LON_A = 105.8166275;
const FIXED_LAT_B = 20.9647433;
const FIXED_LON_B = 105.8272272;

const FIXED_START_POINT = [FIXED_LON_A, FIXED_LAT_A]; // [lon, lat]
const FIXED_END_POINT = [FIXED_LON_B, FIXED_LAT_B];   // [lon, lat]
// *******************************************************************


// Cấu hình bản đồ
const MAP_CONFIG = {
    initialCenter: [105.8121463, 20.978009], // [lon, lat]
    initialZoom: 16,
    routeColor: '#ed6498',
    routeWidth: 5,
    markerColor: '#FF0000',
    endPointMarkerColor: '#FF0000',
    startPointCircleColor: '#33D14D', // Màu mới cho chấm tròn điểm đầu
    userLocationColor: '#4285F4', // Màu cho vị trí người dùng
    dashedLineColor: '#888888', // Màu cho đường nét đứt
    dashedLineWidth: 3
};


// *************** LOẠI BỎ HÀM fetchRouteData CŨ ***************
// Hàm này được thay thế bằng logic gọi Route.getRouteInstance() trực tiếp
// *************************************************************


// Hàm tính khoảng cách giữa 2 điểm (công thức Haversine) - Giữ nguyên
function calculateDistance(coord1, coord2) {
    const R = 6371; // Bán kính trái đất (km)
    const dLat = (coord2[1] - coord1[1]) * Math.PI / 180;
    const dLon = (coord2[0] - coord1[0]) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(coord1[1] * Math.PI / 180) * Math.cos(coord2[1] * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Hàm tìm điểm gần nhất trên route - Giữ nguyên
function findNearestPointOnRoute(point, routeCoords) {
    let minDistance = Infinity;
    let nearestPoint = routeCoords[0];
    
    if (!routeCoords || routeCoords.length === 0) return point; // Tránh lỗi nếu routeCoords rỗng

    routeCoords.forEach(coord => {
        const distance = calculateDistance(point, coord);
        if (distance < minDistance) {
            minDistance = distance;
            nearestPoint = coord;
        }
    });
    
    return nearestPoint;
}

// Hàm thêm đường nét đứt từ điểm bắt đầu đến route - Giữ nguyên
function addDashedLineFromStartToRoute(map, startPoint, nearestPoint) {
    if (map.getSource('dashed-line-start')) map.removeSource('dashed-line-start');
    if (map.getLayer('dashed-line-start')) map.removeLayer('dashed-line-start');
    
    map.addSource('dashed-line-start', {
        'type': 'geojson',
        'data': {
            'type': 'Feature',
            'geometry': {
                'type': 'LineString',
                'coordinates': [startPoint, nearestPoint]
            }
        }
    });

    map.addLayer({
        'id': 'dashed-line-start',
        'type': 'line',
        'source': 'dashed-line-start',
        'layout': { 
            'line-join': 'round', 
            'line-cap': 'round' 
        },
        'paint': {
            'line-color': MAP_CONFIG.dashedLineColor,
            'line-width': MAP_CONFIG.dashedLineWidth,
            'line-dasharray': [3, 3]
        }
    }, 'route-line');
}

// Hàm thêm đường nét đứt từ route đến điểm kết thúc - Giữ nguyên
function addDashedLineFromRouteToEnd(map, nearestPoint, endPoint) {
    if (map.getSource('dashed-line-end')) map.removeSource('dashed-line-end');
    if (map.getLayer('dashed-line-end')) map.removeLayer('dashed-line-end');

    map.addSource('dashed-line-end', {
        'type': 'geojson',
        'data': {
            'type': 'Feature',
            'geometry': {
                'type': 'LineString',
                'coordinates': [nearestPoint, endPoint]
            }
        }
    });

    map.addLayer({
        'id': 'dashed-line-end',
        'type': 'line',
        'source': 'dashed-line-end',
        'layout': { 
            'line-join': 'round', 
            'line-cap': 'round' 
        },
        'paint': {
            'line-color': MAP_CONFIG.dashedLineColor,
            'line-width': MAP_CONFIG.dashedLineWidth,
            'line-dasharray': [3, 3]
        }
    }, 'route-line');
}

// Hàm thêm marker vị trí người dùng - Giữ nguyên
function addUserLocationMarker(map, userLocation) {
    const el = document.createElement('div');
    el.style.width = '20px';
    el.style.height = '20px';
    el.style.borderRadius = '50%';
    el.style.backgroundColor = MAP_CONFIG.userLocationColor;
    el.style.border = '3px solid white';
    el.style.boxShadow = '0 0 10px rgba(0,0,0,0.3)';
    
    new maplibregl.Marker({ element: el })
        .setLngLat(userLocation)
        .addTo(map);
}

// Khởi tạo và xử lý bản đồ
async function initMap() {
    
    // *************** BẮT ĐẦU SỬA ĐỔI LẤY DỮ LIỆU TUYẾN ĐƯỜNG ***************
    
    let startPoint = FIXED_START_POINT;
    let endPoint = FIXED_END_POINT;
    let routeCoords = null;
    let userLocation = null;
    let mapCenter = startPoint;
    let mapZoom = 17;

    try {
        console.log(`Đang gọi routeInstance.getRouteInstance với tọa độ cố định: [${FIXED_LAT_A}, ${FIXED_LON_A}] -> [${FIXED_LAT_B}, ${FIXED_LON_B}]`);
        
        // Gọi instance method từ route.js
        const routeData = await routeInstance.getRouteInstance(
            FIXED_LAT_A, FIXED_LON_A, 
            FIXED_LAT_B, FIXED_LON_B
        );

        // Xử lý dữ liệu tuyến đường (giống logic cũ)
        if (routeData.routes && routeData.routes.length > 0) {
            const route = routeData.routes[0];
            
            if (route.distance) {
                const distance = route.distance / 1000;
                console.log(`Đã tìm thấy tuyến đường. Tổng quãng đường: ${distance.toFixed(2)} km`);
            }
            
            if (route.geometry && route.geometry.coordinates) {
                routeCoords = route.geometry.coordinates;
            }
        } else {
            console.warn('Không tìm thấy tuyến đường từ xmap.vn route API.');
        }

    } catch (error) {
        console.error("Lỗi khi tải dữ liệu định tuyến:", error);
    }
    
    // *************** KẾT THÚC SỬA ĐỔI LẤY DỮ LIỆU TUYẾN ĐƯỜNG ***************

    
    const map = new maplibregl.Map({
        container: 'map',
        style: 'https://xmap.vn/lib/dark-vietnam.json',
        center: mapCenter,
        zoom: mapZoom
    });

    // Lấy vị trí người dùng - Giữ nguyên
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = [position.coords.longitude, position.coords.latitude];
                console.log('Vị trí người dùng:', userLocation);
                
                if (map.loaded()) {
                    addUserLocationMarker(map, userLocation);
                }
            },
            (error) => {
                console.warn('Không thể lấy vị trí người dùng:', error);
            }
        );
    }

    map.on('load', () => {
        if (routeCoords) {
            // Thêm source cho đường đi
            map.addSource('route', {
                'type': 'geojson',
                'data': {
                    'type': 'Feature',
                    'geometry': {
                        'type': 'LineString',
                        'coordinates': routeCoords
                    }
                }
            });

            // Thêm layer để vẽ đường đi
            map.addLayer({
                'id': 'route-line',
                'type': 'line',
                'source': 'route',
                'layout': { 'line-join': 'round', 'line-cap': 'round' },
                'paint': {
                    'line-color': MAP_CONFIG.routeColor,
                    'line-width': MAP_CONFIG.routeWidth
                }
            });

            // Thêm source và layer cho chấm tròn điểm đầu
            const startPointFeature = {
                'type': 'FeatureCollection',
                'features': [{
                    'type': 'Feature',
                    'geometry': {
                        'type': 'Point',
                        'coordinates': startPoint
                    }
                }]
            };

            map.addSource('start-point', {
                'type': 'geojson',
                'data': startPointFeature
            });

            map.addLayer({
                'id': 'start-circle',
                'type': 'circle',
                'source': 'start-point',
                'paint': {
                    'circle-radius': 8,
                    'circle-color': MAP_CONFIG.startPointCircleColor
                }
            });

            // Thêm đường nét đứt
            const nearestPointToStart = findNearestPointOnRoute(startPoint, routeCoords);
            addDashedLineFromStartToRoute(map, startPoint, nearestPointToStart);

            const nearestPointToEnd = findNearestPointOnRoute(endPoint, routeCoords);
            addDashedLineFromRouteToEnd(map, nearestPointToEnd, endPoint);

            // Gắn marker vào điểm cuối
            new maplibregl.Marker({ color: MAP_CONFIG.endPointMarkerColor })
                .setLngLat(endPoint)
                .addTo(map);

            // Fit bounds để hiển thị toàn bộ tuyến đường
            const bounds = new maplibregl.LngLatBounds();
            routeCoords.forEach(coord => bounds.extend(coord));
            bounds.extend(startPoint);
            
            if (userLocation) {
                bounds.extend(userLocation);
            }
            
            map.fitBounds(bounds, { padding: 50 });
        }
        
        if (userLocation) {
            addUserLocationMarker(map, userLocation);
        }
    });
}

initMap();