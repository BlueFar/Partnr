const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDakcqaJjTQapGcfY-utFTg-X56oA0JHss",
  authDomain: "partnr-57f9d.firebaseapp.com",
  projectId: "partnr-57f9d",
  storageBucket: "partnr-57f9d.firebasestorage.app",
  messagingSenderId: "161465286596",
  appId: "1:161465286596:web:c7c7b224fc0a37055c6e91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function createTestProject() {
  try {
    console.log('Creating test project...');
    
    const testProjectId = 'test-project-moderator-demo';
    const userId = 'eoLULOBW4JeiQTXy18xd75J8ISN2'; // Current authenticated user ID
    
    const projectData = {
      id: testProjectId,
      name: 'Test Project for Moderator Demo',
      description: 'A test project to demonstrate moderator functionality',
      userId: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    await setDoc(doc(db, 'projects', testProjectId), projectData);
    
    console.log('Test project created successfully!');
    console.log('Project ID:', testProjectId);
    console.log('User ID:', userId);
    
  } catch (error) {
    console.error('Error creating test project:', error);
  }
}

// Run the script
createTestProject();