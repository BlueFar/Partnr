# Infrastructure and Deployment

This section defines the deployment architecture and practices for the project, which is built entirely on the Firebase platform.

## Infrastructure as Code

*   **Tool:** Firebase CLI
*   **Approach:** Our infrastructure (Firestore rules, Storage rules, Functions, Hosting configuration) is defined in configuration files (`firebase.json`, `firestore.rules`, etc.) within our repository. The Firebase CLI reads these files to deploy and manage the infrastructure, providing a consistent and repeatable process.

## Deployment Strategy

*   **CI/CD Platform:** GitHub Actions (or similar)
*   **Strategy:** We will use the Firebase CLI within our CI/CD pipeline to deploy the application.
    *   `firebase deploy --only hosting`: Deploys the Next.js web application to Firebase Hosting. Firebase Hosting provides atomic deployments, meaning the new version is fully uploaded before it goes live, ensuring zero downtime.
    *   `firebase deploy --only functions`: Deploys the Cloud Functions.
*   **Atomic Deployments:** Deployments to Firebase Hosting are atomic. Each deploy creates a new version of the site. This allows for instant rollbacks to any previous version through the Firebase console.

## Environments

Firebase projects are self-contained environments. We will use separate Firebase projects to achieve environment isolation.

*   **Development (`partnr-dev`):** A Firebase project for local development and testing. Developers can use the Firebase Local Emulator Suite to run a local version of all Firebase services.
*   **Staging (`partnr-staging`):** A pre-production Firebase project that mirrors the production environment for final testing, QA, and validation.
*   **Production (`partnr-prod`):** The live Firebase project that serves our users.

## Rollback Strategy

Firebase Hosting maintains a version history of all deployments. Rollbacks are an instant, one-click operation in the Firebase console. We can select any previous deployment and make it the live version immediately.

---
