# Coding Standards

This section defines the mandatory coding standards and conventions for the project. These rules are designed to ensure consistency and maintainability across the codebase and are a critical input for AI development agents.

## Core Standards

* **Languages & Runtimes:** All code will be written in TypeScript and executed on a Node.js runtime.
* **Style & Linting:** We will use a linter (e.g., ESLint) to enforce consistent code style and identify potential issues early in the development process.
* **Test Organization:** Test files will be co-located with the source code files they test, following a consistent naming convention (e.g., `[component].test.tsx`).

## Naming Conventions

| Element | Frontend | Backend | Example |
| :--- | :--- | :--- | :--- |
| **Components** | `PascalCase` | - | `UserProfile.tsx` |
| **Hooks** | `camelCase` with `'use'` prefix | - | `useAuth.ts` |
| **API Routes** | - | `kebab-case` | `/api/user-profile` |
| **Database Tables** | - | `snake_case` | `user_profiles` |

## Critical Rules

* **API Responses:** All API routes must return a consistent, standardized JSON response format.
* **Database Access:** Database queries must use the repository pattern, never direct ORM calls from the API layer.
* **Error Handling:** All API routes must use the centralized error handler we defined to ensure a consistent error response.