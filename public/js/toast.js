let toastTimer = null;
// Hàm hiển thị thông báo lỗi
function showToasts(type='success', message) {
    const id=type === 'success' ? 'toast-success' : 'toast-warning';
    document.querySelector(`#${id} .toast-message`).innerHTML = message;
    document.querySelector(`#${id}`).classList.remove("hidden");

    if(toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    toastTimer = setTimeout(() => {
        hideToasts(type);
    }, 3000);
}

// Chức năng ẩn thông báo sau 3 giây hoặc khi người dùng click vào nút đóng, chỉ cho trường hợp success hoặc warning
function hideToasts(type='success') {
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    const id=type === 'success' ? 'toast-success' : 'toast-warning';
    document.querySelector(`#${id}`).classList.add("hidden");
}

document.querySelector('#toast-success-button').addEventListener('click', () => {
    hideToasts('success');
});
document.querySelector('#toast-warning-button').addEventListener('click', () => {
    hideToasts('warning');
});