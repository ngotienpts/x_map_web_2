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

// Hàm lấy dữ liệu tuyến đường từ xmap.vn route API
async function fetchRouteData(startCoords, endCoords) {
    // Format: https://route.xmap.vn/lon1,lat1/lon2,lat2.json
    const url = `https://route.xmap.vn/${startCoords[0]},${startCoords[1]}/${endCoords[0]},${endCoords[1]}.json`;
    console.log(`Đang gọi xmap.vn route API với URL: ${url}`);
    
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Route API error! status: ${response.status}`);
        const data = await response.json();
        
        // Kiểm tra cấu trúc dữ liệu trả về
        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            
            // Tính khoảng cách nếu có
            if (route.distance) {
                const distance = route.distance / 1000;
                console.log(`Đã tìm thấy tuyến đường. Tổng quãng đường: ${distance.toFixed(2)} km`);
            }
            
            // Trả về tọa độ từ geometry
            if (route.geometry && route.geometry.coordinates) {
                return route.geometry.coordinates;
            }
        }
        
        console.warn('Không tìm thấy tuyến đường từ xmap.vn route API.');
        return null;
    } catch (error) {
        console.error("Lỗi khi lấy dữ liệu định tuyến:", error);
        return null;
    }
}

// Hàm tính khoảng cách giữa 2 điểm (công thức Haversine)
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

// Hàm tìm điểm gần nhất trên route
function findNearestPointOnRoute(point, routeCoords) {
    let minDistance = Infinity;
    let nearestPoint = routeCoords[0];
    
    routeCoords.forEach(coord => {
        const distance = calculateDistance(point, coord);
        if (distance < minDistance) {
            minDistance = distance;
            nearestPoint = coord;
        }
    });
    
    return nearestPoint;
}

// Hàm thêm đường nét đứt từ điểm bắt đầu đến route
function addDashedLineFromStartToRoute(map, startPoint, nearestPoint) {
    // Thêm source cho đường nét đứt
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

    // Thêm layer đường nét đứt - đặt dưới route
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
    }, 'route-line'); // Đặt dưới route-line
}

// Hàm thêm đường nét đứt từ route đến điểm kết thúc
function addDashedLineFromRouteToEnd(map, nearestPoint, endPoint) {
    // Thêm source cho đường nét đứt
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

    // Thêm layer đường nét đứt - đặt dưới route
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
    }, 'route-line'); // Đặt dưới route-line
}

// Hàm thêm marker vị trí người dùng
function addUserLocationMarker(map, userLocation) {
    // Tạo custom marker cho vị trí người dùng (chấm xanh dương với viền trắng)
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
    const params = new URLSearchParams(window.location.search);
    const routesParam = params.get('routes');

    let mapCenter = MAP_CONFIG.initialCenter;
    let mapZoom = MAP_CONFIG.initialZoom;
    let routeCoords = null;
    let startPoint = null;
    let endPoint = null;
    let userLocation = null;

    if (routesParam) {
        // Format: 105.8121933,20.9742867/106.6880841,20.8449115
        const points = routesParam.split('/');
        
        if (points.length === 2) {
            const startCoordsParts = points[0].split(',').map(parseFloat);
            const endCoordsParts = points[1].split(',').map(parseFloat);
            
            if (startCoordsParts.length === 2 && endCoordsParts.length === 2) {
                startPoint = startCoordsParts; // [lon, lat]
                endPoint = endCoordsParts; // [lon, lat]
                
                console.log('Điểm bắt đầu:', startPoint);
                console.log('Điểm kết thúc:', endPoint);
            }
        }
    }

    if (startPoint && endPoint) {
        mapCenter = startPoint;
        mapZoom = 17;
        routeCoords = await fetchRouteData(startPoint, endPoint);
    }
    
    const map = new maplibregl.Map({
        container: 'map',
        style: 'https://xmap.vn/lib/dark-vietnam.json',
        center: mapCenter,
        zoom: mapZoom
    });

    // Lấy vị trí người dùng
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = [position.coords.longitude, position.coords.latitude];
                console.log('Vị trí người dùng:', userLocation);
                
                // Nếu bản đồ đã load, thêm marker vị trí người dùng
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

            // Thêm đường nét đứt từ điểm bắt đầu đến điểm gần nhất trên route
            const nearestPointToStart = findNearestPointOnRoute(startPoint, routeCoords);
            addDashedLineFromStartToRoute(map, startPoint, nearestPointToStart);

            // Thêm đường nét đứt từ điểm gần nhất trên route đến điểm kết thúc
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
            
            // Nếu đã có vị trí người dùng, thêm vào bounds
            if (userLocation) {
                bounds.extend(userLocation);
            }
            
            map.fitBounds(bounds, { padding: 50 });
        }
    });
}

initMap();