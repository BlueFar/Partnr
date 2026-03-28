import * as functions from 'firebase-functions';
import * as express from 'express';
import { verifyAuth, verifySubscription, checkProjectLimit, requireFeature } from '../middleware/subscriptionAuth';
import { firestore } from 'firebase-admin';

const app = express();

// Middleware setup
app.use(express.json());

// GET /projects - List user's projects
app.get('/', verifyAuth, verifySubscription, async (req: any, res) => {
  try {
    const userId = req.user.uid;
    
    const projectsQuery = await firestore()
      .collection('projects')
      .where('ownerId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();

    const projects = projectsQuery.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate()?.toISOString(),
      updatedAt: doc.data().updatedAt?.toDate()?.toISOString()
    }));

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
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// POST /projects - Create new project
app.post('/', verifyAuth, verifySubscription, checkProjectLimit, async (req: any, res) => {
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
      createdAt: firestore.Timestamp.now(),
      updatedAt: firestore.Timestamp.now(),
      status: 'active'
    };

    const projectRef = await firestore().collection('projects').add(projectData);

    res.status(201).json({
      success: true,
      data: {
        id: projectRef.id,
        ...projectData,
        createdAt: projectData.createdAt.toDate().toISOString(),
        updatedAt: projectData.updatedAt.toDate().toISOString()
      }
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET /projects/:projectId - Get specific project
app.get('/:projectId', verifyAuth, verifySubscription, async (req: any, res) => {
  try {
    const userId = req.user.uid;
    const { projectId } = req.params;

    const projectDoc = await firestore().collection('projects').doc(projectId).get();

    if (!projectDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    const project = projectDoc.data()!;

    // Check if user owns the project
    if (project.ownerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied - Not project owner'
      });
    }

    res.json({
      success: true,
      data: {
        id: projectDoc.id,
        ...project,
        createdAt: project.createdAt?.toDate()?.toISOString(),
        updatedAt: project.updatedAt?.toDate()?.toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// POST /projects/:projectId/advanced-features - Access advanced features
app.post('/:projectId/advanced-features', 
  verifyAuth, 
  verifySubscription, 
  requireFeature('Advanced analytics'),
  async (req: any, res) => {
    try {
      const { projectId } = req.params;
      const userId = req.user.uid;

      // Verify project ownership
      const projectDoc = await firestore().collection('projects').doc(projectId).get();
      if (!projectDoc.exists || projectDoc.data()!.ownerId !== userId) {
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
    } catch (error) {
      console.error('Error accessing advanced feature:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
);

export const projects = functions.https.onRequest(app);