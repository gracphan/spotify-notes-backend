// Identifies the user from their Spotify access token, instead of trusting an ID in the request

const { getSpotifyProfileByToken } = require("../services/spotify");

async function requireSpotifyUser(req, res, next) {
    const [scheme, token] = (req.get("Authorization") || "").split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "Missing Spotify access token" });
    }

    try {
        const profile = await getSpotifyProfileByToken(token);
        if (!profile) {
            return res.status(401).json({ error: "Invalid or expired Spotify access token" });
        }

        req.spotifyUser = profile; // { userId, displayName }
        req.spotifyToken = token;
    } catch (err) {
        console.error("Error verifying Spotify user:", err);
        return res.status(502).json({ error: "Could not verify user with Spotify" });
    }

    next();
}

module.exports = requireSpotifyUser;
