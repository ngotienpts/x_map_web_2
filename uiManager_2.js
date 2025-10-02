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
       // HÀM LOGIC OTP
        function attachOtpLogic(containerElement) {
            const otpInputs = containerElement.querySelectorAll('.otp-input');
            otpInputs.forEach((input, index) => {
                // Tự động chuyển focus
                input.addEventListener('input', (e) => {
                    const value = e.target.value;
                    e.target.value = value.replace(/[^0-9]/g, ''); 
                    if (e.target.value.length === 1 && index < otpInputs.length - 1) {
                        otpInputs[index + 1].focus();
                    }
                });
                // Quay lại ô trước khi nhấn Backspace
                input.addEventListener('keydown', (e) => {
                    if (e.key === "Backspace" && e.target.value.length === 0 && index > 0) {
                        otpInputs[index - 1].focus();
                    }
                });
            });
        }


    document.addEventListener("DOMContentLoaded", function() {
    
        // 1. CHUỖI HTML ĐÃ PHÂN TÁCH CHO POPUP (Không tạo lúc đầu)
        
        // A. Popup chính (Email + Nút Xác minh)
        const initialPopupHTML = `
            <div class="login-map-popup js__popupLogin active">
                <div class="login-map-popup__content">
                    <form action="#" class="login-map-popup__form">
                        <div class="login-map-popup__body js__popupBody">
                            
                            <div class="login-map-popup__row">
                                <div class="login-map-popup__top">
                                    <p class="login-map-popup__text">Bạn hãy nhập email</p>
                                    <div class="login-map-popup__close js__closePopupLogin">&#10539;</div>
                                </div>
                                <div class="login-map-popup__email">
                                    <input type="email" name="email" placeholder="Email">
                                </div>
                            </div>
                            
                        </div>

                        <div class="login-map-popup__btn js__popupLoginBtn">
                            <div class="login-map-popup__confirm js__confirmBlock">
                                <button class="btn btn-confirm">Xác minh</button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        `;

        // B. Phần OTP (Chèn vào body khi click Xác minh)
        const otpSectionHTML = `
            <div class="login-map-popup__row js__popupLoginOTP">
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
        `;

        // C. Phần Action (Chèn vào container nút khi click Xác minh)
        const actionSectionHTML = `
            <div class="login-map-popup__action">
                <button class="btn btn-send-back">Gửi lại</button>
                <button class="btn btn-login">Đăng nhập</button>
            </div>
        `;


        // 2. LOGIC TẠO CẤU TRÚC BAN ĐẦU VÀ GÁN SỰ KIỆN

        // Tạo thẻ cha ngoài cùng: login-map-block
        let loginBlock = document.createElement('div');
        loginBlock.className = 'login-map-block';
        document.body.appendChild(loginBlock); 

        // Tạo login-map__container
        let loginContainer = document.createElement('div');
        loginContainer.className = 'login-map__container js__popupLoginContainer';
        loginBlock.appendChild(loginContainer);
        
        // Tạo nút Đăng nhập
        let showButton = document.createElement('div');
        showButton.className = 'login-map__btn js__showPopupLogin';
        showButton.textContent = 'Đăng nhập';
        loginContainer.appendChild(showButton);


        // 3. HÀM XỬ LÝ CLICK ĐỂ TẠO VÀ CHUYỂN TRẠNG THÁI POPUP
        function createAndShowPopup() {
            // Kiểm tra Popup có tồn tại không (dùng khi bạn muốn chuyển từ logic xóa/tạo sang logic ẩn/hiện)
            let popup = loginContainer.querySelector('.js__popupLogin'); 

            if (!popup) {
                // Chèn Popup chính
                loginContainer.insertAdjacentHTML('beforeend', initialPopupHTML);
                
                // Lấy các element mới tạo
                popup = loginContainer.querySelector('.js__popupLogin');
                const closeButton = popup.querySelector('.js__closePopupLogin');
                const confirmButton = popup.querySelector('.btn-confirm');
                
                // Gán sự kiện Đóng (Xóa khỏi DOM)
                if (closeButton) {
                    closeButton.addEventListener('click', function() {
                        popup.remove();
                    });
                }

                // Gán sự kiện cho nút XÁC MINH (Chuyển trạng thái)
                if (confirmButton) {
                    confirmButton.addEventListener('click', function(e) {
                        e.preventDefault(); 
                        
                        const popupBody = popup.querySelector('.js__popupBody');
                        const btnContainer = popup.querySelector('.js__popupLoginBtn');
                        const confirmBlock = popup.querySelector('.js__confirmBlock');

                        // 1. CHÈN phần OTP vào body
                        popupBody.insertAdjacentHTML('beforeend', otpSectionHTML);
                        
                        // 2. CHÈN phần Action vào container nút
                        btnContainer.insertAdjacentHTML('beforeend', actionSectionHTML);
                        
                        // 3. ẨN nút Xác minh
                        if (confirmBlock) {
                            confirmBlock.style.display = 'none'; 
                        }
                        
                        // 4. GẮN LOGIC OTP sau khi chèn
                        const otpSection = popup.querySelector('.js__popupLoginOTP');
                        if(otpSection) attachOtpLogic(otpSection);
                    });
                }
            }
        }
        
        // 4. GÁN SỰ KIỆN CLICK CHO NÚT "Đăng nhập"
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
        console.log('show profile')
    }
}