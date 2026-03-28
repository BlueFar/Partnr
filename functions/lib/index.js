"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.helloWorld = exports.removeModerator = exports.updateModeratorPermissions = exports.authenticateModerator = exports.setupModeratorAccount = exports.inviteModerator = void 0;
const functions = require("firebase-functions");
const logger = require("firebase-functions/logger");
// Import moderator functions
const moderator_1 = require("./moderator");
Object.defineProperty(exports, "inviteModerator", { enumerable: true, get: function () { return moderator_1.inviteModerator; } });
Object.defineProperty(exports, "setupModeratorAccount", { enumerable: true, get: function () { return moderator_1.setupModeratorAccount; } });
Object.defineProperty(exports, "authenticateModerator", { enumerable: true, get: function () { return moderator_1.authenticateModerator; } });
Object.defineProperty(exports, "updateModeratorPermissions", { enumerable: true, get: function () { return moderator_1.updateModeratorPermissions; } });
Object.defineProperty(exports, "removeModerator", { enumerable: true, get: function () { return moderator_1.removeModerator; } });
// Start writing functions
// https://firebase.google.com/docs/functions/typescript
exports.helloWorld = functions.https.onRequest((request, response) => {
    logger.info("Hello logs!", { structuredData: true });
    response.send("Hello from Firebase!");
});
