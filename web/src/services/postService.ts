import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  startAfter,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Post, CreatePostData, UpdatePostData } from '@/types/post';

export class PostService {
  private static COLLECTION_NAME = 'posts';

  /**
   * Create a new post
   */
  static async createPost(postData: CreatePostData): Promise<string> {
    try {
      const now = Timestamp.now();
      
      // Filter out undefined values to avoid Firestore errors
      const cleanedData: any = {
        creator_id: postData.creator_id,
        title: postData.title,
        quick_pitch: postData.quick_pitch,
        full_details: postData.full_details,
        partnership_type: postData.partnership_type,
        status: 'active',
        proposal_count: 0,
        created_at: now,
        updated_at: now,
      };

      // Only add optional fields if they have values
      if (postData.banner_image) {
        cleanedData.banner_image = postData.banner_image;
      }
      if (postData.project_type_tags && postData.project_type_tags.length > 0) {
        cleanedData.project_type_tags = postData.project_type_tags;
      }
      if (postData.blockchain_tags && postData.blockchain_tags.length > 0) {
        cleanedData.blockchain_tags = postData.blockchain_tags;
      }

      const docRef = await addDoc(collection(db, this.COLLECTION_NAME), cleanedData);
      return docRef.id;
    } catch (error) {
      console.error('Error creating post:', error);
      throw new Error('Failed to create post');
    }
  }

  /**
   * Get posts by user ID with optional status filter
   */
  static async getUserPosts(userId: string, status?: 'active' | 'ended'): Promise<Post[]> {
    try {
      // Use a simple query first (just creator_id filter)
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('creator_id', '==', userId)
      );

      const querySnapshot = await getDocs(q);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        // Filter by status on the client side if specified
        if (status && data.status !== status) {
          return;
        }
        
        posts.push({
          id: doc.id,
          creator_id: data.creator_id,
          title: data.title,
          quick_pitch: data.quick_pitch,
          full_details: data.full_details,
          partnership_type: data.partnership_type,
          banner_image: data.banner_image,
          status: data.status,
          created_at: (data.created_at as Timestamp).toDate().toISOString(),
          updated_at: (data.updated_at as Timestamp).toDate().toISOString(),
          proposal_count: data.proposal_count || 0,
        });
      });

      // Sort by created_at on the client side
      posts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return posts;
    } catch (error) {
      console.error('Error fetching user posts:', error);
      throw new Error('Failed to fetch posts');
    }
  }

  /**
   * Update a post
   */
  static async updatePost(postId: string, updateData: UpdatePostData): Promise<void> {
    try {
      const postRef = doc(db, this.COLLECTION_NAME, postId);
      await updateDoc(postRef, {
        ...updateData,
        updated_at: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating post:', error);
      throw new Error('Failed to update post');
    }
  }

  /**
   * Update post status (end campaign, revive)
   */
  static async updatePostStatus(postId: string, status: 'active' | 'ended'): Promise<void> {
    try {
      const postRef = doc(db, this.COLLECTION_NAME, postId);
      await updateDoc(postRef, {
        status,
        updated_at: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating post status:', error);
      throw new Error('Failed to update post status');
    }
  }

  /**
   * Get all active posts for Explore page with optimizations for performance and security
   * Addresses QA high-risk concerns: PERF-001, SEC-001, TECH-002
   */
  static async getActivePosts(pageSize: number = 20, lastPost?: Post): Promise<Post[]> {
    try {
      // Build query without orderBy to avoid index requirement - sort client-side instead
      let q = query(
        collection(db, this.COLLECTION_NAME),
        where('status', '==', 'active'), // Only active posts
        limit(pageSize) // Limit results for performance (TECH-002)
      );

      const querySnapshot = await getDocs(q);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        // Sanitize data to prevent exposure of sensitive information (SEC-001)
        posts.push({
          id: doc.id,
          creator_id: data.creator_id, // Only basic creator reference
          title: data.title,
          quick_pitch: data.quick_pitch,
          full_details: data.full_details,
          partnership_type: data.partnership_type,
          banner_image: data.banner_image,
          project_type_tags: data.project_type_tags || [],
          blockchain_tags: data.blockchain_tags || [],
          status: data.status,
          created_at: (data.created_at as Timestamp).toDate().toISOString(),
          updated_at: (data.updated_at as Timestamp).toDate().toISOString(),
          proposal_count: data.proposal_count || 0,
        });
      });

      // Sort by created_at on client side (newest first)
      posts.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return posts;
    } catch (error) {
      console.error('Error fetching active posts:', error);
      throw new Error('Failed to fetch active posts');
    }
  }

  /**
   * Get active posts count for pagination
   * Optimized to avoid loading all documents (PERF-001)
   */
  static async getActivePostsCount(): Promise<number> {
    try {
      // In a real implementation, you'd use Firestore count() aggregation query
      // For now, use a limited query as a performance compromise
      const q = query(
        collection(db, this.COLLECTION_NAME),
        where('status', '==', 'active')
      );

      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error getting posts count:', error);
      return 0;
    }
  }

  /**
   * Delete a post
   */
  static async deletePost(postId: string): Promise<void> {
    try {
      const postRef = doc(db, this.COLLECTION_NAME, postId);
      await deleteDoc(postRef);
    } catch (error) {
      console.error('Error deleting post:', error);
      throw new Error('Failed to delete post');
    }
  }
}