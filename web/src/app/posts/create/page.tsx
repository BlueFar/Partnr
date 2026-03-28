'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { PostService } from '@/services/postService';
import { PARTNERSHIP_TYPES } from '@/types/post';
import RichTextEditor from '@/components/posts/RichTextEditor';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function CreatePostPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, loading] = useAuthState(auth);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editPostId, setEditPostId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    quickPitch: '',
    fullDetails: '',
    partnershipType: '',
    bannerImage: ''
  });
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Check for edit mode and load post data
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (editId && user) {
      setEditPostId(editId);
      loadPostData(editId);
    }
  }, [searchParams, user]);

  const loadPostData = async (postId: string) => {
    setIsLoading(true);
    try {
      // Get user posts and find the specific post
      const posts = await PostService.getUserPosts(user!.uid);
      const post = posts.find(p => p.id === postId);
      
      if (post) {
        setFormData({
          title: post.title,
          quickPitch: post.quick_pitch,
          fullDetails: post.full_details,
          partnershipType: post.partnership_type,
          bannerImage: post.banner_image || ''
        });
      } else {
        alert('Post not found or you do not have permission to edit it.');
        router.push('/posts/my-posts');
      }
    } catch (error) {
      console.error('Error loading post data:', error);
      alert('Failed to load post data. Please try again.');
      router.push('/posts/my-posts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB.');
      return;
    }

    setIsUploadingBanner(true);
    try {
      const storage = getStorage();
      const storageRef = ref(storage, `post-media/banners/${Date.now()}-${file.name}`);
      
      const uploadPromise = uploadBytes(storageRef, file);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Upload timeout')), 30000)
      );
      
      const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
      const downloadURL = await getDownloadURL((snapshot as any).ref);

      setFormData(prev => ({
        ...prev,
        bannerImage: downloadURL
      }));
    } catch (error) {
      console.error('Error uploading banner:', error);
      alert('Failed to upload banner image. Please try again.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const removeBanner = () => {
    setFormData(prev => ({
      ...prev,
      bannerImage: ''
    }));
    if (bannerInputRef.current) {
      bannerInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      alert('You must be logged in to create a post');
      return;
    }
    
    // Basic validation
    if (!formData.title || !formData.quickPitch || !formData.fullDetails || !formData.partnershipType) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editPostId) {
        // Update existing post
        await PostService.updatePost(editPostId, {
          title: formData.title,
          quick_pitch: formData.quickPitch,
          full_details: formData.fullDetails,
          partnership_type: formData.partnershipType,
          banner_image: formData.bannerImage || undefined,
        });

        // Show success message
        alert('Post updated successfully!');
      } else {
        // Create new post
        await PostService.createPost({
          creator_id: user.uid,
          title: formData.title,
          quick_pitch: formData.quickPitch,
          full_details: formData.fullDetails,
          partnership_type: formData.partnershipType,
          banner_image: formData.bannerImage || undefined,
        });

        // Show success message
        alert('Post created successfully!');
      }
      
      // Navigate to My Posts
      router.push('/posts/my-posts');
    } catch (error) {
      console.error('Error saving post:', error);
      alert(`Failed to ${editPostId ? 'update' : 'create'} post. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedType = PARTNERSHIP_TYPES.find(type => type.value === formData.partnershipType);

  // Show loading state while checking auth or loading post data
  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <svg className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show error if not authenticated
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">You must be logged in to create a post.</p>
          <button
            onClick={() => router.push('/auth/login')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          {editPostId ? 'Edit Post' : 'Create New Post'}
        </h2>
        <p className="text-gray-600">
          {editPostId ? 'Update your partnership opportunity details' : 'Share your partnership opportunity with the community'}
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Enter a compelling title for your post"
            required
          />
        </div>

        {/* Quick Pitch */}
        <div>
          <label htmlFor="quickPitch" className="block text-sm font-medium text-gray-700 mb-2">
            Quick Pitch <span className="text-red-500">*</span>
          </label>
          <textarea
            id="quickPitch"
            name="quickPitch"
            value={formData.quickPitch}
            onChange={handleInputChange}
            rows={3}
            maxLength={280}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Brief description for card view (max 280 characters)"
            required
          />
          <div className="mt-1 text-sm text-gray-500">
            {formData.quickPitch.length}/280 characters
          </div>
        </div>

        {/* Partnership Type */}
        <div>
          <label htmlFor="partnershipType" className="block text-sm font-medium text-gray-700 mb-2">
            Partnership Type <span className="text-red-500">*</span>
          </label>
          <select
            id="partnershipType"
            name="partnershipType"
            value={formData.partnershipType}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          >
            <option value="">Select a partnership type</option>
            {PARTNERSHIP_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {selectedType && (
            <div className="mt-2 flex items-center gap-2">
              <div 
                className="w-4 h-4 rounded"
                style={{ backgroundColor: selectedType.color }}
              ></div>
              <span className="text-sm text-gray-600">Preview: {selectedType.label}</span>
            </div>
          )}
        </div>

        {/* Banner Image Upload */}
        <div>
          <label htmlFor="bannerImage" className="block text-sm font-medium text-gray-700 mb-2">
            Banner Image
          </label>
          <div className="space-y-3">
            {/* Current Banner Preview */}
            {formData.bannerImage && (
              <div className="relative">
                <img 
                  src={formData.bannerImage} 
                  alt="Banner preview" 
                  className="w-full h-40 object-cover rounded-lg border border-gray-300"
                />
                <button
                  type="button"
                  onClick={removeBanner}
                  className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                  title="Remove banner"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            
            {/* Upload Button */}
            <div>
              <input
                type="file"
                ref={bannerInputRef}
                onChange={handleBannerUpload}
                accept="image/*"
                className="hidden"
                id="bannerImageInput"
              />
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                disabled={isUploadingBanner}
                className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploadingBanner ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {formData.bannerImage ? 'Change Banner Image' : 'Upload Banner Image'}
                  </div>
                )}
              </button>
            </div>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Upload a banner image that will be displayed in the explore page. Recommended size: 800x400px. Max size: 5MB.
          </p>
        </div>

        {/* Full Details */}
        <div>
          <label htmlFor="fullDetails" className="block text-sm font-medium text-gray-700 mb-2">
            Full Details <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <RichTextEditor
              value={formData.fullDetails}
              onChange={(value) => setFormData(prev => ({ ...prev, fullDetails: value }))}
              placeholder="Provide detailed information about your partnership opportunity, requirements, and what you're offering..."
              className="w-full"
            />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Include detailed requirements, what you&apos;re offering, timeline, and any other relevant information. You can format text and add images/videos.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => router.push('/posts/my-posts')}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin inline mr-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {editPostId ? 'Updating Post...' : 'Creating Post...'}
              </>
            ) : (
              editPostId ? 'Update Post' : 'Create Post'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}