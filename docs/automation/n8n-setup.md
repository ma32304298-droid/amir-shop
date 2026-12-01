# Amir Shop — n8n notification automation

## Status
The workflow JSON is an **importable, inactive template**. n8n is not connected to this ChatGPT account and no n8n instance is provisioned from this repository. The order/payment backend is not yet wired to this webhook. Do not activate it until the backend emits authenticated events and credentials are configured.

## Intended flow
1. Backend sends an event after an order is created, payment proof is submitted, or order status changes.
2. n8n validates the event fields and HTML-escapes text.
3. n8n sends an administrator notification through the Resend API.
4. Payment approval remains a manual administrator action. This automation never approves, rejects, or fulfills an order.

## Import and configure
1. In your n8n instance, choose **Import from file** and import `amir-shop-order-alerts.json`.
2. Keep the workflow inactive.
3. Create a Header Auth credential for the webhook: header name `X-Amir-Shop-Webhook`, value a long random secret. Select it on the Webhook node.
4. Create a separate Header Auth credential for Resend: header name `Authorization`, value `Bearer re_...` using a restricted Resend API key. Select it on the HTTP Request node.
5. Replace `YOUR_ADMIN_EMAIL` and `no-reply@YOUR_VERIFIED_DOMAIN` in the HTTP Request body with the real admin address and a verified sender.
6. Use only a backend/Edge Function to call the webhook. Never place the webhook URL or secret in frontend code.
7. Test with a non-production event, verify delivery, and only then activate the workflow.

## Event payload
```json
{
  "eventType": "order.created",
  "orderId": "AMR-123",
  "game": "PUBG Mobile",
  "package": "60 UC",
  "amountMRU": 250,
  "paymentMethod": "Bankily",
  "status": "pending",
  "note": ""
}
```

Supported event types: `order.created`, `payment.proof_submitted`, `order.status_changed`.

## Required production follow-up
- Add a server-side webhook caller with signature/secret validation and retry-safe event IDs.
- Never send customer passwords, payment-account secrets, full proof images, or access tokens in event payloads.
- Add idempotency/deduplication in n8n before enabling retries.
- Configure verified email domain and sender in Resend.
