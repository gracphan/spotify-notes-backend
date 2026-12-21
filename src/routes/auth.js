// Routes related to authentication

const express = require("express");
const admin = require("firebase-admin");
const router = express.Router();
const requireSpotifyUser = require("../middleware/requireSpotifyUser");

// For generating custom Firebase tokens
// POST /auth/custom-token
router.post('/custom-token', requireSpotifyUser, async (req, res) => {
    const { userId } = req.spotifyUser;

    try {
        // Create a Firebase custom token using the verified Spotify ID
        const customToken = await admin.auth().createCustomToken(userId);
        res.json({ customToken });
    } catch (error) {
        console.error('Error creating custom token:', error);
        res.status(500).json({ error: 'Failed to create custom token' });
    }
});
    
module.exports = router;