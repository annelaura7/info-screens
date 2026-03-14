/* tracker.js - Real-time logic for Student 3 */

let socket;

function attemptLogin() {
    const keyInput = document.getElementById('access-key');
    const errorMsg = document.getElementById('error-msg');

    // 1. Connect to the server using the key
    socket = io({
        auth: { token: keyInput.value }
    });

    // 2. SUCCESS: Server accepted the key
    socket.on("connect", () => {
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('tracker-section').style.display = 'flex';
        console.log("Observer authenticated!");
    });

    // 3. FAILURE: Server rejected the key
    socket.on("connect_error", (err) => {
        // MANDATORY REQUIREMENT: Wait 500ms before showing error
        setTimeout(() => {
            if (errorMsg) {
                errorMsg.innerText = "Incorrect Access Key. Try again.";
                errorMsg.style.color = "#ff6b6b";
            }
            // Disconnect so user can try again
            socket.disconnect();
        }, 500);
    });

    // 4. REAL-TIME: Listen for when the race session is ended by Safety Official
    socket.on("session_ended", () => {
        console.log("Session over. Disabling buttons.");
        const buttons = document.querySelectorAll('.car-button');
        buttons.forEach(btn => {
            btn.disabled = true;
        });

        // Let the user know why buttons stopped working
        const status = document.getElementById('status-badge');
        if (status) status.innerText = "SESSION ENDED";
    });
}

/**
 * Sends a message to the server that a car has crossed the line.
 * @param {number} carNumber - The number of the car to increment.
 */
function recordLap(carNumber) {
    if (socket && socket.connected) {
        socket.emit("lap_crossed", carNumber);
        console.log("Lap sent for Car " + carNumber);
    }
}