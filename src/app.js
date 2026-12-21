// Creates the express app, defines routes
const cors = require('cors');
const express = require('express');
const app = express();
require("dotenv").config();


// Allows requests from Chrome extension's origin
app.use(cors({
    origin: 'chrome-extension://kipmckpbnppefnkabpogoagoejfdenlc',
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// Parse JSON bodies
app.use(express.json());

// When someone visits / with a GET request, send back the message "Spotify Notes backend is running"
app.get('/', (req, res) => {
    res.send('Spotify Notes backend is running 🎶');
});

// Include route files
const notesRoute = require('./routes/notes');
const authRoute = require('./routes/auth');
const usersRoute = require('./routes/users');

// Use routes
app.use('/auth', authRoute);
app.use('/notes', notesRoute);
app.use('/users', usersRoute);

module.exports = app;
