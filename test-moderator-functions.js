const { initializeApp } = require('firebase/app');
const { getFunctions, httpsCallable } = require('firebase/functions');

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
const functions = getFunctions(app);

async function testModeratorInvitation() {
  try {
    console.log('Testing moderator invitation function...');
    
    const inviteModerator = httpsCallable(functions, 'inviteModerator');
    
    const result = await inviteModerator({
      email: 'test-moderator@example.com',
      displayName: 'Test Moderator',
      permissions: {
        canEditAccountSettings: true,
        canEditPrivacySettings: false
      }
    });
    
    console.log('Invitation result:', result.data);
    return result.data;
  } catch (error) {
    console.error('Error testing moderator invitation:', error);
    throw error;
  }
}

async function testCloudFunctions() {
  try {
    console.log('Starting Cloud Functions test...');
    
    // Test moderator invitation
    await testModeratorInvitation();
    
    console.log('All tests completed successfully!');
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testCloudFunctions();
}

module.exports = { testModeratorInvitation, testCloudFunctions };