# Core Workflows

This section illustrates the key system workflows using sequence diagrams. These diagrams show the interactions between the user, the frontend, and the Firebase services.

## Workflow: Login & Subscription Check

**User Goal:** A user wants to log in and access the platform.

### Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend as Next.js App
    participant Auth as Firebase Auth
    participant Firestore as Cloud Firestore

    User->>Frontend: Enters credentials and clicks Login
    Frontend->>Auth: signInWithEmailAndPassword(email, password)
    Auth-->>Frontend: Returns UserCredential (incl. UID)
    Frontend->>Firestore: getDoc(doc(db, "users", UID))
    Firestore-->>Frontend: Returns user document with subscription_status
    alt Subscription is active or on trial
        Frontend->>User: Redirects to Feeds Page
    else Subscription is expired
        Frontend->>User: Redirects to Subscription Renewal Page
    end
```

---
