// For refreshing in case of updates to display name, etc.

const express = require("express");
const admin = require("firebase-admin");
const router = express.Router();
const { db, FieldValue } = require("../services/firestore");

// For syncing on login
router.post("/sync-profile", async (req, res) => {
    const { userId, displayName } = req.body;
    
    if (!userId || !displayName ) {
        return res.status(400).json({ error: "Missing userId or displayName" });
    }

    try {
        const userRef = db.collection("users").doc(userId);
        const userSnap = await userRef.get();

        const STALE_MS = 7 * 24 * 60 * 60 * 1000;
        const lastFetched = userSnap.exists && userSnap.data()?.lastFetched?.toMillis?.() || 0;
        const now = Date.now();

        // If userSnap doesn't exist, lastFetched is stale, or displayName has changed
        if (!userSnap.exists || now - lastFetched >= STALE_MS || userSnap.data().displayName !== displayName) {
            await userRef.set({
                displayName,
                lastFetched: FieldValue.serverTimestamp()
            }, { merge: true });
        }

        const updatedSnap = await userRef.get();
        const updatedLastFetched = updatedSnap.data()?.lastFetched?.toMillis?.() || Date.now();

        res.status(200).json({
            success: true,
            lastFetched: updatedLastFetched
        });

    } catch (err) {
        console.error("Error syncing user profile:", err);
        res.status(500).json({ error: "Failed to sync user profile" });
    }
});

// Get all collaborators in playlist (based on who has saved a note)
router.get("/playlist-info/:playlistId", async (req, res) => {
    const { playlistId } = req.params;

    try {
        const docSnap = await db.collection("playlistInfo").doc(playlistId).get();
        
        if (!docSnap.exists) {
            // No playlistInfo yet
            return res.status(200).json({ playlistOwnerId: null, userIds: [] });
        }

        const playlistOwnerId = docSnap.data()?.playlistOwnerId;
        const userIds = docSnap.data()?.userIds || []
        return res.status(200).json({ playlistOwnerId, userIds });

    } catch (err) {
        console.error("Error fetching playlist info:", err);
        return res.status(500).json({ error: "Failed to fetch"})
    }
});

module.exports = router;