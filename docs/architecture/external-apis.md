# External APIs

This section documents all the third-party integrations and external services required for the platform, including their purpose, authentication, and key endpoints.

## Payment Gateway API

* **Purpose:** To securely process cryptocurrency and fiat payments for monthly subscriptions.
* **Documentation:** `{{api_docs_url}}` (TBD - we will need to select a specific provider).
* **Base URL(s):** `{{api_base_url}}`.
* **Authentication:** API Key or OAuth 2.0.
* **Rate Limits:** `{{rate_limits}}` (TBD).

**Key Endpoints Used:**

* `POST /payments` - To create a new subscription payment.
* `GET /subscriptions/{id}` - To retrieve subscription status.
* `POST /webhooks/payment-status` - To receive payment status updates.

