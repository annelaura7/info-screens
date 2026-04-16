import { io } from "socket.io-client";

const socket = io("http://localhost:3000"); // muuda kui sinu backend on mujal

export default socket;