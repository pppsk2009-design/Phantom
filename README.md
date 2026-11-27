# PWUP Standalone License Server

A small standalone license API for a legitimate application. It is intentionally separate from game modification, packet interception, or cheat functionality.

## Run locally

1. Install Node.js 18 or newer.
2. Set a strong admin token (at least 24 characters):
   - Linux/macOS: `export ADMIN_TOKEN="replace-with-a-long-random-secret"`
   - Windows PowerShell: `$env:ADMIN_TOKEN="replace-with-a-long-random-secret"`
3. Run `npm start`.

## Create a 3-hour key

Send an authenticated request to `POST /admin/keys`:

```bash
curl -X POST http://localhost:3000/admin/keys \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"hours":3,"count":1,"note":"test license"}'
```

The API returns a key like `PWUP-A1B2-C3D4-E5F6`. The three-hour period starts when the key is created.

## Validate a key

`POST /api/validate` with JSON body:

```json
{"key":"PWUP-A1B2-C3D4-E5F6"}
```

The response contains `valid: true` only while the key exists, is active, and has not expired.

## List keys

`GET /admin/keys` with the same Bearer token.

## Important deployment notes

- Set `ADMIN_TOKEN` in your hosting provider's environment-variable settings. Never put it in browser JavaScript or a public repository.
- Use HTTPS in production.
- This demo stores data in `licenses.json`; deploy only on a host with persistent disk. For ephemeral/serverless hosts, replace the JSON store with a managed database.
- This API is not connected to the previously supplied game source. It is for a separate legitimate application only.
