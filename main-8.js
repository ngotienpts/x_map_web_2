import { fetchNodeData } from './fetchNodeData.js';
import { UIManager } from './uiManager.js';
import { Map } from './map.js';
import { Route } from './route.js';

const routeInstance = new Route();

let mapContructor;

UIManager.showProfile();

// Cấu hình chung
const CONFIG = {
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
    },
    marker: {
        color: '#FF0000'
    },
    search: {
        apiUrl: 'https://api.xmap.vn/place',
        debounceDelay: 300,
        minSearchLength: 2
    }
};

// Biến global
let map;
let currentLocationMarker = null;
let searchMarkers = [];
let userLocation = null;


const FIXED_LAT_A = 21.0012532;
const FIXED_LON_A = 105.8166275;
const FIXED_LAT_B = 20.9647433;
const FIXED_LON_B = 105.8272272;

const FIXED_START_POINT = [FIXED_LON_A, FIXED_LAT_A]; // [lon, lat]
const FIXED_END_POINT = [FIXED_LON_B, FIXED_LAT_B];   // [lon, lat]


// Hàm xử lý việc gọi API và vẽ tuyến đường cố định
// Hàm xử lý việc gọi API và vẽ tuyến đường cố định (Đã cập nhật để vẽ đầy đủ marker và nét đứt)
async function drawFixedRoute() {
    UIManager.loadding('Đang tải tuyến đường cố định...');
    
    const startPoint = FIXED_START_POINT; // [lon, lat]
    const endPoint = FIXED_END_POINT;   // [lon, lat]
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
            FIXED_LAT_A, FIXED_LON_A, 
            FIXED_LAT_B, FIXED_LON_B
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
    UIManager.loadding(false); // Ẩn loading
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
            'line-color': CONFIG.map.dashedLineColor,
            'line-width': CONFIG.map.dashedLineWidth,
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
            'line-color': CONFIG.map.dashedLineColor,
            'line-width': CONFIG.map.dashedLineWidth,
            'line-dasharray': [3, 3]
        }
    }, 'route-line');
}
// Hàm thêm marker vị trí người dùng - (TỪ main-6.js)
function addUserLocationMarker(map, userLocation) {
    const el = document.createElement('div');
    el.style.width = '20px';
    el.style.height = '20px';
    el.style.borderRadius = '50%';
    el.style.backgroundColor = CONFIG.map.userLocationColor;
    el.style.border = '3px solid white';
    el.style.boxShadow = '0 0 10px rgba(0,0,0,0.3)';
    
    // Kiểm tra xem map đã được load chưa trước khi thêm Marker
    if (map) {
         new maplibregl.Marker({ element: el })
            .setLngLat(userLocation)
            .addTo(map);
    } else {
        console.warn("Bản đồ chưa sẵn sàng để thêm marker vị trí người dùng.");
    }
}

// Hàm debounce để tối ưu search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Hàm search địa điểm
// ====== GLOBAL ======
let abortController = null;

// Lưu lịch sử tối đa 20 item
const MAX_HISTORY_ITEMS = 20;

// ====== SEARCH ======
async function searchPlaces(query) {
    if (!query || query.length < CONFIG.search.minSearchLength) {
        hideSearchResults();
        return;
    }

    // 👉 Hủy request cũ nếu có
    if (abortController) {
        abortController.abort();
    }
    abortController = new AbortController();
    const signal = abortController.signal;

    // showSearchLoading();
    UIManager.loadding('Đang tìm kiếm...')

    try {
        const lat = userLocation ? userLocation.latitude : CONFIG.map.initialLat;
        const lon = userLocation ? userLocation.longitude : CONFIG.map.initialLon;

        const response = await fetch(
            `${CONFIG.search.apiUrl}?q=${encodeURIComponent(query)}&lat=${lat}&lon=${lon}`,
            { signal }
        );

        if (!response.ok) throw new Error("Search API request failed");

        const data = await response.json();
        displaySearchResults(data);

    } catch (error) {
        if (error.name === "AbortError") {
            console.log("Search aborted:", query);
            return;
        }
        console.error("Search error:", error);
        // showSearchError();
        UIManager.error('Có lỗi xảy ra khi tìm kiếm')
    }
}

// Loading
function showSearchLoading() {
    const div = document.getElementById("search-results");
    div.style.display = "block";
    div.innerHTML = '<div class="loading">Đang tìm kiếm...</div>';
}

// Error
function showSearchError() {
    const div = document.getElementById("search-results");
    div.style.display = "block";
    div.innerHTML = '<div class="no-results">Có lỗi xảy ra khi tìm kiếm</div>';
}

// Hiển thị kết quả
function displaySearchResults(results) {
    const div = document.getElementById("search-results");

    if (!results || results.length === 0) {
        div.innerHTML = '<div class="no-results">Không tìm thấy kết quả</div>';
        div.style.display = "block";
        return;
    }

    div.innerHTML = "";
    results.forEach(place => {
        const resultItem = document.createElement("div");
        resultItem.className = "search-result-item";

        // resultItem.innerHTML = `
        //     <div class="result-name">${place.name || place.title || place.address || "Địa điểm không tên"}</div>
        //     <div class="result-info">
        //         <span class="result-address">${place.address || ""}</span>
        //         ${place.distance ? `<span class="distance">${formatDistance(place.distance)}</span>` : ""}
        //     </div>
        // `;

        UIManager.showSearchList(resultItem,place)

        resultItem.addEventListener("click", () => {
            selectPlace(place);
            saveSearchHistory(place.name || place.title || place.address, place.address, place.lat, place.lon);
        });

        div.appendChild(resultItem);
    });

    // 👉 Thêm nút xóa lịch sử
    const clearBtn = document.createElement("button");
    clearBtn.textContent = "Xóa lịch sử";
    clearBtn.className = "btn-clear-history";
    clearBtn.addEventListener("click", clearSearchHistory);
    div.appendChild(clearBtn);

    div.style.display = "block";
}

// ====== SEARCH HISTORY ======
function saveSearchHistory(name, address, lat, lon) {
    const history = JSON.parse(localStorage.getItem("searchHistory") || "[]");

    // Loại bỏ trùng lặp lat/lon
    const filtered = history.filter(item => !(item.lat === lat && item.lon === lon));

    filtered.unshift({ name, address, lat, lon, time: Date.now() });

    localStorage.setItem("searchHistory", JSON.stringify(filtered.slice(0, MAX_HISTORY_ITEMS)));
}

function showSearchHistory() {
    const div = document.getElementById("search-results");
    const history = JSON.parse(localStorage.getItem("searchHistory") || "[]");

    div.innerHTML = "";
    if (history.length === 0) {
        div.innerHTML = '<div class="no-results">Chưa có lịch sử tìm kiếm</div>';
    } else {
        history.forEach(item => {
            const resultItem = document.createElement("div");
            resultItem.className = "search-result-item";
            resultItem.innerHTML = `
                <div class="result-time">${formatTime(item.time)}</div>
                <div class="result-name">${item.name}</div>
                <div class="result-address">${item.address}</div>
            `;
            resultItem.addEventListener("click", () => {
                selectPlace(item);
            });
            div.appendChild(resultItem);
        });

        // Nút xóa lịch sử
        const clearBtn = document.createElement("button");
        clearBtn.textContent = "Xóa lịch sử";
        clearBtn.className = "btn-clear-history";
        clearBtn.addEventListener("click", clearSearchHistory);
        div.appendChild(clearBtn);
    }

    div.style.display = "block";
}

function clearSearchHistory() {
    localStorage.removeItem("searchHistory");
    showSearchHistory();
}

function formatTime(ts) {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / (1000 * 60));
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    return `${days} ngày trước`;
}


// Format khoảng cách
function formatDistance(meters) {
    if (meters < 1000) {
        return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
}

// Chọn địa điểm từ kết quả tìm kiếm
// Sửa hàm selectPlace
function selectPlace(place) {
    if (!place.lat || !place.lon) return;
    
    // Xóa các marker cũ
    clearSearchMarkers();
    
    // Thêm marker mới
    // const marker = new maplibregl.Marker({ color: '#FF0000' })
    //     .setLngLat([place.lon, place.lat])
    //     .addTo(map);
    const marker = mapContructor.addMarker(place.lon, place.lat);
    searchMarkers.push(marker);
    
    // Di chuyển map đến vị trí
    map.flyTo({
        center: [place.lon, place.lat],
        zoom: 17,
        duration: 1500
    });
    
    // Chuyển từ search sang place info
    showPlaceInfo(place);
}

// Hàm hiển thị place info
function showPlaceInfo(place) {
    const placeInfo = document.getElementById('place-info');
    const toggleBtn = document.getElementById('toggle-place-info');
    
    // Ẩn search panel
    document.getElementById('search').style.display = 'none';
    
    // Cập nhật thông tin
    document.getElementById('place-name').textContent = place.name || place.title || 'Địa điểm';
    document.getElementById('place-category').textContent = place.type || 'Địa điểm';
    document.getElementById('place-address').textContent = place.address || '';
    
    // Hiển thị place info và nút toggle
    placeInfo.style.display = 'block';
    placeInfo.classList.remove('collapsed');
    toggleBtn.style.display = 'flex';
    toggleBtn.classList.remove('at-edge');
    
    // Ẩn nút mở search
    document.getElementById('btn-open-search').style.display = 'none';
    
    window.currentPlace = place;
}

// Hàm quay lại search
function backToSearch() {
    const placeInfo = document.getElementById('place-info');
    const toggleBtn = document.getElementById('toggle-place-info');
    
    // Ẩn place info và toggle button
    placeInfo.style.display = 'none';
    toggleBtn.style.display = 'none';
    
    // Hiện lại search panel
    document.getElementById('search').style.display = 'block';
    
    // Clear markers
    clearSearchMarkers();
    
    // Reset search input
    document.getElementById('search-input').value = '';
    updateSearchButtonState(false);
    showSearchHistory();
}

// Thêm vào initializePlaceInfo
function initializePlaceInfo() {
    // Nút quay lại
    document.getElementById('back-to-search').addEventListener('click', backToSearch);
    
    // Nút đường đi
    document.getElementById('btn-directions').addEventListener('click', () => {
        if (window.currentPlace) {
            console.log('Chỉ đường đến:', window.currentPlace);
        }
    });
    
    // Nút lưu
    document.getElementById('btn-save').addEventListener('click', () => {
        if (window.currentPlace) {
            // showNotification('Đã lưu địa điểm', 'success');
            UIManager.alert('Đã lưu địa điểm', 'success')
        }
    });
    
    // Nút chia sẻ  
    document.getElementById('btn-share').addEventListener('click', () => {
    if (window.currentPlace) {
        const lat = window.currentPlace.lat;
        const lon = window.currentPlace.lon;
        const title = window.currentPlace.name || window.currentPlace.title || "Địa điểm";
        const address = window.currentPlace.address || "";

        const shareUrl = `${window.location.origin}/embed?pb=` +
        `!1m18!1m12!1m3!1d0` +                     
        `!2d${lon}!3d${lat}` +                   
        `!2m3!1f0!2f0!3f0` +
        `!3m2!1i1024!2i768!4f13.1` +
        `!3m3!1m2!1sPLACE_ID` +
        `!2s${encodeURIComponent(title)} - ${encodeURIComponent(address)}` +
        `!5e0!3m2!1svi!2s!4v${Date.now()}!5m2!1svi!2s`;

        const iframeCode = `<iframe src="${shareUrl}" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`;

        document.getElementById("share-link").value = shareUrl;
        document.getElementById("share-iframe").value = iframeCode;

        document.getElementById("embed-preview").src = shareUrl;

        document.getElementById("share-popup").style.display = "flex";
    }
    });


    const placeInfo = document.getElementById("place-info");
    const toggleBtn = document.getElementById("toggle-place-info");
    
    if (toggleBtn && placeInfo) {
        toggleBtn.addEventListener("click", () => {
            placeInfo.classList.toggle("collapsed");
            toggleBtn.classList.toggle("at-edge");
        });
    }


}


// Xóa các marker tìm kiếm
function clearSearchMarkers() {
    searchMarkers.forEach(marker => marker.remove());
    searchMarkers = [];
}

// Ẩn kết quả tìm kiếm
function hideSearchResults() {
    const searchResultsDiv = document.getElementById('search-results');
    searchResultsDiv.style.display = 'none';
    searchResultsDiv.innerHTML = '';
}

// Update trạng thái nút search/clear
function updateSearchButtonState(hasText) {
    const searchButton = document.getElementById('search-button');
    if (hasText) {
        searchButton.classList.add('has-text');
    } else {
        searchButton.classList.remove('has-text');
    }
}

// Hiển thị thông báo
function showNotification(message, type = 'info') {
    const notiBox = document.getElementById('noti-box');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    notiBox.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Xử lý việc đóng/mở search box
function toggleSearchBox(forceClose = false) {
    const container = document.getElementById('search-container');
    const searchDiv = document.getElementById('search');
    const placeInfo = document.getElementById('place-info');
    const btnOpenSearch = document.getElementById('btn-open-search');
    const searchInput = document.getElementById('search-input');

    if (forceClose || searchDiv.classList.contains('active')) {
        // 👉 Đóng search box
        searchDiv.classList.remove('active');
        searchDiv.style.display = 'none';
        btnOpenSearch.style.display = 'block';
        placeInfo.style.display = 'none';
        
        // Xử lý thêm khi đóng
        hideSearchResults();
        searchInput.value = ''; // clear input
        updateSearchButtonState(false);
        clearSearchMarkers();

    } else {
        // 👉 Mở search box
        if (container) container.style.display = 'block';
        searchDiv.classList.add('active');
        searchDiv.style.display = 'block';
        btnOpenSearch.style.display = 'none';
        placeInfo.style.display = 'none';

        searchInput.focus();
        showSearchHistory();
    }
}


// Đóng search box
function closeSearchBox() {
    toggleSearchBox(true); 
    document.getElementById('search-container').style.display = 'none'; 
    document.getElementById('place-info').style.display = 'none'; 
}


// Lấy vị trí người dùng
function getUserLocation() {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = position.coords;
                console.log('User location obtained:', userLocation);
            },
            (error) => {
                console.error('Error getting location:', error);
            }
        );
    }
}

// Khởi tạo search functionality
function initializeSearch() {
    const searchInput = document.getElementById('search-input');
    const searchButton = document.getElementById('search-button');
    const searchForm = document.getElementById('search-form');
    const btnOpenSearch = document.getElementById('btn-open-search');
    const btnCloseSearch = document.getElementById('btn-close-search');
    
    // Ẩn search box ban đầu
    const searchDiv = document.getElementById('search');
    searchDiv.style.display = 'none';
    
    // Debounced search function
    const debouncedSearch = debounce((query) => {
        searchPlaces(query);
    }, CONFIG.search.debounceDelay);
    
    // 👉 Khi input focus mà rỗng → hiển thị lịch sử
    searchInput.addEventListener('focus', (e) => {
        if (e.target.value.trim() === '') {
            showSearchHistory();
        }
    });

    // Xử lý input search
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        updateSearchButtonState(query.length > 0);

        if (query.length >= CONFIG.search.minSearchLength) {
            debouncedSearch(query);
        } else if (query.length === 0) {
            showSearchHistory(); // 👉 hiện lịch sử khi xóa hết chữ
        } else {
            hideSearchResults();
        }
    });
    
    // Xử lý nút search/clear
    searchButton.addEventListener('click', (e) => {
        e.preventDefault();
        
        if (searchButton.classList.contains('has-text')) {
            // Clear input
            searchInput.value = '';
            updateSearchButtonState(false);
            showSearchHistory(); // 👉 clear thì hiện lịch sử
        } else {
            const query = searchInput.value.trim();
            if (query) {
                searchPlaces(query);
            }
        }
    });
    
    // Ngăn form submit reload page
    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (query) {
            searchPlaces(query);
        }
    });
    
    // Xử lý nút mở search
    btnOpenSearch.addEventListener('click', () => {
        toggleSearchBox();
        showSearchHistory(); // 👉 mở hộp search thì load lịch sử
    });
    
    // Xử lý nút đóng search
    if (btnCloseSearch) {
        btnCloseSearch.addEventListener('click', () => {
            closeSearchBox();
        });
    }
    
    // Click outside để đóng search results
    document.addEventListener('click', (e) => {
        const searchDiv = document.getElementById('search');
        const searchResults = document.getElementById('search-results');
        if (!searchDiv.contains(e.target) && e.target.id !== 'btn-open-search') {
            hideSearchResults();
        }
    });
    
    const sampleItem = document.querySelector('.sample-item');
    if (sampleItem) {
        sampleItem.addEventListener('click', () => {
            const query = "Trạm sạc";
            document.getElementById('search-input').value = query;
            searchPlaces(query);
            updateSearchButtonState(true);
        });
    }
    // Lấy vị trí người dùng
    getUserLocation();
}


// Khởi tạo controls (locate, rotate)
function initializeControls() {
    // Locate button
    document.getElementById('locate-button').addEventListener('click', () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    
                    // Xóa marker cũ nếu có
                    if (currentLocationMarker) {
                        currentLocationMarker.remove();
                    }
                    
                    // Thêm marker mới
                    // currentLocationMarker = new maplibregl.Marker({ color: '#4285F4' })
                    //     .setLngLat([longitude, latitude])
                    //     .addTo(map);
                    currentLocationMarker = mapContructor.addMarker(longitude, latitude, { color: '#4285F4' });
                    
                    // Di chuyển map đến vị trí
                    map.flyTo({
                        center: [longitude, latitude],
                        zoom: 16,
                        duration: 1500
                    });
                    
                    // Cập nhật userLocation
                    userLocation = position.coords;
                    
                    // showNotification('Đã xác định vị trí của bạn', 'success');
                    UIManager.alert('Đã xác định vị trí của bạn', 'success');
                },
                (error) => {
                    console.error('Location error:', error);
                    // showNotification('Không thể xác định vị trí. Vui lòng bật GPS.', 'error');
                    UIManager.alert('Không thể xác định vị trí. Vui lòng bật GPS.', 'error');
                }
            );
        } else {
            // showNotification('Trình duyệt không hỗ trợ định vị', 'error');
            UIManager.alert('Trình duyệt không hỗ trợ định vị', 'error');
        }
    });
    
    // Rotate button
    document.getElementById('rotate-button').addEventListener('click', () => {
        map.flyTo({
            bearing: 0,
            pitch: 0,
            duration: 500
        });
    });
}



// Hàm khởi tạo và xử lý bản đồ
async function initializeApp() {
    let startPoint = FIXED_START_POINT;
    let endPoint = FIXED_END_POINT;
    let routeCoords = null;
    let userLocation = null;

    const params = new URLSearchParams(window.location.search);
    const nodesParam = params.get('nodes');
    const markerParam = params.get('marker');

    let initialCoords = [CONFIG.map.initialLon, CONFIG.map.initialLat];
    let initialZoom = CONFIG.map.zoom;
    let routeCoordinates = [];

    // Xử lý tham số URL để xác định tọa độ và zoom ban đầu
    if (nodesParam) {
        const nodeIds = nodesParam.split(',');
        (async () => {
        routeCoordinates = await fetchNodeData(nodeIds);

        if (routeCoordinates.length > 0) {
            initialCoords = routeCoordinates[0]; // lấy điểm đầu tiên
            initialZoom = 17;
        }
    })();
    } else if (markerParam) {
        const coords = markerParam.split(",").map(Number);
        if (coords.length === 2 && !coords.some(isNaN)) {
            const [lat, lon] = coords;
            initialCoords = [lon, lat];
            initialZoom = 17;
        }
    }

    // Khởi tạo bản đồ
    map = new maplibregl.Map({
        container: 'map',
        style: 'https://xmap.vn/lib/dark-vietnam.json',
        center: initialCoords,
        zoom: initialZoom
    });
    
    mapContructor = new Map(map);
    map.on('load', () => {
        // Vẽ đường đi nếu có nodes
        if (routeCoordinates.length > 1) {
            map.addSource('route', {
                'type': 'geojson',
                'data': {
                    'type': 'Feature',
                    'geometry': {
                        'type': 'LineString',
                        'coordinates': routeCoordinates
                    }
                }
            });
            map.addLayer({
                'id': 'route-line',
                'type': 'line',
                'source': 'route',
                'paint': { 'line-color': '#ed6498', 'line-width': 5 }
            });
            
            const lastCoord = routeCoordinates[routeCoordinates.length - 1];
            // new maplibregl.Marker({ color: '#FF0000' })
            //     .setLngLat(lastCoord)
            //     .addTo(map);
            mapContructor.addMarker(lastCoord[0], lastCoord[1], { color: '#FF0000' }); 

            const bounds = new maplibregl.LngLatBounds();
            routeCoordinates.forEach(coord => bounds.extend(coord));
            map.fitBounds(bounds, { padding: 50 });
        }

        if (userLocation) {
                addUserLocationMarker(map, userLocation);
            }
        
        mapContructor.changeStyle(map);
        // Thêm marker nếu có tham số marker
        if (markerParam) {
            const coords = markerParam.split(",").map(Number);
            if (coords.length === 2 && !coords.some(isNaN)) {
                const [lat, lon] = coords;
                // new maplibregl.Marker({ color: CONFIG.marker.color })
                //     .setLngLat([lon, lat])
                //     .addTo(map);
                 mapContructor.addMarker(lon, lat, { color: CONFIG.marker.color });
            }
        }

        document.getElementById('btn-fixed-route').addEventListener('click', () => {
            if (map) {
                drawFixedRoute();
            } else {
                UIManager.alert('Bản đồ chưa sẵn sàng!', 'error');
        }
    });
    });
    // Đóng popup
    document.getElementById("close-share").addEventListener("click", () => {
        document.getElementById("share-popup").style.display = "none";
    });




    // Copy link
    document.getElementById("copy-link").addEventListener("click", () => {
        const input = document.getElementById("share-link");
        input.select(); input.setSelectionRange(0, 99999);
        document.execCommand("copy");
        // showNotification("Đã copy link", "success");
        UIManager.alert("Đã copy link", "success");
    });

    // Copy iframe
    document.getElementById("copy-iframe").addEventListener("click", () => {
        const textarea = document.getElementById("share-iframe");
        textarea.select(); textarea.setSelectionRange(0, 99999);
        document.execCommand("copy");
        // showNotification("Đã copy iframe", "success");
        UIManager.alert("Đã copy iframe", "success");
    });

    // Tab switching
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            document.querySelectorAll(".tab-content").forEach(c => c.style.display="none");
            document.getElementById(btn.dataset.tab).style.display = "block";
        });
    });


   


    
    // Khởi tạo các chức năng
    initializeSearch();
    initializeControls();
    initializePlaceInfo();
}

// Khởi động ứng dụng
initializeApp();