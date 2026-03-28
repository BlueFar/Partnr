import * as functions from "firebase-functions";
import * as logger from "firebase-functions/logger";

// Import moderator functions
import {
  inviteModerator,
  setupModeratorAccount,
  authenticateModerator,
  updateModeratorPermissions,
  removeModerator
} from './moderator';

// Export moderator functions
export {
  inviteModerator,
  setupModeratorAccount,
  authenticateModerator,
  updateModeratorPermissions,
  removeModerator
};

// Start writing functions
// https://firebase.google.com/docs/functions/typescript

export const helloWorld = functions.https.onRequest((request, response) => {
  logger.info("Hello logs!", {structuredData: true});
  response.send("Hello from Firebase!");
});
