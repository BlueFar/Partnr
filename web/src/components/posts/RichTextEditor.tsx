'use client';

import React, { useState, useRef, useEffect } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function RichTextEditor({ 
  value, 
  onChange, 
  placeholder = "Enter your content...",
  className = ""
}: RichTextEditorProps) {
  const [isUploading, setIsUploading] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setIsUploading(true);
    try {
      const storage = getStorage();
      const storageRef = ref(storage, `post-media/${Date.now()}-${file.name}`);
      
      // Add timeout to prevent infinite hanging
      const uploadPromise = uploadBytes(storageRef, file);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Upload timeout')), 10000)
      );
      
      const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
      const downloadURL = await getDownloadURL((snapshot as any).ref);

      // Insert the media at cursor position
      if (file.type.startsWith('image/')) {
        insertMedia(`<img src="${downloadURL}" alt="Uploaded image" style="max-width: 100%; height: auto; border-radius: 8px; margin: 10px 0;" />`);
      } else if (file.type.startsWith('video/')) {
        insertMedia(`<video controls style="max-width: 100%; border-radius: 8px; margin: 10px 0;"><source src="${downloadURL}" type="${file.type}">Your browser does not support video.</video>`);
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      
      // Enhanced error handling for different failure types
      if (error instanceof Error) {
        if (error.message === 'Upload timeout') {
          alert('Upload timed out. Firebase Storage may not be set up or there are network issues.');
        } else if (error.message.includes('Firebase Storage has not been set up')) {
          alert('Firebase Storage is not configured for this project. Image uploads are temporarily unavailable.');
        } else if (error.message.includes('storage/unknown') || error.message.includes('storage/object-not-found')) {
          alert('Firebase Storage bucket is not accessible. Please ask the administrator to set up Storage.');
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          alert('Network error occurred during upload. Please check your connection and try again.');
        } else {
          alert(`Upload failed: ${error.message}. Please try again or contact support.`);
        }
      } else {
        alert('An unexpected error occurred during upload. Firebase Storage may not be properly configured.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const insertMedia = (html: string) => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand('insertHTML', false, html);
      // Update the value
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleContentChange = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      onChange(content);
    }
  };

  // Initialize content on mount
  React.useEffect(() => {
    if (editorRef.current && value && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type and size
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
      const maxSize = 10 * 1024 * 1024; // 10MB

      if (!allowedTypes.includes(file.type)) {
        alert('Please select a valid image or video file (JPEG, PNG, GIF, WebP, MP4, WebM)');
        return;
      }

      if (file.size > maxSize) {
        alert('File size must be less than 10MB');
        return;
      }

      handleFileUpload(file);
    }
  };

  return (
    <div className={`border border-gray-300 rounded-lg ${className}`} data-testid="rich-text-editor">
      {/* Toolbar */}
      <div className="flex items-center gap-2 p-3 border-b border-gray-200 bg-gray-50 rounded-t-lg flex-wrap">
        {/* Text formatting */}
        <button
          type="button"
          onClick={() => handleCommand('bold')}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
          title="Bold"
        >
          <span className="font-bold text-sm">B</span>
        </button>
        
        <button
          type="button"
          onClick={() => handleCommand('italic')}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
          title="Italic"
        >
          <span className="italic text-sm">I</span>
        </button>
        
        <button
          type="button"
          onClick={() => handleCommand('underline')}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
          title="Underline"
        >
          <span className="underline text-sm">U</span>
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Lists */}
        <button
          type="button"
          onClick={() => handleCommand('insertOrderedList')}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
          title="Numbered List"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
        </button>
        
        <button
          type="button"
          onClick={() => handleCommand('insertUnorderedList')}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800"
          title="Bullet List"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 000 2h14a1 1 0 100-2H3zm0 4a1 1 0 000 2h14a1 1 0 100-2H3zm0 4a1 1 0 000 2h14a1 1 0 100-2H3z" clipRule="evenodd" />
          </svg>
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Media upload */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="p-2 hover:bg-gray-200 rounded text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Upload Image/Video"
        >
          {isUploading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleContentChange}
        className="min-h-[200px] p-4 focus:outline-none"
        style={{ 
          wordBreak: 'break-word',
          whiteSpace: 'pre-wrap',
          direction: 'ltr',
          textAlign: 'left',
          unicodeBidi: 'normal'
        }}
        onFocus={(e) => {
          if (!value && editorRef.current) {
            editorRef.current.innerHTML = '';
          }
          // Ensure cursor position is at the end for LTR typing
          const range = document.createRange();
          const sel = window.getSelection();
          if (editorRef.current && editorRef.current.childNodes.length > 0) {
            range.setStartAfter(editorRef.current.lastChild);
            range.collapse(true);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }
        }}
        onBlur={() => {
          if (editorRef.current && !editorRef.current.textContent?.trim()) {
            editorRef.current.innerHTML = '';
            onChange('');
          }
        }}
      />
      
      {/* Placeholder */}
      {!value && (
        <div className="absolute top-[52px] left-4 text-gray-400 pointer-events-none">
          {placeholder}
        </div>
      )}
    </div>
  );
}