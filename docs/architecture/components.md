# Logical Components

This section identifies the major logical components of the system. In our Firebase architecture, these are not standalone microservices but logical groupings of client-side code (interacting with Firebase SDKs) and serverless Cloud Functions.

## User & Auth Component

*   **Responsibility:** Manages user identity, authentication, profile data, network connections, and moderator permissions.
*   **Implementation:**
    *   **Client-side:** Uses the Firebase Auth SDK for sign-up, login, and session management. Profile data is managed through direct, secure calls to Cloud Firestore.
    *   **Cloud Functions:** A Cloud Function is used to grant/revoke moderator permissions, as this requires elevated privileges.
*   **Dependencies:** `Firebase Authentication`, `Cloud Firestore`.

## Post Component

*   **Responsibility:** Manages the full lifecycle of partnership posts, including creation, editing, and deletion. It also handles expressions of interest.
*   **Implementation:**
    *   **Client-side:** Core CRUD (Create, Read, Update, Delete) operations for posts are handled directly from the client via secure Firestore rules.
*   **Dependencies:** `Cloud Firestore`.

## Messaging Component

*   **Responsibility:** Manages the entire real-time messaging system, including one-on-one chats, group chats, message requests, and file attachments.
*   **Implementation:**
    *   **Client-side:** Real-time listeners on Firestore collections provide the real-time chat experience. Messages are written directly to Firestore. File uploads are handled by the Firebase Storage SDK.
    *   **Cloud Functions:** A Cloud Function could be triggered on new messages for tasks like sending push notifications (a future feature).
*   **Dependencies:** `Cloud Firestore`, `Firebase Storage`.

## Payment Component

*   **Responsibility:** Handles the subscription lifecycle, including trial periods and monthly payments. It updates the `subscription_status` on the User model.
*   **Implementation:**
    *   **Client-side:** The client initiates the payment process.
    *   **Cloud Functions:** A secure Cloud Function communicates with the external payment gateway to process payments and securely update the user's subscription status in Firestore upon successful payment.
*   **Dependencies:** `External Payment Gateway`, `Cloud Firestore`.

