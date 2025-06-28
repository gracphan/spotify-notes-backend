// Routes related to notes

const { getSpotifyProfileById } = require("../services/spotify");
const express = require("express");
const router = express.Router();
const { db, FieldValue } = require("../services/firestore");


console.log("Notes router loaded");

router.get('/:userId/:playlistId/:songId', async (req, res) => {
    const { userId, playlistId, songId } = req.params;

    try {
        const songRef = db
            .collection('users').doc(userId)
            .collection('playlists').doc(playlistId)
            .collection('songs').doc(songId);

        const songSnap = await songRef.get();

        if (!songSnap.exists) {
            return res.status(404).json({ error: 'Note not found' });
        }

        const noteData = songSnap.data();

        const userRef = db.collection('users').doc(userId);
        userSnap = await userRef.get();

        // Get displayName and update if needed
        let displayName = userSnap.data()?.displayName;
        const lastFetched = userSnap.data()?.lastFetched?.toMillis?.() || 0;
        const now = Date.now();
        const STALE_MS = 3 * 24 * 60 * 60 * 1000;

        if (now - lastFetched > STALE_MS || !displayName) {
            const freshProfile = await getSpotifyProfileById(userId);
            if (freshProfile?.displayName) {
                displayName = freshProfile.displayName;

                await userRef.set({
                    displayName,
                    lastFetched: FieldValue.serverTimestamp()
                }, { merge: true });
            }
        }

        return res.status(200).json({
            text: noteData.text,
            visibility: noteData.visibility,
            displayName,
            userId
        });
    } catch (err) {
        console.error('Error fetching note:', err);
        return res.status(500).json({ error: 'Failed to fetch note' });
    }
});

router.post("/", async (req, res) => {
    const { userId, playlistId, playlistName, songId, songName, text, visibility } = req.body;

    console.log("Received note:", req.body);

    if (!userId || !playlistId || !playlistName || !songId || !songName || !text || !visibility) {
        console.warn("Missing fields in request:", req.body);
        return res.status(400).json({ error: "Missing required fields" });
    }

    // user -> playlist -> song
    try {
        // Add note to collection
        await db
            .collection("users").doc(userId)
            .collection("playlists").doc(playlistId)
            .set(
                { playlistName },
                { merge: true }
            );

        await db
            .collection("users").doc(userId)
            .collection("playlists").doc(playlistId)
            .collection("songs").doc(songId)
            .set({
                songName,
                text,
                visibility,
                timestamp: new Date()
            });

        console.log("Note successfully written to Firestore");

        await db.collection("playlistCollaborators").doc(playlistId).set(
            { userIds: FieldValue.arrayUnion(userId) },
            { merge: true }
        );
        console.log("Playlist collaborator successfully added");

        return res.status(200).json({ success: true });
    } catch (err) {
        console.error("Error saving note to Firestore or adding collaborator:", err);
        return res.status(500).json({ error: "Failed to save note" });
    }
});

router.delete('/:userId/:playlistId/:songId', async (req, res) => {
    const { userId, playlistId, songId } = req.params;

    try {
        const docRef = db
            .collection("users").doc(userId)
            .collection("playlists").doc(playlistId)
            .collection("songs").doc(songId);
        
        const docSnap = await docRef.get();
        if (!docSnap.exists) {
            return res.status(404).json({ error: "Note not found" });
        }
        
        await docRef.delete();

        console.log("Note deleted successfully");
        return res.status(200).json({ success: true });
    } catch (err) {
        if (err.code === "permission-denied") {
            console.warn("Permission denied while trying to delete note");
            return res.status(403).json({ error: "User doesn't have permission to delete this note" });
        }
        
        console.error("Error deleting note from Firestore:", err);
        return res.status(500).json({ error: "Error deleting note" });
    }
});

module.exports = router;
