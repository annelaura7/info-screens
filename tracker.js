/* tracker.js - The "Brain" that sends lap data to the server */

let socket;

// This function runs when you click "Unlock"
function attemptLogin() {
    const key = document.getElementById('access-key').value;

    // Connect to the server using the key provided
    socket = io({ auth: { token: key } });

    // When the server says "Yes, you are logged in"
    socket.on("connect", () => {
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('tracker-section').style.display = 'flex';
    });
}

// This function sends the car number to the server
function recordLap(carNumber) {
    console.log("Reporting: Car " + carNumber + " passed the line.");
    if (socket) {
        socket.emit("lap_crossed", carNumber);
    }
}