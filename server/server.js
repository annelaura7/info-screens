require("dotenv").config()

const express = require("express")
const http = require("http")
const { Server } = require("socket.io")
const path = require("path")

const socketHandlers = require("./socketHandlers")

// Validate env variables
if (
    !process.env.RECEPTIONIST_KEY ||
    !process.env.SAFETY_KEY ||
    !process.env.OBSERVER_KEY
) {
    console.error("ERROR: Missing access keys")
    process.exit(1)
}

const app = express()
const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: "*"
  }
})

const publicDir = path.join(__dirname, "../public")
// Fix (was public pages referenced /assets paths that were not served, now /assets maps to public folder)
app.use("/assets", express.static(publicDir))
app.use(express.static(publicDir, { extensions: ["html"] }))

socketHandlers(io)

const PORT = 3000

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`)
})
