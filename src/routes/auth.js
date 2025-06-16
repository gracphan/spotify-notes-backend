// Routes related to authentication

const express = require("express");
const admin = require("firebase-admin");
const { AsyncDeflate } = require("three/examples/jsm/libs/fflate.module.js");
const router = express.Router();

// POST /auth/custom-token
router.post('/custom-token', async (req, res) => {
    const { spotifyId } = req.body;
    
    if (!spotifyId) {
        return res.status(400).json({ error: 'Missing Spotify ID' });
    }
    
    try {
        // Create a Firebase custom token using the Spotify ID
        const customToken = await admin.auth().createCustomToken(spotifyId);
        res.json({ token: customToken });
    } catch (error) {
        console.error('Error creating custom token:', error);
        res.status(500).json({ error: 'Failed to create custom token' });
    }
});
    
module.exports = router;