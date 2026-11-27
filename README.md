# PWUP License Manager (Vercel)

Standalone time-limited license manager for a legitimate application. It creates keys like `PWUP-AB12-CD34-EF56`, stores them in Upstash Redis, and validates expiry on the server.

## Deploy from GitHub to Vercel
1. Upload all files and folders in this project to the root of a new GitHub repository.
2. In Vercel choose **Add New → Project**, import that GitHub repository, and deploy.
3. Create an Upstash Redis database (via Vercel Marketplace or Upstash console) and copy its REST URL and REST token.
4. In Vercel Project → Settings → Environment Variables add:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `ADMIN_TOKEN` (a random secret at least 24 characters; do not share it)
5. Redeploy after adding the variables.
6. Open the deployed site. Enter `ADMIN_TOKEN`, choose hours and count, then create a key.

## API
- `GET /api/health`
- `POST /api/admin/keys` with `Authorization: Bearer ADMIN_TOKEN` and JSON `{ "hours": 30, "count": 2, "note": "optional" }`
- `GET /api/admin/keys` with the same Authorization header
- `POST /api/validate` with JSON `{ "key": "PWUP-AB12-CD34-EF56" }`

Keys expire based on server time. The admin token must only be used by the administrator. This project is a standalone licensing service and does not integrate with game modification, packet interception, or cheating features.
