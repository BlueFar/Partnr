# Database Schema

This section defines the concrete database schema based on our conceptual data models. This schema will be used to create the database collections and documents, ensuring data integrity and consistency.

## `users` collection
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

## `posts` collection
```json
{
  "creator_id": "uid", // Foreign key to users collection
  "title": "string", // Post title displayed on cards - mandatory field
  "quick_pitch": "string", // Short description with character limit for card display - mandatory field
  "full_details": "string", // Long description with rich text and multimedia support - mandatory field
  "partnership_type": "string", // Single partnership type from predefined list (replaces tags array) - mandatory field
  "banner_image": "string", // Optional banner image URL for explore page display
  "proposal_count": "number", // Count of proposals/interests received - defaults to 0
  "status": "string", // e.g., 'active', 'ended' - defaults to 'active'
  "created_at": "timestamp", // Automatic timestamp
  "updated_at": "timestamp" // Automatic timestamp
}
```

## `interests` sub-collection (within a `posts` document)
```json
{
  // Document ID is the UID of the user expressing interest
  "message": "string",
  "status": "string", // e.g., 'pending', 'accepted', 'declined'
  "created_at": "timestamp"
}
```

## `chats` collection
```json
{
  "type": "string", // '1-on-1' or 'group'
  "participants": ["uid1", "uid2"], // Array of User UIDs
  "created_at": "timestamp"
}
```

## `messages` sub-collection (within a `chats` document)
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

## `networks` collection
```json
{
  // A composite document ID like 'uid1_uid2' could be used
  "user_ids": ["uid1", "uid2"],
  "status": "string", // 'pending', 'connected'
  "request_note": "string", // Optional note from sender
  "created_at": "timestamp"
}
```

## `subscription_plans` collection
```json
{
  "name": "string", // e.g., 'free_trial', 'professional'
  "displayName": "string", // e.g., 'Professional Plan'
  "description": "string",
  "price": {
    "monthly": "number",
    "annual": "number"
  },
  "features": ["string"], // Array of features included
  "popular": "boolean",
  "trialDays": "number", // Optional trial period
  "maxUsers": "number", // -1 for unlimited
  "maxProjects": "number", // -1 for unlimited
  "storageLimit": "number", // in GB
  "supportLevel": "string", // 'basic', 'priority', 'premium'
  "stripePriceIdMonthly": "string", // For future payment integration
  "stripePriceIdAnnual": "string", // For future payment integration
  "active": "boolean",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

## `user_subscriptions` collection
```json
{
  "userId": "string", // Foreign key to users collection
  "planId": "string", // Foreign key to subscription_plans collection
  "status": "string", // 'trial', 'active', 'expired', 'cancelled', 'past_due'
  "billingCycle": "string", // 'monthly', 'annual'
  "currentPeriodStart": "timestamp",
  "currentPeriodEnd": "timestamp",
  "trialStart": "timestamp", // Optional for trial subscriptions
  "trialEnd": "timestamp", // Optional for trial subscriptions
  "cancelAtPeriodEnd": "boolean",
  "stripeSubscriptionId": "string", // For future payment integration
  "stripeCustomerId": "string", // For future payment integration
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

## `admin_audit_logs` collection
```json
{
  "adminUserId": "string", // UID of admin who performed action
  "targetUserId": "string", // UID of user affected by action
  "action": "string", // e.g., 'subscription_updated', 'user_suspended'
  "details": {
    "oldValue": "any", // Previous state
    "newValue": "any", // New state
    "reason": "string" // Admin's reason for action
  },
  "metadata": {
    "ipAddress": "string",
    "userAgent": "string",
    "sessionId": "string"
  },
  "timestamp": "timestamp"
}
```

---
