"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.projects = void 0;
const functions = __importStar(require("firebase-functions"));
const express = __importStar(require("express"));
const subscriptionAuth_1 = require("../middleware/subscriptionAuth");
const firebase_admin_1 = require("firebase-admin");
const app = express();
// Middleware setup
app.use(express.json());
// GET /projects - List user's projects
app.get('/', subscriptionAuth_1.verifyAuth, subscriptionAuth_1.verifySubscription, async (req, res) => {
    try {
        const userId = req.user.uid;
        const projectsQuery = await (0, firebase_admin_1.firestore)()
            .collection('projects')
            .where('ownerId', '==', userId)
            .orderBy('createdAt', 'desc')
            .get();
        const projects = projectsQuery.docs.map(doc => {
            var _a, _b, _c, _d;
            return (Object.assign(Object.assign({ id: doc.id }, doc.data()), { createdAt: (_b = (_a = doc.data().createdAt) === null || _a === void 0 ? void 0 : _a.toDate()) === null || _b === void 0 ? void 0 : _b.toISOString(), updatedAt: (_d = (_c = doc.data().updatedAt) === null || _c === void 0 ? void 0 : _c.toDate()) === null || _d === void 0 ? void 0 : _d.toISOString() }));
        });
        res.json({
            success: true,
            data: {
                projects,
                subscription: {
                    planId: req.subscription.planId,
                    limits: req.subscription.limits,
                    currentCount: projects.length
                }
            }
        });
    }
    catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});
// POST /projects - Create new project
app.post('/', subscriptionAuth_1.verifyAuth, subscriptionAuth_1.verifySubscription, subscriptionAuth_1.checkProjectLimit, async (req, res) => {
    try {
        const userId = req.user.uid;
        const { name, description, settings } = req.body;
        if (!name) {
            return res.status(400).json({
                success: false,
                error: 'Project name is required'
            });
        }
        const projectData = {
            name,
            description: description || '',
            settings: settings || {},
            ownerId: userId,
            createdAt: firebase_admin_1.firestore.Timestamp.now(),
            updatedAt: firebase_admin_1.firestore.Timestamp.now(),
            status: 'active'
        };
        const projectRef = await (0, firebase_admin_1.firestore)().collection('projects').add(projectData);
        res.status(201).json({
            success: true,
            data: Object.assign(Object.assign({ id: projectRef.id }, projectData), { createdAt: projectData.createdAt.toDate().toISOString(), updatedAt: projectData.updatedAt.toDate().toISOString() })
        });
    }
    catch (error) {
        console.error('Error creating project:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});
// GET /projects/:projectId - Get specific project
app.get('/:projectId', subscriptionAuth_1.verifyAuth, subscriptionAuth_1.verifySubscription, async (req, res) => {
    var _a, _b, _c, _d;
    try {
        const userId = req.user.uid;
        const { projectId } = req.params;
        const projectDoc = await (0, firebase_admin_1.firestore)().collection('projects').doc(projectId).get();
        if (!projectDoc.exists) {
            return res.status(404).json({
                success: false,
                error: 'Project not found'
            });
        }
        const project = projectDoc.data();
        // Check if user owns the project
        if (project.ownerId !== userId) {
            return res.status(403).json({
                success: false,
                error: 'Access denied - Not project owner'
            });
        }
        res.json({
            success: true,
            data: Object.assign(Object.assign({ id: projectDoc.id }, project), { createdAt: (_b = (_a = project.createdAt) === null || _a === void 0 ? void 0 : _a.toDate()) === null || _b === void 0 ? void 0 : _b.toISOString(), updatedAt: (_d = (_c = project.updatedAt) === null || _c === void 0 ? void 0 : _c.toDate()) === null || _d === void 0 ? void 0 : _d.toISOString() })
        });
    }
    catch (error) {
        console.error('Error fetching project:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});
// POST /projects/:projectId/advanced-features - Access advanced features
app.post('/:projectId/advanced-features', subscriptionAuth_1.verifyAuth, subscriptionAuth_1.verifySubscription, (0, subscriptionAuth_1.requireFeature)('Advanced analytics'), async (req, res) => {
    try {
        const { projectId } = req.params;
        const userId = req.user.uid;
        // Verify project ownership
        const projectDoc = await (0, firebase_admin_1.firestore)().collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().ownerId !== userId) {
            return res.status(403).json({
                success: false,
                error: 'Access denied'
            });
        }
        // Advanced feature logic here
        res.json({
            success: true,
            message: 'Advanced feature accessed successfully',
            feature: 'Advanced analytics',
            availableIn: req.subscription.planId
        });
    }
    catch (error) {
        console.error('Error accessing advanced feature:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});
exports.projects = functions.https.onRequest(app);
//# sourceMappingURL=projects.js.map