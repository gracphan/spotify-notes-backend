// Routes related to notes

const express = require("express");
const router = express.Router();
const db = require("../services/firestore");

console.log("✅ notes.js router loaded");

router.post("/notes", async (req, res) => {
    const { userId, playlistId, songId, text, visibility } = req.body;

    console.log("Received note:", req.body);

    if (!userId || !playlistId || !songId || !text || !visibility) {
        console.warn("Missing fields in request:", req.body);
        return res.status(400).json({ error: "Missing required fields" });
    }

    // user -> playlist -> song
    try {
        await db
            .collection("firebaseUIDs").doc(userId)
            .collection("playlists").doc(playlistId)
            .collection("notes").doc(songId)
            .set({
                text,
                visibility,
                timestamp: new Date()
            });

        console.log("✅ Note successfully written to Firestore");
        return res.status(200).json({ success: true });
    } catch (err) {
        console.error("❌ Error saving note to Firestore:", err);
        return res.status(500).json({ error: "Failed to save note" });
    }
});

module.exports = router;
