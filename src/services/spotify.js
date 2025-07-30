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

module.exports = {
    getSpotifyProfileById,
    getAppAccessToken
};
