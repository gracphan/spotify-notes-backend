// Routes related to notes

const express = require("express");
const router = express.Router();
const db = require("../services/firestore");

router.post("/", async (req, res) => {
    const { user_id, playlist_id, song_id, note, visibility } = req.body;
        try {
            await db.collection('notes').add({
                user_id,
                playlist_id,
                song_id,
                note,
                visibility,
                timestamp: new Date(),
            });
        res.status(200).json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save note' });
    }
});
    
module.exports = router;