# Source Tree

This section defines the project's folder structure, which reflects our choice of Next.js for the frontend and Firebase for the backend and hosting.

```text
/
├── web/                     # The Next.js frontend application.
│   ├── src/                 # Source directory for the application.
│   │   ├── app/             # Next.js App Router for UI pages.
│   │   │   ├── membership/  # Unified subscription experience page.
│   │   │   ├── subscription/ # Legacy redirect to membership.
│   │   │   └── test-subscription/ # Development testing interface.
│   │   ├── components/      # Reusable UI components.
│   │   │   ├── ui/          # Generic UI components (Button, Input).
│   │   │   ├── specific/    # Feature-specific components.
│   │   │   ├── FeatureGate.tsx # Subscription access control.
│   │   │   ├── SubscriptionPlanCard.tsx # Plan display component.
│   │   │   └── AdminSubscriptionManager.tsx # Admin interface.
│   │   ├── hooks/           # Custom React hooks.
│   │   │   ├── useAuth.ts
│   │   │   ├── useUserSubscription.ts
│   │   │   └── useSubscriptionPlans.ts
│   │   ├── services/        # API service classes.
│   │   │   ├── subscriptionService.ts
│   │   │   ├── userService.ts
│   │   │   └── adminSubscriptionService.ts
│   │   ├── types/           # TypeScript type definitions.
│   │   │   ├── subscription.ts
│   │   │   ├── user.ts
│   │   │   └── admin.ts
│   │   ├── utils/           # Utility functions.
│   │   │   ├── subscriptionHelpers.ts
│   │   │   └── socialLinkValidator.ts
│   │   └── store/           # Redux Toolkit store.
│   │       └── slices/      # Redux slices.
│   │           ├── subscriptionSlice.ts
│   │           └── userSlice.ts
│   ├── public/              # Static assets (images, fonts).
│   └── package.json         # Dependencies for frontend.
├── functions/               # Firebase Cloud Functions.
│   ├── src/                 # Source code for all functions.
│   │   ├── middleware/      # Middleware functions.
│   │   │   ├── subscriptionAuth.ts # Subscription validation.
│   │   │   └── rateLimiting.ts # API rate limiting.
│   │   ├── api/             # API endpoint handlers.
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
