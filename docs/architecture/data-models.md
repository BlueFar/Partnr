# Data Models

This section defines the core data models of the Web3 Partnership Marketplace. These models will be implemented as **collections** and **documents** within Cloud Firestore.

## User

* **Purpose:** Represents a project or individual on the platform. It holds all profile information and tracks connections.
* **Key Attributes:** `id` (unique identifier), `name` (project name), `profile_details` (in-depth description), `social_links` (Discord, X, Telegram), `is_verified` (boolean), `subscription_status` (active, trial, expired), `moderators` (array of user IDs, max 3).
* **Relationships:** A `User` can create many `Post`s. A `User` can send and receive many `Message`s. A `User` has many `Network` connections. A `User` can save many `Post`s. A `User` can have up to 3 `Moderators`. A `User` has one `UserSubscription`.

## Post

* **Purpose:** Represents a single partnership opportunity created by a user.
* **Key Attributes:** `id` (unique identifier), `creator_id` (foreign key to `User`), `title` (post title displayed on cards), `quick_pitch` (short description with character limit for card display), `full_details` (long description with rich text and multimedia support), `partnership_type` (single selection from predefined partnership types with color coding), `banner_image` (optional banner image URL for explore page display), `proposal_count` (number of proposals received), `status` (active, ended), `created_at`, `updated_at`.
* **Relationships:** A `Post` belongs to one `User`. A `Post` can have many `Interest`s (proposals). A `Post` can be saved by many `User`s.

## Interest

* **Purpose:** Represents a user's expression of interest in a post. This is the initial contact before a message channel is created.
* **Key Attributes:** `id` (unique identifier), `post_id` (foreign key to `Post`), `sender_id` (foreign key to `User`), `message` (the mandatory message), `status` (pending, accepted, declined), `created_at`.
* **Relationships:** An `Interest` belongs to one `Post` and one `User`.

## Message

* **Purpose:** Represents a single message within a conversation.
* **Key Attributes:** `id` (unique identifier), `chat_id` (foreign key to `Chat`), `sender_id` (foreign key to `User`), `content` (message text), `attachment` (object with `url`, `type`, `name`, `size`), `timestamp`.
* **Relationships:** A `Message` belongs to one `Chat` and one `User`.

## Chat

* **Purpose:** Represents a conversation between two or more users.
* **Key Attributes:** `id` (unique identifier), `type` (1-on-1, group), `participants` (array of user IDs), `created_at`.
* **Relationships:** A `Chat` can have many `Message`s.

## Network

* **Purpose:** Represents the connections between users, similar to a social graph.
* **Key Attributes:** `id` (unique identifier), `user_id_1`, `user_id_2`, `status` (connected, pending), `created_at`.
* **Relationships:** A `Network` connection links two `User`s.

## SubscriptionPlan

* **Purpose:** Represents available subscription plans with features and pricing.
* **Key Attributes:** `id` (unique identifier), `name` (plan name), `displayName` (user-friendly name), `description`, `price` (monthly/annual pricing), `features` (array of features), `maxUsers`, `maxProjects`, `storageLimit` (in GB), `supportLevel` (basic, priority, premium), `active` (boolean).
* **Relationships:** A `SubscriptionPlan` can have many `UserSubscription`s.

## UserSubscription

* **Purpose:** Represents a user's active or historical subscription to a plan.
* **Key Attributes:** `id` (unique identifier), `userId` (foreign key to User), `planId` (foreign key to SubscriptionPlan), `status` (trial, active, expired, cancelled, past_due), `billingCycle` (monthly, annual), `currentPeriodStart`, `currentPeriodEnd`, `trialStart`, `trialEnd`, `cancelAtPeriodEnd` (boolean).
* **Relationships:** A `UserSubscription` belongs to one `User` and one `SubscriptionPlan`.

## AdminAuditLog

* **Purpose:** Tracks administrative actions for security and compliance.
* **Key Attributes:** `id` (unique identifier), `adminUserId` (who performed the action), `targetUserId` (who was affected), `action` (type of action), `oldValue`, `newValue`, `reason`, `timestamp`, `ipAddress`.
* **Relationships:** An `AdminAuditLog` references a `User` (both admin and target).

---
