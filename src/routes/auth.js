// Routes related to authentication

const express = require("express");
const admin = require("firebase-admin");
const router = express.Router();

// For generating custom Firebase tokens
// POST /auth/custom-token
router.post('/custom-token', async (req, res) => {
    const { spotifyUserId } = req.body;
    
    if (!spotifyUserId) {
        return res.status(400).json({ error: 'Missing Spotify User ID' });
    }
    
    try {
        // Create a Firebase custom token using the Spotify ID
        const customToken = await admin.auth().createCustomToken(spotifyUserId);
        res.json({ token: customToken });
    } catch (error) {
        console.error('Error creating custom token:', error);
        res.status(500).json({ error: 'Failed to create custom token' });
    }
});
    
module.exports = router;