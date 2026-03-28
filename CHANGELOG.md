# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased] - 2025-09-12

### Added
- **Edit Post Functionality**: Complete edit mode for posts with form pre-population
  - Added URL parameter detection for edit mode (`?edit=postId`)
  - Implemented post data loading and form pre-population
  - Added conditional UI text ("Edit Post" vs "Create New Post")
  - Enhanced submit handler for both create and update operations

### Changed
- **Post Card Layout**: Optimized for responsive 3-column grid display
  - **Breaking**: Card dimensions now fixed at 320px height (`h-80`)
  - Implemented responsive grid: 1 column (mobile) → 2 columns (md) → 3 columns (lg+)
  - Reduced font sizes and optimized spacing for compact layout
  - Added text truncation with `line-clamp` for consistent card heights
  - Enhanced content distribution using flexbox with `flex-1` and `mt-auto`

### Fixed
- **Rich Text Editor**: Resolved reverse typing issue when typing character-by-character
  - Removed `dangerouslySetInnerHTML` that was interfering with natural typing
  - Implemented proper React state management with `useEffect`
  - Added enhanced cursor positioning for proper LTR text input

- **Firestore Security Rules**: Fixed permission errors preventing post creation
  - Reduced minimum character requirements for validation (title: 1+, pitch: 1+, details: 1+)
  - Deployed updated rules to resolve "Missing or insufficient permissions" errors

### Removed
- **Duplicate UI Elements**: Removed redundant cancel button from create post header
  - Cleaned up create post page layout for better UX
  - Maintained single cancel button at bottom of form

### Technical Details
- **Dependencies**: Added `@tailwindcss/line-clamp` plugin for text truncation
- **Database**: Updated Firestore rules and redeployed to Firebase
- **Components Modified**:
  - `web/src/app/posts/create/page.tsx` - Enhanced with edit functionality
  - `web/src/app/posts/my-posts/page.tsx` - Updated grid layout
  - `web/src/components/posts/PostCard.tsx` - Responsive design optimization
  - `web/src/components/posts/RichTextEditor.tsx` - Fixed typing behavior
  - `firestore.rules` - Relaxed validation constraints

### Stories Completed
- **Story 2.1**: Post creation functionality (enhanced with edit capability)
- **Story 2.6**: Campaigns Dashboard (improved with better card layout)

---

## Notes for Future Development
- Post card dimensions are now standardized for consistent grid layout
- Edit functionality follows RESTful patterns with URL-based state
- Rich text editor now supports proper bidirectional text input
- Firestore rules are more permissive for development - consider tightening for production