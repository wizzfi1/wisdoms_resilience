# Creator Card API

A microservice API that lets creators publish shareable profile cards showcasing their links and service rates.

Built on the [Resilience17 Node.js template](https://github.com/the17thstudio/node-template) using Node.js, Express, and MongoDB.

**Live API:** https://wisdoms-resilience.onrender.com  
**API Docs:** https://wisdoms-resilience.onrender.com/api-docs

---

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/creator-cards` | Create a new creator card |
| `GET` | `/creator-cards/:slug` | Retrieve a card by slug |
| `DELETE` | `/creator-cards/:slug` | Soft-delete a card by slug |
| `GET` | `/health` | Health check |

No authentication required. No URL versioning.

---

## Quick Start

```bash
# Clone and install
git clone https://github.com/wizzfi1/wisdoms_resilience.git
cd wisdoms_resilience
npm install

# Configure environment
cp .env.example .env
# Add your MONGODB_URI to .env

# Start the server
node bootstrap.js
```

The server starts on `PORT` (default `3000`). Swagger UI is available at `/api-docs`.

---

## Example Requests

**Create a card:**
```bash
curl -X POST http://localhost:3000/creator-cards \
  -H "Content-Type: application/json" \
  -d '{
    "title": "George Cooks",
    "slug": "george-cooks",
    "creator_reference": "crt_8f2k1m9x4p7w3q5z",
    "status": "published"
  }'
```

**Retrieve a card:**
```bash
curl http://localhost:3000/creator-cards/george-cooks
```

**Retrieve a private card:**
```bash
curl http://localhost:3000/creator-cards/vip-card?access_code=A1B2C3
```

**Delete a card:**
```bash
curl -X DELETE http://localhost:3000/creator-cards/george-cooks \
  -H "Content-Type: application/json" \
  -d '{"creator_reference": "crt_8f2k1m9x4p7w3q5z"}'
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default `3000`) |
| `MONGODB_URI` | MongoDB connection string |
| `NODE_ENV` | Environment (`development` / `production`) |
| `LOG_APP_REQUEST` | Set to `1` to enable request logging |

---

## Tech Stack

- **Runtime:** Node.js + Express.js
- **Database:** MongoDB (Mongoose) with ULID primary keys
- **Validation:** VSL (template's custom validator DSL)
- **Docs:** Swagger UI (`swagger-ui-express`)
- **Linting:** ESLint (Airbnb) + Prettier
- **CI:** GitHub Actions
- **Deployment:** Render

---

## Project Structure

```
endpoints/creator-cards/   # Route handlers (create, get, delete)
services/creator-card/     # Business logic
repository/creator-card/   # Database access layer
models/creator-card.js     # Mongoose schema
messages/creator-card.js   # Error messages
core/                      # Template internals (untouched)
```

---

## Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| `SL02` | 400 | Slug already taken |
| `AC01` | 400 | `access_code` required for private cards |
| `AC05` | 400 | `access_code` not allowed on public cards |
| `NF01` | 404 | Card not found |
| `NF02` | 404 | Card exists but is a draft |
| `AC03` | 403 | Private card — access code required |
| `AC04` | 403 | Invalid access code |
