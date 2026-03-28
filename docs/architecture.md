# Web3 Partnership Marketplace Firebase Architecture Document

## Introduction

This document outlines the complete architecture for the Web3 Partnership Marketplace, built on a **Next.js** frontend and the **Firebase** serverless platform. It serves as the single source of truth for AI-driven development.

### Change Log

| Date       | Version | Description                                         | Author            |
| :--------- | :------ | :-------------------------------------------------- | :---------------- |
| 2025-08-18 | 2.1     | Aligned with PRD: Added Saved Posts, Feeds strategy, and Cryptomus payment gateway. | Winston (Architect) |
| 2025-08-18 | 2.0     | Updated architecture to a serverless Firebase model | Winston (Architect) |
| TBD        | 1.0     | Initial draft of the Fullstack Architecture Document| Winston (Architect) |


---

## High Level Architecture

This section provides a high-level overview of the system architecture, including its major components, data flow, and the key patterns that will guide its design and implementation.

### Technical Summary

The platform will be built using a **Next.js** frontend and a **Firebase** backend. This serverless architecture leverages a suite of managed Google Cloud services, which significantly reduces backend operational overhead. The Next.js application will handle all user-facing interactions and will be deployed on **Firebase Hosting**. It will communicate directly and securely with Firebase services for data, authentication, and file storage.

### High Level Overview

The architectural style is a **serverless web application**. The frontend, built with Next.js, provides a rich, responsive user experience. The backend is not a single monolithic server but a collection of managed services:
- **Firebase Authentication** will handle user identity.
- **Cloud Firestore** will serve as the primary NoSQL database for all application data.
- **Firebase Storage** will be used for storing user-uploaded files like images and documents.
- **Firebase Cloud Functions** will be used for running isolated backend logic in a trusted environment, such as processing payments or interacting with third-party social media APIs.

This approach provides excellent scalability, security, and allows the development team to focus on features rather than infrastructure management.

### High Level Project Diagram

```mermaid
graph TD
    subgraph User
        A[User]
    end

    subgraph Firebase
        B(Next.js App on Firebase Hosting)
        C{Firebase Services}
    end

    subgraph External Services
        H[Social Media APIs]
        I[Payment Gateway]
    end

    A -->|Browser/Mobile| B;
    B -->|Client-Side SDK| C;

    subgraph Firebase Services
        C --> D[Auth];
        C --> E[Cloud Firestore];
        C --> F[Storage];
        C --> G[Cloud Functions];
    end

    G --> H;
    G --> I;
```

---

## Tech Stack

This is the definitive technology selection for the entire project. All development must use the exact versions and technologies defined here.

| Category | Technology | Version | Purpose | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js | `TBD` | Serves the user interface and provides routing. | Chosen starter template for performance and developer experience. |
| **Backend Platform** | Firebase | `TBD` | Provides database, authentication, and serverless functions. | Offers a fully managed, scalable, and integrated backend, reducing operational overhead. |
| **Language** | TypeScript | `TBD` | Primary development language for type safety and tooling. | Reduces bugs and improves code quality. |
| **Styling** | Tailwind CSS | `TBD` | Utility-first CSS framework for rapid and consistent styling. | Highly customizable and pairs well with Next.js for a "custom app" feel. |
| **Database** | Cloud Firestore | `TBD` | NoSQL document database for storing all application data. | Native to Firebase, highly scalable, and offers real-time data synchronization. |
| **File Storage** | Firebase Storage | `TBD` | Stores user-uploaded content like images and documents. | Secure, scalable, and integrates directly with the Firebase SDKs. |
| **Authentication** | Firebase Authentication | `TBD` | Handles user registration, login, and session management. | Secure, easy to implement, and supports various providers. |
| **Serverless Functions** | Firebase Cloud Functions | `TBD` | For backend logic that needs to run in a trusted environment. | Tightly integrated with Firestore and Auth for secure operations. |
| **Hosting** | Firebase Hosting | `TBD` | Platform for hosting the Next.js application. | Provides a global CDN, SSL, and seamless deployments for Next.js apps. |

---

## Data Models

This section defines the core data models of the Web3 Partnership Marketplace. These models will be implemented as **collections** and **documents** within Cloud Firestore.

### User

* **Purpose:** Represents a project or individual on the platform. It holds all profile information and tracks connections.
* **Key Attributes:** `id` (unique identifier), `name` (project name), `profile_details` (in-depth description), `social_links` (Discord, X, Telegram), `is_verified` (boolean), `subscription_status` (new attribute), `moderators` (array of user IDs, max 3).
* **Relationships:** A `User` can create many `Post`s. A `User` can send and receive many `Message`s. A `User` has many `Network` connections. A `User` can save many `Post`s. A `User` can have up to 3 `Moderators`.

### Post

* **Purpose:** Represents a single partnership opportunity created by a user.
* **Key Attributes:** `id` (unique identifier), `creator_id` (foreign key to `User`), `quick_pitch` (short description), `full_details` (long description), `tags` (array of strings), `status` (active, ended), `created_at`, `updated_at`.
* **Relationships:** A `Post` belongs to one `User`. A `Post` can have many `Interest`s. A `Post` can be saved by many `User`s.

### Interest

* **Purpose:** Represents a user's expression of interest in a post. This is the initial contact before a message channel is created.
* **Key Attributes:** `id` (unique identifier), `post_id` (foreign key to `Post`), `sender_id` (foreign key to `User`), `message` (the mandatory message), `status` (pending, accepted, declined), `created_at`.
* **Relationships:** An `Interest` belongs to one `Post` and one `User`.

### Message

* **Purpose:** Represents a single message within a conversation.
* **Key Attributes:** `id` (unique identifier), `chat_id` (foreign key to `Chat`), `sender_id` (foreign key to `User`), `content` (message text), `attachment` (object with `url`, `type`, `name`, `size`), `timestamp`.
* **Relationships:** A `Message` belongs to one `Chat` and one `User`.

### Chat

* **Purpose:** Represents a conversation between two or more users.
* **Key Attributes:** `id` (unique identifier), `type` (1-on-1, group), `participants` (array of user IDs), `created_at`.
* **Relationships:** A `Chat` can have many `Message`s.

### Network

* **Purpose:** Represents the connections between users, similar to a social graph.
* **Key Attributes:** `id` (unique identifier), `user_id_1`, `user_id_2`, `status` (connected, pending), `created_at`.
* **Relationships:** A `Network` connection links two `User`s.

---

## Logical Components

This section identifies the major logical components of the system. In our Firebase architecture, these are not standalone microservices but logical groupings of client-side code (interacting with Firebase SDKs) and serverless Cloud Functions.

### User & Auth Component

*   **Responsibility:** Manages user identity, authentication, profile data, network connections, and moderator permissions.
*   **Implementation:**
    *   **Client-side:** Uses the Firebase Auth SDK for sign-up, login, and session management. Profile data is managed through direct, secure calls to Cloud Firestore.
    *   **Cloud Functions:** A Cloud Function is used to grant/revoke moderator permissions, as this requires elevated privileges.
*   **Dependencies:** `Firebase Authentication`, `Cloud Firestore`.

### Post Component

*   **Responsibility:** Manages the full lifecycle of partnership posts, including creation, editing, and deletion. It also handles expressions of interest.
*   **Implementation:**
    *   **Client-side:** Core CRUD (Create, Read, Update, Delete) operations for posts are handled directly from the client via secure Firestore rules.
*   **Dependencies:** `Cloud Firestore`.

### Messaging Component

*   **Responsibility:** Manages the entire real-time messaging system, including one-on-one chats, group chats, message requests, and file attachments.
*   **Implementation:**
    *   **Client-side:** Real-time listeners on Firestore collections provide the real-time chat experience. Messages are written directly to Firestore. File uploads are handled by the Firebase Storage SDK.
    *   **Cloud Functions:** A Cloud Function could be triggered on new messages for tasks like sending push notifications (a future feature).
*   **Dependencies:** `Cloud Firestore`, `Firebase Storage`.

### Payment Component

*   **Responsibility:** Handles the subscription lifecycle, including trial periods and monthly payments. It updates the `subscription_status` on the User model.
*   **Implementation:**
    *   **Client-side:** The client initiates the payment process.
    *   **Cloud Functions:** A secure Cloud Function communicates with the **Cryptomus** payment gateway to process payments and securely update the user's subscription status in Firestore upon successful payment.
*   **Dependencies:** `Cryptomus API`, `Cloud Firestore`.

### Social API Component

*   **Responsibility:** Manages integrations with third-party social media APIs to retrieve follower counts.
*   **Implementation:**
    *   **Cloud Functions:** A scheduled or callable Cloud Function securely queries the external social media APIs using stored API keys and updates the follower counts in Cloud Firestore. This is done on the backend to protect API keys.
*   **Dependencies:** `External Social Media APIs`, `Cloud Firestore`.

---

## Database Schema

This section defines the concrete database schema based on our conceptual data models. This schema will be used to create the database collections and documents, ensuring data integrity and consistency.

### `users` collection
```json
{
  // Document ID is the Firebase Auth User UID
  "name": "string",
  "profile_details": {
    "bio": "string",
    "website": "string"
  },
  "social_links": {
    "discord": "string",
    "x": "string",
    "telegram": "string"
  },
  "is_verified": "boolean",
  "subscription_status": "string", // e.g., 'active', 'trial', 'expired'
  "moderators": ["uid1", "uid2"], // Array of User UIDs, max 3
  "saved_posts": ["post_id1", "post_id2"], // Array of Post IDs
  "message_privacy": "string", // e.g., 'open', 'restricted'
  "unread_counts": {
    "messages": 0,
    "interests": 0
  }
}
```

### `posts` collection
```json
{
  "creator_id": "uid", // Foreign key to users collection
  "quick_pitch": "string",
  "full_details": "string",
  "tags": ["string"],
  "status": "string", // e.g., 'active', 'ended'
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

### `interests` sub-collection (within a `posts` document)
```json
{
  // Document ID is the UID of the user expressing interest
  "message": "string",
  "status": "string", // e.g., 'pending', 'accepted', 'declined'
  "created_at": "timestamp"
}
```

### `chats` collection
```json
{
  "type": "string", // '1-on-1' or 'group'
  "participants": ["uid1", "uid2"], // Array of User UIDs
  "created_at": "timestamp"
}
```

### `messages` sub-collection (within a `chats` document)
```json
{
  "sender_id": "uid",
  "content": "string", // The text content of the message
  "timestamp": "timestamp",
  "attachment": {
    "url": "string", // URL to the file in Firebase Storage
    "type": "string", // e.g., 'image/png', 'application/pdf'
    "name": "string", // Original file name
    "size": "number" // Size in bytes
  }
}
```

### `networks` collection
```json
{
  // A composite document ID like 'uid1_uid2' could be used
  "user_ids": ["uid1", "uid2"],
  "status": "string", // 'pending', 'connected'
  "request_note": "string", // Optional note from sender
  "created_at": "timestamp"
}
```

---

## Scalability & Performance Patterns

This section outlines specific design patterns to address potential performance bottlenecks and ensure the application remains responsive as it scales.

### Feeds Denormalization

*   **Problem:** The "Feeds" page must display posts from a user's network and their network's network. Querying this complex relationship across three levels of connections (`User` -> `Network` -> `User` -> `Post`) in real-time is inefficient and will not scale.
*   **Solution:** We will implement a denormalization pattern using Cloud Functions. A `feed` sub-collection will be created for each user.
    *   **Trigger:** A Cloud Function will trigger whenever a new `Post` is created.
    *   **Action:** The function will identify the creator's network and their network's network. It will then write a copy of the new post (or a reference to it) into the `feed` sub-collection of each relevant user.
*   **Benefit:** This makes the "Feeds" page highly performant, as the frontend only needs to query a single, pre-aggregated collection for the current user.

### Managing Unread Counts

*   **Problem:** The UI requires notification badges to indicate new, unread activity (e.g., messages, interests). Calculating these counts on the client-side by fetching all items would be inefficient.
*   **Solution:** We will store aggregated counters directly on the `users` document in a new `unread_counts` map.
    *   **Trigger:** Cloud Functions will trigger on events like the creation of a new `Message` or `Interest`.
    *   **Action:** The function will use a transaction to atomically increment a counter (e.g., `unread_messages`) on the recipient's user document. When a user views the content, a client-side action will reset the counter.
*   **Benefit:** This provides a highly efficient way to display notification badges without requiring expensive queries.

---

## Source Tree

This section defines the project's folder structure, which reflects our choice of Next.js for the frontend and Firebase for the backend and hosting.

```text
/
├── web/                     # The Next.js frontend application.
│   ├── app/                 # Next.js App Router for UI pages.
│   ├── public/              # Static assets (images, fonts).
│   ├── components/          # Reusable UI components.
│   ├── hooks/               # Custom React hooks.
│   └── types/               # TypeScript type definitions.
├── functions/               # Firebase Cloud Functions.
│   ├── src/                 # Source code for all functions.
│   │   ├── index.ts         # Main entry point for functions.
│   │   └── ...              # Other function files.
│   ├── package.json         # Dependencies for functions.
│   └── tsconfig.json        # TypeScript configuration.
├── docs/                    # Project documentation.
│   ├── prd.md
│   ├── architecture.md
│   └── ...
├── .firebaserc              # Firebase project configuration.
├── firebase.json            # Defines configuration for Firebase Hosting and Functions.
├── firestore.rules          # Security rules for Cloud Firestore.
├── storage.rules            # Security rules for Firebase Storage.
├── .env.example             # Example environment variables for local development.
├── package.json             # Root package.json for the Next.js app.
└── README.md                # Project overview.
```

---

## Infrastructure and Deployment

This section defines the deployment architecture and practices for the project, which is built entirely on the Firebase platform.

### Infrastructure as Code

*   **Tool:** Firebase CLI
*   **Approach:** Our infrastructure (Firestore rules, Storage rules, Functions, Hosting configuration) is defined in configuration files (`firebase.json`, `firestore.rules`, etc.) within our repository. The Firebase CLI reads these files to deploy and manage the infrastructure, providing a consistent and repeatable process.

### Deployment Strategy

*   **CI/CD Platform:** GitHub Actions (or similar)
*   **Strategy:** We will use the Firebase CLI within our CI/CD pipeline to deploy the application.
    *   `firebase deploy --only hosting`: Deploys the Next.js web application to Firebase Hosting. Firebase Hosting provides atomic deployments, meaning the new version is fully uploaded before it goes live, ensuring zero downtime.
    *   `firebase deploy --only functions`: Deploys the Cloud Functions.
*   **Atomic Deployments:** Deployments to Firebase Hosting are atomic. Each deploy creates a new version of the site. This allows for instant rollbacks to any previous version through the Firebase console.

### Environments

Firebase projects are self-contained environments. We will use separate Firebase projects to achieve environment isolation.

*   **Development (`partnr-dev`):** A Firebase project for local development and testing. Developers can use the Firebase Local Emulator Suite to run a local version of all Firebase services.
*   **Staging (`partnr-staging`):** A pre-production Firebase project that mirrors the production environment for final testing, QA, and validation.
*   **Production (`partnr-prod`):** The live Firebase project that serves our users.

### Rollback Strategy

Firebase Hosting maintains a version history of all deployments. Rollbacks are an instant, one-click operation in the Firebase console. We can select any previous deployment and make it the live version immediately.

---

## Core Workflows

This section illustrates the key system workflows using sequence diagrams. These diagrams show the interactions between the user, the frontend, and the Firebase services.

### Workflow: Login & Subscription Check

**User Goal:** A user wants to log in and access the platform.

#### Sequence Diagram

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

## Security and Performance

This section outlines the security and performance considerations for the project.

### Security Requirements

*   **Firebase Security Rules:** The primary mechanism for securing data. We will implement detailed rules for both Firestore and Storage to ensure users can only access their own data.
*   **Authentication Security:** We will leverage Firebase Authentication's built-in security features.
*   **Cloud Function Security:** Functions will be secured to prevent unauthorized invocation. We will validate authentication tokens and input data for all callable functions.
*   **Secrets Management:** All API keys and secrets for external services will be stored securely using Firebase's secret management for Cloud Functions.

### Performance Optimization

*   **Frontend Performance:** We will use Next.js features like code splitting, static generation for marketing pages, and image optimization.
*   **Backend Performance:** We will design our Firestore data structure to allow for efficient queries. We will also use Firestore's offline persistence to provide a seamless experience even with intermittent network connectivity.