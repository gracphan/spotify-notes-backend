// Routes related to notes

const { getSpotifyProfileById, getPlaylistOwnerId } = require("../services/spotify");
const express = require("express");
const router = express.Router();
const { db, FieldValue } = require("../services/firestore");
const requireSpotifyUser = require("../middleware/requireSpotifyUser");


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
            displayName,
            userId
        });
    } catch (err) {
        console.error('Error fetching note:', err);
        return res.status(500).json({ error: 'Failed to fetch note' });
    }
});

router.post("/", requireSpotifyUser, async (req, res) => {
    const { userId } = req.spotifyUser;
    const { playlistId, playlistName, songId, songName, text } = req.body;

    //console.log("Received note:", req.body);

    if (!playlistId || !playlistName || !songId || !songName || !text) {
        console.warn("Missing fields in request:", req.body);
        return res.status(400).json({ error: "Missing required fields" });
    }

    // user -> playlist -> song
    try {
        // Only the playlist's owner can add notes to it
        const playlistOwnerId = await getPlaylistOwnerId(playlistId, req.spotifyToken);
        if (playlistOwnerId !== userId) {
            return res.status(403).json({ error: "You can only add notes to playlists you own" });
        }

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
                timestamp: new Date()
            });

        //console.log("Note successfully written to Firestore");

        await db.collection("playlistInfo").doc(playlistId).set(
            {
                playlistOwnerId,
                playlistName,
                userIds: FieldValue.arrayUnion(userId) 
            },
            { merge: true }
        );
        //console.log("Playlist info successfully updated");

        return res.status(200).json({ success: true });
    } catch (err) {
        console.error("Error saving note to Firestore or adding playlist info:", err);
        return res.status(500).json({ error: "Failed to save note" });
    }
});

router.delete('/:userId/:playlistId/:songId', requireSpotifyUser, async (req, res) => {
    const { userId, playlistId, songId } = req.params;

    if (userId !== req.spotifyUser.userId) {
        return res.status(403).json({ error: "You can only delete your own notes" });
    }

    try {
        const songRef = db
            .collection("users").doc(userId)
            .collection("playlists").doc(playlistId)
            .collection("songs").doc(songId);
        
        const songSnap = await songRef.get();
        if (!songSnap.exists) {
            return res.status(404).json({ error: "Note not found" });
        }
        
        // Delete the song (note)
        await songRef.delete();
        //console.log("Note deleted successfully");

        // Check if any notes remain in playlist
        const remainingSongsSnap = await db
            .collection("users").doc(userId)
            .collection("playlists").doc(playlistId)
            .collection("songs")
            .get();

        if (remainingSongsSnap.empty) {
            // Delete playlist
            await db
                .collection("users").doc(userId)
                .collection("playlists").doc(playlistId)
                .delete();
            //console.log(`Deleted empty playlist: ${playlistId}`);

            // Check if user has any remaining playlists
            const remainingPlaylistsSnap = await db
                .collection("users").doc(userId)
                .collection("playlists")
                .get();

            if (remainingPlaylistsSnap.empty) {
                // Delete the user
                await db.collection("users").doc(userId).delete();
                //console.log(`Deleted user: ${userId}`);
            }

            // Remove user from playlistInfo
            const collabRef = db.collection("playlistInfo").doc(playlistId);
            const collabSnap = await collabRef.get();

            if (collabSnap.exists) {
                const userIds = collabSnap.data().userIds || [];
                const updatedUserIds = userIds.filter(uid => uid !== userId);

                if (updatedUserIds.length === 0) {
                    await collabRef.delete();
                    //console.log(`Deleted playlistInfo: ${playlistId}`);
                } else {
                    await collabRef.update({ userIds: updatedUserIds });
                }
            } else {
                //console.log("playlistInfo doc does not exist for", playlistId);
            }
        }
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
