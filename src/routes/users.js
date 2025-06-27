// For refreshing in case of updates to display name, etc.

const express = require("express");
const admin = require("firebase-admin");
const router = express.Router();

// For syncing on login
router.post("/sync-profile", async (req, res) => {
    const { userId, displayName, lastFetched } = req.body;
    
    if (!userId || !displayName || !lastFetched ) {
        return res.status(400).json({ error: "Missing userId, displayName, or lastFetched" });

    }

    try {
        const userRef = admin.firestore.collection("Users").doc(userId);
        const userSnap = await userRef.get();

        const STALE_MS = 7 * 24 * 60 * 60 * 1000;
        const lastFetched = userSnap.exists && userSnap.data()?.lastFetched?.toMillis?.() || 0;
        const now = Date.now();

        // If userSnap doesn't exist, lastFetched is stale, or displayName has changed
        if (!userSnap.exists || now - lastFetched >= STALE_MS || userSnap.data().displayName !== displayName) {
            await userRef.set({
                displayName,
                lastFetched: admin.firestore.FieldValue.serverTimestamp()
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

module.exports = router;