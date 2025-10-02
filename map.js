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

    route(data){
        const coordinates = data.geometry.coordinates;

        this.map.getSource('route').setData({
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: coordinates
            }
        });
    }

}