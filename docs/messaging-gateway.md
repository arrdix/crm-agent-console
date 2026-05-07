# Messaging Gateway API Documentation

Default base URL: `http://localhost:3001`

The application listens on `APP_PORT` when that environment variable is set. For example, if `APP_PORT=7101`, use `http://localhost:7101`.

## Authentication

Protected API endpoints require an API key in the `x-api-key` header:

```http
x-api-key: <API_KEY_MARKETING | API_KEY_CS | API_KEY_ADMIN value>
```

The following endpoints are protected by `ApiKeyGuard`:

- `POST /sessions/start`
- `POST /sessions/logout`
- `GET /sessions/status/:sessionId`
- `POST /send-message`
- `POST /send-media`
- `POST /send-email`
- `POST /broadcast`

Dashboard endpoints under `/dashboard` and `GET /` are not protected by `ApiKeyGuard`.

Authentication errors:

```json
{
    "statusCode": 401,
    "message": "API key was not found in the X-API-KEY header.",
    "error": "Unauthorized"
}
```

```json
{
    "statusCode": 403,
    "message": "Invalid API key.",
    "error": "Forbidden"
}
```

## Validation

The app uses a global NestJS `ValidationPipe` with:

- `whitelist: true`
- `forbidNonWhitelisted: true`
- `transform: true`
- implicit conversion enabled

Request body fields are validated against DTOs. Unknown JSON or form fields are rejected. DTO validation failures return `400 Bad Request`.

Example validation error:

```json
{
    "message": ["property extra should not exist"],
    "error": "Bad Request",
    "statusCode": 400
}
```

## Multipart Uploads

Uploaded files are stored temporarily in `tmp/`.

- `POST /send-media` uses multipart field `media`.
- `POST /send-email` uses multipart field `attachments`.
- The upload limit is `10 MB` per file.
- Email accepts up to `5` attachment files.
- Uploaded media and attachments are cleaned up by consumers after processing, and by controllers if queue publishing fails.

## Root

### `GET /`

Returns a basic application response.

Authentication: not required.

Success response: `200 OK`

```text
Hello World!
```

## Sessions

### `POST /sessions/start`

Starts or reconnects a WhatsApp session. If the session needs QR authentication, the response includes the QR value.

Authentication: required.

Headers:

```http
Content-Type: application/json
x-api-key: <api-key>
```

Request body:

| Field       | Type   | Required | Notes                         |
| ----------- | ------ | -------- | ----------------------------- |
| `sessionId` | string | yes      | Non-empty session identifier. |

Example request:

```json
{
    "sessionId": "marketing-main"
}
```

Success response: `201 Created`

Already connected:

```json
{
    "success": true,
    "message": "Session is already connected",
    "status": "connected"
}
```

Waiting for scan:

```json
{
    "success": true,
    "message": "Please scan the QR code",
    "status": "waiting_for_scan",
    "qr": "<qr-code-data>"
}
```

Connecting or failed:

```json
{
    "success": true,
    "message": "Session is connecting...",
    "status": "connecting"
}
```

Common errors:

- `400 Bad Request` for invalid body fields.
- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.

### `POST /sessions/logout`

Logs out an existing WhatsApp session.

Authentication: required.

Headers:

```http
Content-Type: application/json
x-api-key: <api-key>
```

Request body:

| Field       | Type   | Required | Notes                         |
| ----------- | ------ | -------- | ----------------------------- |
| `sessionId` | string | yes      | Non-empty session identifier. |

Example request:

```json
{
    "sessionId": "marketing-main"
}
```

Success response: `201 Created`

```json
{
    "success": true,
    "message": "Session marketing-main logged out successfully."
}
```

Common errors:

- `400 Bad Request` for invalid body fields.
- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.
- `404 Not Found` when the session does not exist:

```json
{
    "success": false,
    "message": "Session not found."
}
```

### `GET /sessions/status/:sessionId`

Returns the current state of a WhatsApp session.

Authentication: required.

Headers:

```http
x-api-key: <api-key>
```

Path parameters:

| Parameter   | Type   | Required | Notes               |
| ----------- | ------ | -------- | ------------------- |
| `sessionId` | string | yes      | Session identifier. |

Success response: `200 OK`

Connected or connecting:

```json
{
    "success": true,
    "status": "connected",
    "lastSeen": "2026-05-05T08:30:00.000Z"
}
```

Waiting for scan:

```json
{
    "success": true,
    "status": "waiting_for_scan",
    "lastSeen": "2026-05-05T08:30:00.000Z",
    "qr": "<qr-code-data>",
    "message": "QR code is available to scan"
}
```

Common errors:

- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.
- `404 Not Found` when the session does not exist:

```json
{
    "success": false,
    "message": "Session not found",
    "status": "not_found"
}
```

## WhatsApp Messages

### Inbound WhatsApp Webhook

When a connected WhatsApp session receives an inbound message, the gateway normalizes the Baileys message and publishes it to the durable RabbitMQ queue `whatsapp_inbound_queue`.

The inbound consumer delivers the queued event to the globally configured webhook URL:

```http
POST <WHATSAPP_INBOUND_WEBHOOK_URL>
Content-Type: application/json
x-webhook-secret: <WHATSAPP_INBOUND_WEBHOOK_SECRET>
```

Required configuration:

| Variable                          | Required | Notes                                                                                                                                  |
| --------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `WHATSAPP_INBOUND_WEBHOOK_URL`    | no       | Next.js endpoint that receives inbound WhatsApp events. If unset, inbound events are acknowledged and skipped after logging a warning. |
| `WHATSAPP_INBOUND_WEBHOOK_SECRET` | no       | Shared secret sent in `x-webhook-secret`. Use the same value in the Next.js route validation.                                          |

Delivery behavior:

- Only messages where `fromMe === false` and `message` exists are queued.
- The existing `"robot"` auto-reply behavior still runs after queueing the inbound event.
- Webhook requests use a `5s` timeout.
- The consumer `ack`s on successful `2xx` webhook delivery.
- Network errors and non-2xx webhook responses are `nack`ed to RabbitMQ retry/DLX handling.
- Media messages are not downloaded or forwarded in v1. The payload includes extracted text/caption and `messageType` only.

Payload:

```json
{
    "event": "whatsapp.message.received",
    "sessionId": "sales",
    "messageId": "BAE5...",
    "from": "628123456789@s.whatsapp.net",
    "phone": "628123456789",
    "pushName": "Unknown",
    "text": "hello",
    "messageType": "text",
    "timestamp": 1710000000,
    "isGroup": false,
    "rawRemoteJid": "628123456789@s.whatsapp.net"
}
```

Payload fields:

| Field          | Type    | Notes                                                                                                                                            |
| -------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `event`        | string  | Always `whatsapp.message.received`.                                                                                                              |
| `sessionId`    | string  | Gateway WhatsApp session that received the message.                                                                                              |
| `messageId`    | string  | Baileys message key ID. Consumers should use this for idempotent inserts.                                                                        |
| `from`         | string  | Sender JID. For group messages, this is the participant JID when available.                                                                      |
| `phone`        | string  | Numeric value extracted from `from`.                                                                                                             |
| `pushName`     | string  | WhatsApp push name, or `Unknown`.                                                                                                                |
| `text`         | string  | Extracted text, caption, or selected response label when available.                                                                              |
| `messageType`  | string  | Normalized type such as `text`, `image`, `video`, `audio`, `document`, `sticker`, `button_response`, `list_response`, or `interactive_response`. |
| `timestamp`    | number  | WhatsApp message timestamp.                                                                                                                      |
| `isGroup`      | boolean | `true` when `rawRemoteJid` is a group JID.                                                                                                       |
| `rawRemoteJid` | string  | Original `msg.key.remoteJid`.                                                                                                                    |

Recommended Next.js route behavior:

```ts
// app/api/whatsapp/inbound/route.ts
// 1. Validate x-webhook-secret against WHATSAPP_INBOUND_WEBHOOK_SECRET.
// 2. Upsert/create the contact by phone.
// 3. Insert the inbound message idempotently by messageId.
// 4. Return 2xx only after the durable DB write succeeds.
```

### `POST /send-message`

Queues a WhatsApp text message for delivery. API-queued WhatsApp messages are published with `humanize: true`.

Authentication: required.

Headers:

```http
Content-Type: application/json
x-api-key: <api-key>
```

Request body:

| Field        | Type   | Required | Notes                                                                                          |
| ------------ | ------ | -------- | ---------------------------------------------------------------------------------------------- |
| `sessionId`  | string | yes      | Non-empty WhatsApp session identifier.                                                         |
| `number`     | string | yes      | Indonesian mobile phone number accepted by `IsMobilePhone('id-ID')`.                           |
| `message`    | string | yes      | Non-empty message text.                                                                        |
| `webhookUrl` | string | no       | Optional webhook URL included in the queued payload. URL validation is currently not enforced. |

Example request:

```json
{
    "sessionId": "marketing-main",
    "number": "081234567890",
    "message": "Hello from the messaging gateway",
    "webhookUrl": "https://example.com/webhooks/whatsapp"
}
```

Success response: `202 Accepted`

```json
{
    "success": true,
    "message": "Message queued successfully."
}
```

Common errors:

- `400 Bad Request` for invalid body fields or queue publishing failure.
- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.

### `POST /send-media`

Queues a WhatsApp media message for delivery. API-queued WhatsApp media messages are published with `humanize: true`.

Authentication: required.

Headers:

```http
Content-Type: multipart/form-data
x-api-key: <api-key>
```

Multipart fields:

| Field       | Type   | Required | Notes                                                                |
| ----------- | ------ | -------- | -------------------------------------------------------------------- |
| `sessionId` | string | yes      | Non-empty WhatsApp session identifier.                               |
| `number`    | string | yes      | Indonesian mobile phone number accepted by `IsMobilePhone('id-ID')`. |
| `caption`   | string | no       | Optional media caption.                                              |
| `media`     | file   | yes      | Uploaded file. Maximum size: `10 MB`.                                |

Example form:

```text
sessionId=marketing-main
number=081234567890
caption=Product catalog
media=@catalog.pdf
```

Success response: `202 Accepted`

```json
{
    "success": true,
    "message": "Media delivery task queued successfully."
}
```

Common errors:

- `400 Bad Request` for invalid fields, missing `media`, a file larger than `10 MB`, or queue publishing failure.
- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.

## Email

### `POST /send-email`

Queues an email for delivery, optionally with attachments.

Authentication: required.

Headers:

```http
Content-Type: multipart/form-data
x-api-key: <api-key>
```

Use `application/json` when sending an email without attachments.

Request body or multipart fields:

| Field         | Type    | Required | Notes                                                                                                                               |
| ------------- | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `to`          | string  | yes      | Recipient email address.                                                                                                            |
| `subject`     | string  | yes      | Non-empty email subject.                                                                                                            |
| `body`        | string  | yes      | Non-empty email body.                                                                                                               |
| `isHtml`      | boolean | no       | `true` or `false`. Multipart string value `"true"` is transformed to `true`; other values default to `false` in the queued payload. |
| `attachments` | file[]  | no       | Up to `5` files. Maximum size: `10 MB` per file.                                                                                    |

Example multipart form:

```text
to=customer@example.com
subject=Invoice
body=<p>Your invoice is attached.</p>
isHtml=true
attachments=@invoice.pdf
```

Example JSON body without attachments:

```json
{
    "to": "customer@example.com",
    "subject": "Invoice",
    "body": "Your invoice is ready.",
    "isHtml": false
}
```

Success response: `202 Accepted`

```json
{
    "success": true,
    "message": "Email task with attachments queued successfully."
}
```

Common errors:

- `400 Bad Request` for invalid fields, a file larger than `10 MB`, or queue publishing failure.
- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.

## Broadcast

### `POST /broadcast`

Queues a WhatsApp text broadcast to multiple recipients. The session must exist and be connected.

Authentication: required.

Headers:

```http
Content-Type: application/json
x-api-key: <api-key>
```

Request body:

| Field                 | Type   | Required | Notes                                  |
| --------------------- | ------ | -------- | -------------------------------------- |
| `sessionId`           | string | yes      | Non-empty WhatsApp session identifier. |
| `message`             | string | yes      | Non-empty broadcast message.           |
| `recipients`          | array  | yes      | Non-empty array of recipient objects.  |
| `recipients[].number` | string | yes      | Non-empty recipient number string.     |

Example request:

```json
{
    "sessionId": "marketing-main",
    "message": "Campaign is live",
    "recipients": [{ "number": "6281234567890" }, { "number": "6289876543210" }]
}
```

Success response: `202 Accepted`

```json
{
    "success": true,
    "message": "Broadcast queued successfully for 2 recipients."
}
```

Common errors:

- `400 Bad Request` for invalid fields.
- `400 Bad Request` when the session is missing or not connected:

```json
{
    "success": false,
    "message": "Session 'marketing-main' was not found or is not connected. Please start it and scan the QR code."
}
```

- `401 Unauthorized` when `x-api-key` is missing.
- `403 Forbidden` when `x-api-key` is invalid.

## Dashboard Routes

Dashboard routes render EJS pages or support the dashboard UI. They are not protected by `ApiKeyGuard`.

### `GET /dashboard`

Renders the dashboard page with current session IDs, statuses, and QR codes for sessions waiting for scan.

Authentication: not required.

Success response: `200 OK`

Response body: rendered HTML from `views/dashboard.ejs`.

### `POST /dashboard/start-session`

Starts or reconnects a WhatsApp session from the dashboard UI.

Authentication: not required.

Headers:

```http
Content-Type: application/json
```

Request body:

| Field       | Type   | Required | Notes                         |
| ----------- | ------ | -------- | ----------------------------- |
| `sessionId` | string | yes      | Non-empty session identifier. |

Success response: `200 OK`

```json
{
    "success": true,
    "message": "Please scan the QR code",
    "status": "waiting_for_scan",
    "qr": "<qr-code-data>"
}
```

Common errors:

- `400 Bad Request` for invalid body fields.

### `POST /dashboard/logout-session`

Logs out an existing WhatsApp session from the dashboard UI.

Authentication: not required.

Headers:

```http
Content-Type: application/json
```

Request body:

| Field       | Type   | Required | Notes                         |
| ----------- | ------ | -------- | ----------------------------- |
| `sessionId` | string | yes      | Non-empty session identifier. |

Success response: `200 OK`

```json
{
    "success": true,
    "message": "Session marketing-main logged out successfully."
}
```

Common errors:

- `400 Bad Request` for invalid body fields.
- `404 Not Found` when the session does not exist:

```json
{
    "success": false,
    "message": "Session not found."
}
```

### `GET /dashboard/broadcast`

Renders the dashboard broadcast page.

Authentication: not required.

Success response: `200 OK`

Response body: rendered HTML from `views/broadcast.ejs`.

### `POST /dashboard/broadcast`

Queues a WhatsApp text broadcast from the dashboard UI. The session must exist and be connected.

Authentication: not required.

Headers:

```http
Content-Type: application/json
```

Request body:

| Field                 | Type   | Required | Notes                                                                                                                                            |
| --------------------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sessionId`           | string | yes      | Non-empty WhatsApp session identifier.                                                                                                           |
| `message`             | string | yes      | Non-empty broadcast message.                                                                                                                     |
| `recipients`          | array  | yes      | Non-empty array of recipient objects.                                                                                                            |
| `recipients[].number` | string | yes      | Non-empty recipient number string. Dashboard broadcast formats numbers through `PhoneFormatterHelper.doFormat`, defaulting to country code `62`. |

Example request:

```json
{
    "sessionId": "marketing-main",
    "message": "Campaign is live",
    "recipients": [{ "number": "081234567890" }, { "number": "089876543210" }]
}
```

Success response: `202 Accepted`

```json
{
    "success": true,
    "message": "Broadcast queued successfully for 2 recipients."
}
```

Common errors:

- `400 Bad Request` for invalid fields.
- `400 Bad Request` when the session is missing or not connected:

```json
{
    "success": false,
    "message": "Session 'marketing-main' was not found or is not connected. Please start it and scan the QR code on the dashboard page."
}
```

## Socket.IO Events

The WhatsApp gateway broadcasts session status updates to connected Socket.IO clients. CORS is enabled for the gateway.

### `session:status`

Direction: server to client.

Payload:

| Field       | Type           | Notes                                          |
| ----------- | -------------- | ---------------------------------------------- |
| `sessionId` | string         | WhatsApp session identifier.                   |
| `status`    | string         | Current session status.                        |
| `qr`        | string \| null | QR code data when available, otherwise `null`. |

Example payload:

```json
{
    "sessionId": "marketing-main",
    "status": "waiting_for_scan",
    "qr": "<qr-code-data>"
}
```

## Runtime Queues

RabbitMQ queues are durable. Failed jobs are routed through dead-letter exchanges and retry queues.

| Purpose                           | Main queue               | Retry queue                    | Dead-letter exchange   | Retry TTL  |
| --------------------------------- | ------------------------ | ------------------------------ | ---------------------- | ---------- |
| Outbound WhatsApp send jobs       | `whatsapp_queue`         | `whatsapp_queue_retry`         | `whatsapp_dlx`         | `30000` ms |
| Inbound WhatsApp webhook delivery | `whatsapp_inbound_queue` | `whatsapp_inbound_queue_retry` | `whatsapp_inbound_dlx` | `30000` ms |
| Email send jobs                   | `email_queue`            | `email_queue_retry`            | `email_dlx`            | `60000` ms |

Inbound WhatsApp webhook delivery is retried by nacking failed queue messages. Configure the Next.js endpoint to return `2xx` only after the inbound message is durably stored.
