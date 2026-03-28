# Requirements
This section defines the functional and non-functional requirements for the Web3 Partnership Marketplace MVP. These are the core capabilities and constraints that the final product must satisfy.

## Functional
FR1: The platform shall allow a user to create and manage an in-depth project profile, including all relevant information for a potential partner to review.

FR2: The platform shall display a hovercard when a user hovers over a project's profile, showing basic, easy-to-glance information and key numbers.

FR3: The platform shall allow a user to create a collaboration post that includes a short pitch (with a character limit) for a quick overview and a full-detail description with no character limit.

FR4: The platform shall display posts on an "Explore" page in a grid of cards, with the card showing the quick pitch and other key information, as well as a public count of how many users have shown interest.

FR5: The platform shall enable detailed filtering of posts on the "Explore" page by criteria including predefined tags and project type.

FR6: The platform shall enable users to express interest in a post with a mandatory message.

FR7: The platform shall allow the post creator to accept or decline expressions of interest.

FR8: The platform shall enable users to send and receive message requests. By default, a first-time message from a user outside of a recipient's network will go to a "Message Requests" tab.

FR9: The platform shall automatically create a private messaging channel between two users upon the acceptance of an expression of interest or a message request. This channel will serve as a centralized place for all partnership-related conversations, documents, and assets.

FR10a: The platform shall allow users in a private message channel to add other users, converting the channel into a group chat. New members will not see the message history from before they joined.

FR10b: The platform shall differentiate the display of attachments. Images (e.g., JPG, PNG) shall be displayed as clickable thumbnails. Other documents (e.g., PDF, DOCX) shall be displayed as downloadable file cards showing the filename and size.

FR11: Once a message request has been accepted, all subsequent messages from that user will bypass the message request tab and go directly to the inbox.

FR12: The platform shall, by default, bypass the message request tab for first-time messages from users who are already in the recipient's network.

FR13: The platform shall provide a "Feeds" page that displays posts from a user's network and their network's network. The posts on the feeds page will be displayed in chronological order.

FR14: The platform shall allow users to add others to their professional network.

FR14a: The platform shall use a request/accept model for network connections. A user must send a connection request, and the recipient must accept it to form a mutual connection.

FR15: The platform shall allow users to save or bookmark posts for later reference.

FR16: The platform shall provide a dedicated "Settings" page for managing account, privacy, and membership settings, including the ability for a user to override the default message request behavior to receive all messages directly in their inbox.

FR17: The platform shall provide a "Moderator" tab within the "Settings" page that allows the project lead to give limited account access to up to three moderators.

FR18: The platform shall display a project's history of posts and a "successful posts" metric on their profile.


FR20: The platform shall provide a "Campaigns" page where a user can view and manage their active and past posts.

FR21: The "Campaigns" page shall enable a user to edit, delete, or end their active posts.

FR22: The "Campaigns" page shall allow a user to see a private list of all users who have shown interest in their posts, including the messages they sent.

FR23: The platform shall ensure that a user's expression of interest and accompanying message are only visible to the creator of the post.

FR24: The platform shall provide a 3-month free trial period for new users.

FR25: The platform shall integrate with a payment gateway to securely process monthly subscription payments.

FR26: The platform shall use modal dialogs for short, contextual tasks such as creating/editing a post and expressing interest.

FR27: The platform shall use non-intrusive "toast" notifications to provide asynchronous feedback for success or error states.

FR28: The platform shall require user confirmation via a modal dialog before executing destructive actions (e.g., ending a post, removing a connection).

FR29: The user interface shall provide clear visual feedback for state changes, such as disabling a button and changing its label to "Interest Sent" after an action is taken.

FR30: The "Campaigns" page shall be the central hub for post management, containing separate tabs for "My Posts" and "Saved Posts".

FR31: The platform shall display notification badges on the main navigation and relevant content lists to indicate new, unread activity (e.g., new messages, new interest in a post).

FR32: Users shall have the option to include a brief, optional note when sending a network connection request.

FR33: The "Feeds" page shall use an infinite scroll mechanism to load older posts as the user scrolls down.

## Non Functional
NFR1: The platform's frontend and backend shall be hosted on Web2 server infrastructure.

NFR2: The platform's sole Web3 integration shall be through a third-party payment gateway that supports various payment methods, including card, Apple Pay, Google Pay, and cryptocurrency.

