// Format khoảng cách
function formatDistance(meters) {
    if (meters < 1000) {
        return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
}
export class UIManager {
    constructor(ui){
        this.ui = ui;
    }
    alert(message, type = 'info'){
        const notiBox = document.getElementById('noti-box');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        notiBox.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    warn(msg){
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="warn-results">${msg}</div>`;
    }

    error(msg){
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="no-results">${msg}</div>`;
    }
    loadding(msg) {
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="loading">${msg}</div>`;
    }

    showLogin(){

    }

    showSearchList(place,resultItem){
        resultItem.className = "search-result-item";

        resultItem.innerHTML = `
            <div class="result-name">${place.name || place.title || place.address || "Địa điểm không tên"}</div>
            <div class="result-info">
                <span class="result-address">${place.address || ""}</span>
                ${place.distance ? `<span class="distance">${formatDistance(place.distance)}</span>` : ""}
            </div>
        `;

    }

  

    sendOTP(status){

    }

    showProfile(data){

    }
}