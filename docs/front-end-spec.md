# Web3 Partnership Marketplace UI/UX Specification

## Section 1: Introduction

This document defines the user experience goals, information architecture, user flows, and visual design specifications for the Web3 Partnership Marketplace's user interface. It serves as the foundation for visual design and frontend development, ensuring a cohesive and user-centered experience.

### Section 1.1: Overall UX Goals & Principles

#### Target User Personas
*   **The Connector (Project Lead/BizDev):** This is our primary power user. They are on the platform to actively create partnership posts, manage their campaigns, and network with other projects. They value efficiency, clear dashboards, and powerful filtering to find the best opportunities quickly.
*   **The Explorer (General User/Researcher):** This user is browsing the platform to discover interesting projects, track market trends, or casually look for opportunities. They value a clean, visually appealing layout, easy-to-scan information (like the hovercards), and a low-friction way to save posts for later.

#### Usability Goals
*   **Efficiency:** A Connector can create a detailed post and publish it in under 3 minutes. An Explorer can filter the "Explore" page and find at least 3 relevant posts within 5 minutes.
*   **Intuitive Navigation:** Users can navigate between core sections (Explore, Campaigns, Messages) without confusion and always understand where they are in the application.
*   **High User Satisfaction:** The platform's polished feel, smooth animations, and immediate feedback should lead to a high rate of user satisfaction, measured through future surveys.

#### Design Principles
1.  **Delight in the Details:** Every interaction, from a button click to a page transition, will be accompanied by thoughtful micro-interactions and animations that make the platform feel responsive and premium.
2.  **Clarity & Efficiency:** The interface will be clean and uncluttered. We will prioritize clear communication and ensure users can complete their goals with the fewest steps possible.
3.  **Consistent & Predictable:** UI elements, terminology, and interaction patterns will be used consistently throughout the platform to create a predictable and easy-to-learn experience.
4.  **Proactive Discovery:** The platform should intelligently surface relevant projects and posts, helping users discover opportunities they might not have found on their own.

### Section 1.2: Change Log

| Date | Version | Description | Author |
| :--- | :--- | :--- | :--- |
| 2025-08-18 | 1.0 | Initial draft of the UI/UX Specification | Sally (UX Expert) |

## Section 2: Information Architecture (IA)

#### Site Map / Screen Inventory
```mermaid
graph TD
    subgraph Logged-in Experience
        A[Explore Page] --> B(Post Details);
        A --> C(Project Profile);
        D[Feeds Page] --> B;
        D --> C;
        E[Campaigns Page] --> F{Create/Edit Post Modal};
        E --> G[View Interests];
        E --> L[Saved Posts];
        H[Messages] --> I[Conversation];
        H --> J[Message Requests];
        K[User Menu] --> M[Settings];
        K --> C;
        K --> N[Logout];
        M --> O[Account];
        M --> P[Privacy];
        M --> Q[Membership];
    end

    subgraph Logged-out Experience
        R[Landing Page] --> S[Login/Register];
        R --> A;
    end

    C --> B;
```

#### Navigation Structure

*   **Primary Navigation (Header):** This will be the main navigation bar visible on almost every page.
    *   Logo (links to Explore Page)
    *   Explore
    *   Feeds
    *   Campaigns
    *   Messages (with a notification badge for new messages)
    *   User Profile Icon (Dropdown Menu)
*   **User Profile Dropdown:**
    *   View Profile
    *   Settings
    *   ---
    *   Logout
*   **Campaigns Page:** This page will now be the central hub for all post management, featuring a tabbed interface:
    *   **Tab 1: My Posts:** The default view, showing the user's active and past campaign posts.
    *   **Tab 2: Saved Posts:** The new location for posts the user has saved for later reference.
*   **Breadcrumb Strategy:** We will use breadcrumbs on nested pages to help users understand their location. For example: `Settings > Privacy`.

## Section 3: User Flows

### User Flow 1: Creating a Collaboration Post

**User Goal:** To quickly and easily create a new collaboration post to share a partnership opportunity with the community.

**Entry Points:** A primary "Create Post" button located in the main navigation header.

**Success Criteria:** The user successfully submits the post creation form, receives clear confirmation, and their new post is immediately visible on their "Campaigns" page under the "My Posts" tab.

#### Flow Diagram
```mermaid
graph TD
    A[User clicks 'Create Post'] --> B[Show 'Create Post' Modal];
    B --> C[User fills out form fields];
    C --> D{User clicks 'Post' button};
    subgraph Form Validation
        D -- Fails --> E[Display inline error messages on required fields];
        E --> C;
    end
    subgraph Server Submission
        D -- Passes --> F[Disable button & show loading spinner];
        F --> G{Submit data to server};
        G -- Error --> H[Show error toast notification, re-enable button];
        H --> C;
        G -- Success --> I[Show success toast notification];
    end
    I --> J[Close modal & navigate to 'Campaigns' page];
```

### User Flow 2: Expressing Interest in a Post

**User Goal:** To allow a user to formally express interest in a partnership opportunity and initiate a private conversation with the post's creator.

**Entry Points:** A prominent "I'm Interested" button on the "Post Details" page.

**Success Criteria:** The user successfully submits their interest along with a mandatory message. They receive confirmation, the button on the post updates to "Interest Sent," and the post creator is notified.

#### Flow Diagram
```mermaid
graph TD
    A[User on Post Details page] --> B[Clicks 'I'm Interested' button];
    B --> C{Display 'Express Interest' Modal};
    C --> D[User types a mandatory message in textarea];
    D --> E{User clicks 'Send Interest'};
    subgraph Form Validation
        E -- Fails (empty message) --> F[Show inline error: 'A message is required to show interest.'];
        F --> D;
    end
    subgraph Server Submission
        E -- Passes --> G[Disable button & show loading spinner];
        G --> H{Submit data to server};
        H -- Error --> I[Show error toast notification, re-enable button];
        I --> D;
        H -- Success --> J[Show success toast notification: 'Your interest has been sent!'];
    end
    J --> K[Close modal];
    K --> L[Button on page updates to 'Interest Sent' (disabled)];
```

### User Flow 3: Reviewing and Responding to Interest

**User Goal:** To allow a post creator to efficiently review all expressions of interest for their campaign, read the introductory messages, and decide whether to accept or decline, thereby starting a conversation or closing the inquiry.

**Entry Points:** The "Campaigns" page, where a user can select one of their posts and see a list of users who have expressed interest.

**Success Criteria:** The post creator successfully accepts or declines an interest. If accepted, a private message channel is created, and both users are notified. If declined, the interest is archived, and the creator's list is updated.

#### Flow Diagram
```mermaid
graph TD
    A[User on 'Campaigns' page] --> B[Selects a post to manage];
    B --> C[Views list of interested users];
    C --> D{Selects a specific user's interest to review};
    D --> E[View opens showing user's message & profile summary];
    E --> F(Accept Button);
    E --> G(Decline Button);

    subgraph Accept_Flow [Accept Path]
        F --> H{Submit 'Accept' action};
        H -- Success --> I[Private message channel is created];
        I --> J[Both users are notified];
        J --> K[Interest is moved to an 'Accepted' list];
    end

    subgraph Decline_Flow [Decline Path]
        G --> L{Show 'Are you sure?' confirmation modal};
        L -- Yes, Decline --> M{Submit 'Decline' action};
        M -- Success --> N[Interest is archived/removed from active list];
        L -- No, Cancel --> E;
    end

    subgraph Error_Handling
      H -- Error --> O[Show error notification];
      M -- Error --> O;
    end
```

### User Flow 4: Editing an Active Post

**User Goal:** To allow a post creator to make changes to the title, description, or tags of their active collaboration posts.

**Entry Points:** An "Edit Post" button on the "Post Details" page of a post they own.

**Success Criteria:** The user successfully submits their changes, receives confirmation, and the post is updated with the new information everywhere it appears.

#### Flow Diagram
```mermaid
graph TD
    A[User on their own 'Post Details' page] --> B[Clicks 'Edit Post' button];
    B --> C{Show 'Edit Post' Modal};
    C --> D[Form is pre-filled with the existing post data];
    D --> E[User modifies the form fields];
    E --> F{User clicks 'Save Changes'};
    subgraph Validation & Submission
        F -- Validation Fails --> G[Display inline error messages];
        G --> E;
        F -- Validation Passes --> H[Disable button & show loading spinner];
        H --> I{Submit updated data to server};
        I -- Error --> J[Show error notification, re-enable button];
        J --> E;
        I -- Success --> K[Show success notification: 'Your post has been updated!'];
    end
    K --> L[Close modal & refresh the Post Details page];
```

### User Flow 5: Ending a Collaboration Post

**User Goal:** To allow a post creator to officially end an active campaign, removing it from public discovery and archiving it.

**Entry Points:** An "End Post" option (e.g., in a dropdown menu) next to an active post on the user's "Campaigns" page.

**Success Criteria:** The post's status is changed to "Ended." It is removed from the public "Explore" page and moved to a "Past Posts" section on the creator's "Campaigns" page.

#### Flow Diagram
```mermaid
graph TD
    A[User on 'Campaigns' page] --> B[Clicks 'End Post' on an active post];
    B --> C{Show 'End this Post?' confirmation modal};
    subgraph Modal Content
        C --> D["Text: 'This will remove your post from public view. You will not receive new interest.'"];
        C --> E(End Post Button);
        C --> F(Cancel Button);
    end
    F --> A;
    E --> G{Submit 'End' action to server};
    subgraph Server Action
        G -- Error --> H[Show error notification];
        H --> C;
        G -- Success --> I[Post status is updated to 'Ended'];
        I --> J[Post is removed from public discovery pages];
        J --> K[Post is moved to a 'Past Posts' tab/view];
    end
    K --> L[Show success notification: 'Your post has been ended.'];
```

### User Flow 6: Adding a User to Your Network

**User Goal:** To allow a user to send a connection request to another project in order to build their professional network and see that project's posts in their feed.

#### Flow Diagram
```mermaid
graph TD
    subgraph Sender's Flow
        A[User A on User B's Profile Page] --> B[Clicks 'Connect' button];
        B --> C{Modal appears: 'Add a note to your invitation? (Optional)'};
        C --> D[User clicks 'Send Invitation'];
        D --> E[Request is sent];
        E --> F[Button on User B's profile updates to 'Pending Request'];
    end

    subgraph Recipient's Flow
        G[User B receives a 'New Connection Request' notification];
        G --> H[User B navigates to a new 'My Network' page];
        H --> I[On the 'Invitations' tab, they see the request from User A];
        I --> J(Accept Button);
        I --> K(Decline Button);
        J --> L[User A and B are now connected];
        K --> M[Invitation is dismissed];
    end
```

### User Flow 7: Removing a User from Your Network

**User Goal:** To allow a user to remove a connection from their professional network, which will stop them from seeing each other's posts in their respective Feeds.

#### Flow Diagram
```mermaid
graph TD
    subgraph Entry Point 1: My Network Page
        A[User on 'My Network' page] --> B[Clicks menu on a connection's card];
        B --> C[Selects 'Remove Connection'];
    end

    subgraph Entry Point 2: Profile Page
        D[User on a connection's Profile Page] --> E[Clicks 'Connected' button to reveal dropdown];
        E --> C;
    end

    C --> F{Show 'Remove Connection?' confirmation modal};
    
    subgraph Modal
        F --> G["Text: 'Are you sure you want to remove [User B's Name] from your network?'"];
        F --> H(Remove Button - Destructive Style);
        F --> I(Cancel Button);
    end

    I --> J[Action Canceled];
    H --> K{Submit 'Remove' action};
    K -- Success --> M[Connection is severed];
    M --> N[Show success notification: 'Connection removed.'];
    K -- Error --> O[Show error notification];
```

### User Flow 8: Adding a Project Moderator

**User Goal:** To allow a project lead to grant limited permissions to another user, allowing them to help manage the project's posts and interactions.

#### Flow Diagram
```mermaid
graph TD
    A[User navigates to 'Settings > Moderator' tab] --> B[Views list of current moderators];
    B --> C['Add Moderator' button];
    subgraph Pre-condition
        B -- Moderator limit (3) reached --> D[Button is disabled];
    end
    C --> E{Click 'Add Moderator'};
    E --> F[Modal opens with a user search bar];
    F --> G[User searches for a user to add];
    G --> H[A list of matching users appears];
    H --> I{User selects the correct user from the list};
    I --> J{Confirmation step: 'Grant moderator access to [User's Name]?'};
    J --> K(Confirm Button);
    J --> L(Cancel Button);
    L --> F;
    K --> M{Submit action to server};
    M -- Success --> N[User is added to the list on the settings tab];
    N --> O[Success notification is shown];
    M -- Error --> P[Error notification is shown];
```

### User Flow 9: Removing a Project Moderator

**User Goal:** To allow a project lead to safely revoke moderator access from a user.

#### Flow Diagram
```mermaid
graph TD
    A[User on 'Settings > Moderator' tab] --> B[Views list of current moderators];
    B --> C[Clicks 'Remove' button next to a moderator's name];
    C --> D{Show 'Revoke Access?' confirmation modal};
    subgraph Modal
        D --> E["Text: 'Are you sure you want to remove [User's Name] as a moderator?'"];
        D --> F(Remove Button - Destructive Style);
        D --> G(Cancel Button);
    end
    G --> B;
    F --> H{Submit 'Remove' action to server};
    H -- Success --> I[User is removed from the moderator list];
    I --> J[Success notification is shown];
    J --> B;
    H -- Error --> K[Error notification is shown];
```

### User Flow 10: Creating a Group Chat (by Adding Members)

**User Goal:** To allow a user in an existing 1-on-1 conversation to add more people, seamlessly converting it into a private group chat for multi-party collaboration.

#### Flow Diagram
```mermaid
graph TD
    A[User is in a message channel] --> B[Clicks 'Add Member' icon];
    B --> C[Modal opens with a user search bar];
    C --> D[User searches for and selects one or more users to add];
    D --> E{User clicks 'Add to Chat' button};
    E --> F{Submit action to server};
    subgraph Server Action
        F -- Success --> G[Selected users are added to the chat channel];
        G --> H[A system message appears in chat: '[User A] added [User B].'];
        H --> I[New members see all messages from this point forward];
        I --> J[The original user receives a success notification];
        F -- Error --> K[Show error notification];
    end
```

### User Flow 11: Sending Attachments in Messages

**User Goal:** To allow a user to easily send images and documents within a conversation to support their collaboration.

#### Flow Diagram
```mermaid
graph TD
    A[User clicks 'Attach' paperclip icon] --> B[System file browser opens];
    B --> C[User selects a file];
    C --> D{File validation (size, type)};
    D -- Fails --> E[Show error message: 'File too large' or 'File type not supported'];
    D -- Passes --> F{Display upload progress indicator};
    F --> G{Upload completes};
    G --> H{Attachment appears in chat};
    subgraph DisplayType
        H -- Is Image? --> I[Display as clickable thumbnail];
        H -- Is Document? --> J[Display as a card with file icon, name, and size];
    end
```

## Section 4: Wireframes & Mockups

This section defines the conceptual layout, key elements, and interaction patterns for the core screens of the application. It will serve as the functional blueprint for front-end development.

### Key Screen Layout 1: Explore Page

**Purpose:** To allow users to browse, filter, and discover all available partnership posts in a visually engaging and efficient manner.

**Key Elements:**
*   **Filtering Sidebar:** A persistent sidebar containing all filtering controls.
*   **Main Content Area:** A responsive grid of "Post Cards."
*   **Search & Sort Controls:** A prominent search bar and sorting dropdown.

**Interaction Notes:**
*   Applying filters should update the grid instantly without a page reload.
*   Post cards will have a hover effect.
*   The layout will be responsive.

### Key Screen Layout 2: Campaigns Page

**Purpose:** To provide "Connector" personas with a centralized dashboard to create, manage, and track their posts, as well as review posts they have saved.

**Key Elements:**
*   **Tabbed Interface:** The page will be split into two main tabs: "My Posts" and "Saved Posts".
*   **'Create Post' Button:** A primary call-to-action, prominently displayed.
*   **Post List:**
    *   Under the "My Posts" tab, this list will display all posts created by the user.
    *   Each post in this list will display a **Notification Badge** with a number indicating new, unread expressions of interest.
    *   Each list item will also show summary stats (e.g., Status, Interest Count).
*   Under the "Saved Posts" tab, this will display a list of posts the user has bookmarked.

**Interaction Notes:**
*   Clicking on a post in the "My Posts" list navigates to the detailed interest management view for that post.
*   The notification badge on a post disappears after the new interests have been viewed.

### Key Screen Layout 3: Post Details Page

**Purpose:** To display all the information for a single collaboration post, allowing a user to do a deep dive into the opportunity. This page's primary goal is to convince a user to express interest.

**Key Elements:**
*   **Post Header:** A prominent header containing the post's title.
*   **Author Information:** Directly below the header, a section displaying the authoring project's name, logo, and a few key stats. This entire section will link to the project's full profile page.
*   **Main Content Body:** The full, rich-text description of the collaboration opportunity.
*   **Primary Call-to-Action (CTA):** A highly visible **"I'm Interested"** button. This is the most important interactive element on the page for a potential partner.
*   **Secondary Actions:** Less prominent buttons or links for "Save Post" and "Share".
*   **Key Details Section:** A sidebar or a distinct box that shows key metadata at a glance, such as "Date Posted," "Collaboration Tags," and "Status (Active/Ended)."

**Interaction Notes:**
*   The "I'm Interested" button will trigger the "Express Interest" modal flow we've already defined.
*   If the current user is the author of the post, the "I'm Interested" and "Save Post" buttons will be replaced with an "Edit Post" button.
*   If a user has already expressed interest, the CTA button will be disabled and read "Interest Sent."

### Key Screen Layout 4: Feeds Page

**Purpose:** To provide users with a chronological, timeline-style view of the latest partnership opportunities posted by projects within their professional network (1st and 2nd-degree connections). This encourages regular engagement and timely discovery.

**Key Elements:**
*   **Main Feed Column:** A single, central column that displays posts as a list, ordered strictly chronologically with the newest posts at the top.
*   **Post Card Component:** For consistency, each item in the feed will be the same "Post Card" component used on the "Explore" page. This will show the author's project info, the short pitch, and key stats.
*   **Infinite Scroll:** The feed will not have traditional pagination. Instead, older posts will automatically load as the user scrolls down the page, providing a seamless and continuous browsing experience.
*   **Feed Scope Control:** A simple toggle or segmented control at the top of the feed with two options: "All Activity" (default) and "My Network".

**Interaction Notes:**
*   Clicking anywhere on a Post Card will navigate the user to that post's "Post Details Page."
*   The page should feel fast and responsive, with smooth loading animations for the infinite scroll.

## Section 5: Component Library / Design System

**Design System Approach:** We will use a **Custom, Iterative Approach**. We will create a set of simple, functional, and reusable components based on this specification. These components will be unstyled or minimally styled to begin with, focusing on functionality. A designer can then apply a full visual style guide to these established components at a later stage. This ensures we build a consistent and scalable front-end from day one.

### Core Component 1: Post Card

**Purpose:** To provide a consistent, at-a-glance summary of a collaboration post. This component is the primary building block for the "Explore Page" grid and the "Feeds Page" list.

**Anatomy of a Post Card:**
*   **Card Header:**
    *   **Project Logo:** A small, circular image of the project that created the post.
    *   **Project Name:** The name of the project. This will be clickable and will navigate to that project's full profile page.
    *   **Timestamp:** A relative timestamp indicating when the post was made (e.g., "2 hours ago" or "Yesterday").
*   **Card Body:**
    *   **Post Title:** The main, bolded title of the collaboration post.
    *   **Short Pitch:** The one-to-two-line summary of the opportunity.
*   **Card Footer / Stats Bar:**
    *   **Interest Count:** An icon (like a person or a heart) followed by a number showing the public count of how many users have expressed interest.
    *   **Collaboration Tags:** A few (e.g., 2-3) of the most important tags associated with the post, displayed as small, read-only "pills".
*   **Bookmark Icon:** A bookmark icon in the corner of the card to allow for quick saving.

### Core Component 2: Button

**Purpose:** To provide a consistent set of interactive buttons for all primary, secondary, and destructive actions.

**Variants:**
*   **Primary:** High visual weight. Used for the single, most important action in any given view.
*   **Secondary:** Medium visual weight. Used for less critical, alternative actions.
*   **Destructive:** Styled with a caution color (e.g., red). Used exclusively for actions that delete data or are irreversible.

**States:**
*   Default, Hover, Active/Clicked, Loading, Disabled.

### Core Component 3: Modal / Dialog

**Purpose:** To provide a focused, contextual overlay for short, self-contained tasks.

**Variants:**
*   **Form Modal:** Contains a form with input fields.
*   **Confirmation Modal:** A smaller dialog to confirm a destructive action.

**Behavior & Guidelines:**
*   Must have a title and a close button. Clicking the backdrop also closes it.

### Core Component 4: Tabs

**Purpose:** To allow users to switch between different views or datasets within the same page context.

**States:**
*   **Active:** The currently selected tab, visually distinct.
*   **Inactive:** The default state.
*   **Hover:** Feedback on mouseover.

### Core Component 5: Form Input Fields

**Purpose:** To provide a consistent and accessible set of fields for all forms.

**Variants:**
*   Text Input, Text Area, Search Input, Dropdown, Checkbox, Range Slider.

**States:**
*   Default, Focused, Validation (Error), Disabled.

**Usage Guidelines:**
*   All inputs must have a visible label.

## Section 6: Branding & Style Guide

**Visual Identity:**
*   **Brand Guidelines:** A full style guide will be developed by a designer at a later stage. The initial build will use the clean, minimal aesthetic defined below.

**Color Palette:**
| Color Type | Hex Code | Usage |
| :--- | :--- | :--- |
| Primary | `#007bff` (Blue) | Main interactive elements, buttons, links. |
| Success | `#28a745` (Green) | Positive feedback, confirmations. |
| Warning | `#ffc107` (Yellow)| Cautions, important notices. |
| Error | `#dc3545` (Red) | Errors, destructive actions. |
| Neutrals | `#f8f9fa` to `#212529` | Text, borders, and backgrounds. |

**Typography:**
*   **Font Family:** `System UI`
*   **Type Scale:** H1: 32px, H2: 28px, H3: 24px, Body: 16px

**Iconography:**
*   **Icon Library:** Bootstrap Icons

**Spacing & Layout:**
*   **Grid System:** 12-column responsive grid.
*   **Spacing Scale:** 8-point scale.

## Section 7: Accessibility Requirements

**Compliance Target:**
*   **Standard:** Web Content Accessibility Guidelines (WCAG) 2.1 Level AA

**Key Requirements:**
*   **Visual:** Color contrast ratio of at least 4.5:1, visible focus indicators, text resizable to 200%.
*   **Interaction:** Full keyboard navigation, screen reader support (ARIA), adequate touch target sizes.
*   **Content:** Alt text for images, logical heading structure, labels for forms.

**Testing Strategy:**
*   A combination of automated tools and manual testing.

## Section 8: Responsiveness Strategy

**Breakpoints:**
| Breakpoint | Min Width | Target Devices |
| :--- | :--- | :--- |
| Mobile | (default) | Most smartphones |
| Tablet | 768px | iPads, other tablets |
| Desktop | 1024px | Laptops, standard desktop monitors |
| Wide | 1440px | Large desktop monitors |

**Adaptation Patterns:**
*   Layouts will collapse to a single column on mobile.
*   Top navigation will condense into a hamburger menu on mobile.
*   Content will be prioritized vertically on smaller screens.
*   Hover interactions will have touch-friendly alternatives.

## Section 9: Animation & Micro-interactions

**Motion Principles:**
*   **Feedback-Driven:** Motion provides immediate feedback for user actions.
*   **Purposeful, Not Decorative:** Animation guides focus and explains transitions.
*   **Performant:** Animations must be smooth and lightweight.

**Key Animations:**
*   **State Change (Hover/Focus):** Subtle transitions on interactive elements (~150ms).
*   **Modal Transition:** Fade in/scale up effect (~250ms).
*   **Notification/Toast Appearance:** Slide in/out from the top or bottom (~300ms).

## Section 10: Performance Considerations

**Performance Goals:**
*   **Page Load:** Largest Contentful Paint under 2.5 seconds.
*   **Interaction Response:** Under 100ms.
*   **Animation FPS:** Consistent 60 frames per second.

**Design Strategies to Achieve Goals:**
*   Image Optimization (e.g., WebP)
*   Lazy Loading of off-screen content
*   Code Splitting

## Section 11: Next Steps

**Immediate Actions:**
1.  Review this completed UI/UX Specification with all stakeholders.
2.  Handoff this specification to the Architect to begin front-end architecture design.
3.  Begin initial development of the core components and layouts defined in this document.

**Design Handoff Checklist:**
*   [x] All user flows documented
*   [x] Component inventory complete
*   [x] Accessibility requirements defined
*   [x] Responsive strategy clear
*   [x] Brand guidelines incorporated
*   [x] Performance goals established
