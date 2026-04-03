require("dotenv").config()

const express = require("express")
const http = require("http")
const { Server } = require("socket.io")
const path = require("path")

const socketHandlers = require("./socketHandlers")

// validate env variables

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

app.use(express.static(path.join(__dirname, "../public")))

socketHandlers(io)

const PORT = 3000

server.listen(PORT, () => {
    console.log(`Server runing on port ${PORT}`)
})