// Format khoảng cách
function formatDistance(meters) {
    if (meters < 1000) {
        return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
}
export class UIManager {
   
    static alert(msg, type = 'info'){
        const notiBox = document.getElementById('noti-box');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = msg;
        
        notiBox.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    static  warn(msg){
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="warn-results">${msg}</div>`;
    }

    static error(msg){
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="no-results">${msg}</div>`;
    }
    static loadding(msg) {
        const div = document.getElementById("search-results");
        div.style.display = "block";
        div.innerHTML = `<div class="loading">${msg}</div>`;
    }

    static showLogin(){
       
        function attachOtpLogic(containerElement) {
            const otpInputs = containerElement.querySelectorAll('.otp-input');
        
            otpInputs.forEach((input, index) => {
                input.addEventListener('input', (e) => {
                    const value = e.target.value;
                    e.target.value = value.replace(/[^0-9]/g, '');

                    if (e.target.value.length === 1 && index < otpInputs.length - 1) {
                        otpInputs[index + 1].focus();
                    }
                });

                input.addEventListener('keydown', (e) => {
                    if (e.key === "Backspace" && e.target.value.length === 0 && index > 0) {
                        otpInputs[index - 1].focus();
                    }
                });
            });
        }

        document.addEventListener("DOMContentLoaded", function() {
            
            let loginBlock = document.createElement('div');
            loginBlock.className = 'login-map-block';
            document.body.appendChild(loginBlock); 

            let loginContainer = document.createElement('div');
            loginContainer.className = 'login-map__container js__popupLoginContainer';
            loginBlock.appendChild(loginContainer);
            
            let showButton = document.createElement('div');
            showButton.className = 'login-map__btn js__showPopupLogin';
            showButton.textContent = 'Đăng nhập';
            loginContainer.appendChild(showButton);

            // Chuỗi HTML của Popup (Đã có sẵn ở câu trả lời trước)
            const popupHTMLContent = `
                <div class="login-map-popup js__popupLogin active">
                    <div class="login-map-popup__content">
                        <form action="#" class="login-map-popup__form">
                            <div class="login-map-popup__body">
                                
                                <div class="login-map-popup__row">
                                    <div class="login-map-popup__top">
                                        <p class="login-map-popup__text">Bạn hãy nhập email</p>
                                        <div class="login-map-popup__close js__closePopupLogin">&#10539;</div>
                                    </div>
                                    <div class="login-map-popup__email">
                                        <input type="email" name="email" placeholder="Email">
                                    </div>
                                </div>
                                
                                <div class="login-map-popup__row login-map-popup__row--otp js__popupLoginOTP">
                                    <p class="login-map-popup__text">Bạn hãy nhập mã OTP</p>
                                    <div class="login-map-popup__otp">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-1">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-2">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-3">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-4">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-5">
                                        <input type="text" maxlength="1" class="otp-input" id="otp-6">
                                    </div>
                                </div>
                                
                            </div>

                            <div class="login-map-popup__btn js__popupLoginBtn">
                                <div class="login-map-popup__confirm">
                                    <button class="btn btn-confirm js__popupLoginConfirm">Xác minh</button>
                                </div>
                                <div class="login-map-popup__action">
                                    <button class="btn btn-send-back">Gửi lại</button>
                                    <button class="btn btn-login">Đăng nhập</button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            `;

            // Hàm tạo và hiển thị Popup
            function createAndShowPopup() {
                let popup = loginContainer.querySelector('.js__popupLogin');

                if (!popup) {
                    loginContainer.insertAdjacentHTML('beforeend', popupHTMLContent);
                    
                    popup = loginContainer.querySelector('.js__popupLogin');
                    const closeButton = popup.querySelector('.js__closePopupLogin');
                    const confirmButton = popup.querySelector('.js__popupLoginConfirm');
                    
                    // Gán sự kiện cho nút Đóng
                    if (closeButton) {
                        closeButton.addEventListener('click', function() {
                            popup.remove();
                        });
                    }

                    // Gán sự kiện cho nút XÁC MINH
                    if (confirmButton) {
                        confirmButton.addEventListener('click', function(e) {
                            e.preventDefault(); // Ngăn form submit mặc định

                            const otpSection = popup.querySelector('.js__popupLoginOTP');
                            const actionSection = popup.querySelector('.login-map-popup__action');
                            const confirmSection = popup.querySelector('.login-map-popup__confirm');
                            
                            // 1. HIỆN các phần tử bị ẩn
                            if (otpSection) otpSection.classList.add('is-active');
                            if (actionSection) actionSection.classList.add('is-active');
                            
                            // 2. ẨN nút Xác minh
                            if (confirmSection) confirmSection.style.display = 'none';

                            // 3. GẮN LOGIC OTP
                            attachOtpLogic(otpSection);
                        });
                    }
                }
            }
            
            // Gán sự kiện click cho nút "Đăng nhập"
            showButton.addEventListener('click', createAndShowPopup);
        });
   
    }

    static showSearchList(resultItem,place){
        resultItem.innerHTML = `
            <div class="result-name">${place.name || place.title || place.address || "Địa điểm không tên"}</div>
            <div class="result-info">
                <span class="result-address">${place.address || ""}</span>
                ${place.distance ? `<span class="distance">${formatDistance(place.distance)}</span>` : ""}
            </div>
        `;
    }


    static sendOTP(status){
        console.log('send otp')
    }

    static showProfile(data){
        document.addEventListener("DOMContentLoaded", function() {
            
            let profileBlock = document.createElement('div');
            profileBlock.className = 'profile-map-block';
            document.body.appendChild(profileBlock); 

            let profileContainer = document.createElement('div');
            profileContainer.className = 'profile-container js__popupProfileContainer';
            profileBlock.appendChild(profileContainer);
            
            let showButton = document.createElement('div');
            showButton.className = 'login-map__btn btn btn-profile js__btnProfile';
            showButton.textContent = 'Profile';
            profileContainer.appendChild(showButton);

            // Chuỗi HTML của Popup (Đã có sẵn ở câu trả lời trước)
            const popupHTMLContent = `
                <div class="profile-popup js__popupProfile active">
                    <div class="profile-popup__content">
                        <div class="profile-map-popup__close js__closePopupProfile">&#10539;</div>
                        <div class="profile-avatar">
                            <img src="https://encrypted-tbn1.gstatic.com/images?q=tbn:ANd9GcRicvXHENnmfMs08gwqqleKpIFIDyYXvABiotI69IImEyfxZBXVIos5QqecafJKRFV5a76EttukpAtA0O6-y9ujsgrgpwb0TbLedjYNo38" alt="">
                        </div>
                        <div class="profile-content">
                            <h2 class="profile-name">
                                <span>Nguyen van a</span>
                            </h2>
                        </div>
                        <div class="profile-btn">
                            <div class="profile-logout">
                                <button class="profile-logout__btn">Đăng xuất</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Hàm tạo và hiển thị Popup
            function createAndShowPopup() {
                let popup = profileContainer.querySelector('.js__popupProfile');

                if (!popup) {
                    profileContainer.insertAdjacentHTML('beforeend', popupHTMLContent);
                    
                    popup = profileContainer.querySelector('.js__popupProfile');
                    const closeButton = popup.querySelector('.js__closePopupProfile');
                    
                    // Gán sự kiện cho nút Đóng
                    if (closeButton) {
                        closeButton.addEventListener('click', function() {
                            popup.remove();
                        });
                    }

                    
                }
            }
            
            // Gán sự kiện click cho nút "Đăng nhập"
            showButton.addEventListener('click', createAndShowPopup);
        });
    }
}