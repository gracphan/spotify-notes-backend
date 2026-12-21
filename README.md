# Spotify Notes: Backend

The REST API behind [Spotify Notes](https://github.com/gracphan/spotify-notes-frontend), a Chrome extension that lets you attach notes to songs in your Spotify playlists. It stores notes in Firestore, keeps display names in sync with Spotify, and issues Firebase login tokens.

For what the extension does and how the pieces fit together, start with the [frontend repo](https://github.com/gracphan/spotify-notes-frontend).

**Built with:** Node.js, Express 5, Firebase Admin SDK (Firestore and Auth), Spotify Web API

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/` | Health check |
| `POST` | `/auth/custom-token` | Create a Firebase custom token for a Spotify user |
| `POST` | `/users/sync-profile` | Create or refresh a user's stored display name |
| `GET` | `/users/playlist-info/:playlistId` | Get a playlist's owner and the users with notes on it |
| `GET` | `/notes/:userId/:playlistId/:songId` | Get a user's note on a song |
| `POST` | `/notes` | Create or update a note |
| `DELETE` | `/notes/:userId/:playlistId/:songId` | Delete a note, and any records left empty by it |

Routes that log in or change data (`POST` and `DELETE`) need an `Authorization: Bearer <Spotify access token>` header. The API asks Spotify who the token belongs to, so users can only change their own notes, and only add notes to playlists they own.

## Data model

```
users/{userId}                      displayName, lastFetched
  └─ playlists/{playlistId}         playlistName
       └─ songs/{songId}            songName, text, timestamp

playlistInfo/{playlistId}           playlistOwnerId, playlistName, userIds[]
```

Notes are stored under their author. `playlistInfo` lists who has notes on each playlist, so the extension knows whose notes to request.

## Running it locally

You need Node.js 18+, a Firebase project with Firestore enabled, and an app from the [Spotify developer dashboard](https://developer.spotify.com/dashboard).

```bash
git clone https://github.com/gracphan/spotify-notes-backend.git
cd spotify-notes-backend
npm install
```

Create a `.env` file:

```
PORT=3000
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

The Firebase values come from a service account key (Firebase console → Project settings → Service accounts).

Then start the server:

```bash
npm start
```

To use it with your own build of the extension, change the allowed `chrome-extension://` origin in `src/app.js` to your extension's ID.
