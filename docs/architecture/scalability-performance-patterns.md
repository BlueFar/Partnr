# Scalability & Performance Patterns

This section outlines specific design patterns to address potential performance bottlenecks and ensure the application remains responsive as it scales.

## Feeds Denormalization

*   **Problem:** The "Feeds" page must display posts from a user's network and their network's network. Querying this complex relationship across three levels of connections (`User` -> `Network` -> `User` -> `Post`) in real-time is inefficient and will not scale.
*   **Solution:** We will implement a denormalization pattern using Cloud Functions. A `feed` sub-collection will be created for each user.
    *   **Trigger:** A Cloud Function will trigger whenever a new `Post` is created.
    *   **Action:** The function will identify the creator's network and their network's network. It will then write a copy of the new post (or a reference to it) into the `feed` sub-collection of each relevant user.
*   **Benefit:** This makes the "Feeds" page highly performant, as the frontend only needs to query a single, pre-aggregated collection for the current user.

## Managing Unread Counts

*   **Problem:** The UI requires notification badges to indicate new, unread activity (e.g., messages, interests). Calculating these counts on the client-side by fetching all items would be inefficient.
*   **Solution:** We will store aggregated counters directly on the `users` document in a new `unread_counts` map.
    *   **Trigger:** Cloud Functions will trigger on events like the creation of a new `Message` or `Interest`.
    *   **Action:** The function will use a transaction to atomically increment a counter (e.g., `unread_messages`) on the recipient's user document. When a user views the content, a client-side action will reset the counter.
*   **Benefit:** This provides a highly efficient way to display notification badges without requiring expensive queries.

---
