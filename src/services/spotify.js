// Description: Makes calls to Spotify API

const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

async function getAppAccessToken() {
    const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error("Failed to get app access token");
    }
    return data.access_token;
}

async function getSpotifyProfileById(userId) {
    const accessToken = await getAppAccessToken();
    const res = await fetch(`https://api.spotify.com/v1/users/${userId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!res.ok) {
        console.error("Spotify API error:", await res.text());
        return null;
    }

    const data = await res.json();
    return { displayName: data.display_name };
}

// Returns the profile of the user the access token belongs to, or null if Spotify rejects the token
async function getSpotifyProfileByToken(accessToken) {
    const res = await fetch('https://api.spotify.com/v1/me', {
        headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) {
        throw new Error(`Spotify profile request failed with status ${res.status}`);
    }

    const data = await res.json();
    return { userId: data.id, displayName: data.display_name || data.id };
}

// Returns the playlist owner's ID, or null if the playlist doesn't exist or isn't visible to the user
async function getPlaylistOwnerId(playlistId, accessToken) {
    const res = await fetch(`https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}?fields=owner(id)`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (res.status === 400 || res.status === 403 || res.status === 404) return null;
    if (!res.ok) {
        throw new Error(`Spotify playlist request failed with status ${res.status}`);
    }

    const data = await res.json();
    return data.owner?.id || null;
}

module.exports = {
    getSpotifyProfileByToken,
    getPlaylistOwnerId,
    getSpotifyProfileById,
    getAppAccessToken
};
