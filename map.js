const CONFIG_MAP = {
    map: {
        initialLat: 20.978009,
        initialLon: 105.8121463,
        zoom: 16,
        routeColor: '#ed6498',
        routeWidth: 5,
        markerColor: '#FF0000',
        endPointMarkerColor: '#FF0000',
        startPointCircleColor: '#33D14D', 
        userLocationColor: '#4285F4', 
        dashedLineColor: '#888888',
        dashedLineWidth: 3
    }
};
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
            'line-color': CONFIG_MAP.map.dashedLineColor,
            'line-width': CONFIG_MAP.map.dashedLineWidth,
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
            'line-color': CONFIG_MAP.map.dashedLineColor,
            'line-width': CONFIG_MAP.map.dashedLineWidth,
            'line-dasharray': [3, 3]
        }
    }, 'route-line');
}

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
export class Map {
    constructor(map){
        this.map = map
    }
    addMarker(lon, lat, options = {}){
        const defaultOptions = { color: '#FF0000' };
        const markerOptions = { ...defaultOptions, ...options };

        const marker = new maplibregl.Marker(markerOptions)
        .setLngLat([lon, lat])
        .addTo(this.map);

    return marker;
    
    }

    setZoom(z){
        console.log(z)
    }

    hanldeRemoveAllMarker(searchMarkers){
        searchMarkers.forEach(marker => marker.remove());
        searchMarkers = [];
    }

    changeStyle(map){
        const switcher = document.getElementById("basemap-switcher");
        if (!switcher) return;

        switcher.querySelectorAll(".map-style-item").forEach(item => {
            item.addEventListener("click", () => {
            const styleUrl = item.getAttribute("data-style");
            if (styleUrl) {
                map.setStyle(styleUrl);
            }

            // highlight item đang chọn
            switcher.querySelectorAll(".map-style-item").forEach(i => i.classList.remove("active"));
            item.classList.add("active");
            });
        });
    }

    async route(lonFirst, latFirst, lonEnd, latEnd, dependencies) {
        const { UIManager, routeInstance, CONFIG,map } = dependencies;
        const FIXED_START_POINT = [lonFirst, latFirst];
        const FIXED_END_POINT = [lonEnd, latEnd];

       UIManager.loadding('Đang tải tuyến đường cố định...');
            
            const startPoint = FIXED_START_POINT; 
            const endPoint = FIXED_END_POINT;   
            let routeCoords = null;
        
            // 1. Xóa các layer route cũ (theo logic của main.js)
            if (map.getLayer('route-line')) map.removeLayer('route-line');
            if (map.getSource('route')) map.removeSource('route');
            
            // 2. Xóa các layer nét đứt cũ
            if (map.getLayer('dashed-line-start')) map.removeLayer('dashed-line-start');
            if (map.getSource('dashed-line-start')) map.removeSource('dashed-line-start');
            if (map.getLayer('dashed-line-end')) map.removeLayer('dashed-line-end');
            if (map.getSource('dashed-line-end')) map.removeSource('dashed-line-end');
            
            
        
            try {
                console.log(`Đang gọi routeInstance.getRouteInstance với tọa độ cố định...`);
                
                const routeData = await routeInstance.getRouteInstance(
                    latFirst, lonFirst, 
                    latEnd, lonEnd
                );
        
                if (routeData.routes && routeData.routes.length > 0) {
                    const route = routeData.routes[0];
                    if (route.geometry && route.geometry.coordinates) {
                        routeCoords = route.geometry.coordinates;
                        UIManager.alert('Đã tìm thấy tuyến đường.', 'success');
                    }
                } else {
                    console.warn('Không tìm thấy tuyến đường từ xmap.vn route API.');
                    UIManager.alert('Không tìm thấy tuyến đường.', 'error');
                }
        
            } catch (error) {
                console.error("Lỗi khi tải dữ liệu định tuyến:", error);
                UIManager.alert('Lỗi khi tải dữ liệu định tuyến.', 'error');
            }
            
            if (routeCoords && routeCoords.length > 1) {
                
                // 4. VẼ TUYẾN ĐƯỜNG CHÍNH (Line)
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
                map.addLayer({
                    'id': 'route-line',
                    'type': 'line',
                    'source': 'route',
                    'layout': { 'line-join': 'round', 'line-cap': 'round' },
                    'paint': { 
                        'line-color': CONFIG.map.routeColor, 
                        'line-width': CONFIG.map.routeWidth 
                    }
                });
                
                // 5. VẼ CHẤM TRÒN ĐIỂM ĐẦU (Start Circle)
                const startPointFeature = {
                    'type': 'FeatureCollection',
                    'features': [{
                        'type': 'Feature',
                        'geometry': { 'type': 'Point', 'coordinates': startPoint }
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
                        'circle-color': CONFIG.map.startPointCircleColor
                    }
                }, 'route-line'); // Vẽ trên route-line
        
                // 6. VẼ ĐƯỜNG NÉT ĐỨT
                const nearestPointToStart = findNearestPointOnRoute(startPoint, routeCoords);
                addDashedLineFromStartToRoute(map, startPoint, nearestPointToStart);
        
                const nearestPointToEnd = findNearestPointOnRoute(endPoint, routeCoords);
                addDashedLineFromRouteToEnd(map, nearestPointToEnd, endPoint);
        
                // 7. VẼ MARKER ĐIỂM CUỐI (End Marker)
                // Dùng maplibregl.Marker trực tiếp như trong main-6.js (hoặc dùng mapContructor nếu có)
                new maplibregl.Marker({ color: CONFIG.map.endPointMarkerColor })
                     .setLngLat(endPoint)
                     .addTo(map);
        
                // 8. FIT BOUNDS
                const bounds = new maplibregl.LngLatBounds();
                routeCoords.forEach(coord => bounds.extend(coord));
                bounds.extend(startPoint);
                bounds.extend(endPoint); // Thêm điểm cuối để chắc chắn fit
                
                map.fitBounds(bounds, { padding: 50 });
            }
            UIManager.loadding(false);
    }

}