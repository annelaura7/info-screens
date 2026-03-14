/* tracker.js - The "Brain" for the Lap-line Observer */

let socket;

function attemptLogin() {
    const key = document.getElementById('access-key').value;
    const errorMsg = document.getElementById('error-msg');

    // Reset error message
    if (errorMsg) errorMsg.innerText = "";

    // Connect with the provided key
    socket = io({ auth: { token: key } });

    socket.on("connect", () => {
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('tracker-section').style.display = 'flex';
    });

    // REQUIREMENT: Wait 500ms before showing error
    socket.on("connect_error", () => {
        setTimeout(() => {
            if (errorMsg) {
                errorMsg.innerText = "Incorrect Access Key. Please try again.";
                errorMsg.style.color = "red";
            }
        }, 500); // 500 milliseconds = 0.5 seconds
    });
}

function recordLap(carNumber) {
    if (socket && socket.connected) {
        socket.emit("lap_crossed", carNumber);
    }
}