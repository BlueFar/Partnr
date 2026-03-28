import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { jest } from '@jest/globals';
import RichTextEditor from './RichTextEditor';

// Mock Firebase Storage
const mockUploadBytes = jest.fn();
const mockGetDownloadURL = jest.fn();
const mockGetStorage = jest.fn();
const mockRef = jest.fn();

jest.mock('firebase/storage', () => ({
  getStorage: () => mockGetStorage(),
  ref: (...args: any[]) => mockRef(...args),
  uploadBytes: (...args: any[]) => mockUploadBytes(...args),
  getDownloadURL: (...args: any[]) => mockGetDownloadURL(...args),
}));

// Mock document.execCommand for rich text operations
Object.defineProperty(document, 'execCommand', {
  value: jest.fn(() => true),
  writable: true,
});

// Mock window.getSelection for cursor positioning
Object.defineProperty(window, 'getSelection', {
  value: jest.fn(() => ({
    removeAllRanges: jest.fn(),
    addRange: jest.fn(),
  })),
  writable: true,
});

// Mock document.createRange for cursor positioning
Object.defineProperty(document, 'createRange', {
  value: jest.fn(() => ({
    setStartAfter: jest.fn(),
    collapse: jest.fn(),
  })),
  writable: true,
});

describe('RichTextEditor', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUploadBytes.mockReset();
    mockGetDownloadURL.mockReset();
    mockGetStorage.mockReset();
    mockRef.mockReset();
  });

  it('renders with placeholder text', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
        placeholder="Enter your content..."
      />
    );

    expect(screen.getByText('Enter your content...')).toBeInTheDocument();
  });

  it('renders with initial value', () => {
    const initialValue = '<p>Initial content</p>';
    render(
      <RichTextEditor
        value={initialValue}
        onChange={mockOnChange}
        placeholder="Enter your content..."
      />
    );

    const editor = screen.getByTestId('rich-text-editor').querySelector('[contenteditable="true"]');
    expect(editor).toHaveProperty('innerHTML', initialValue);
  });

  it('displays formatting toolbar buttons', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    expect(screen.getByText('B')).toBeInTheDocument(); // Bold
    expect(screen.getByText('I')).toBeInTheDocument(); // Italic
    expect(screen.getByText('U')).toBeInTheDocument(); // Underline
    expect(screen.getByTitle('Numbered List')).toBeInTheDocument();
    expect(screen.getByTitle('Bullet List')).toBeInTheDocument();
    expect(screen.getByTitle('Upload Image/Video')).toBeInTheDocument();
  });

  it('handles bold formatting', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const boldButton = screen.getByText('B');
    fireEvent.click(boldButton);

    expect(document.execCommand).toHaveBeenCalledWith('bold', false, undefined);
  });

  it('handles italic formatting', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const italicButton = screen.getByText('I');
    fireEvent.click(italicButton);

    expect(document.execCommand).toHaveBeenCalledWith('italic', false, undefined);
  });

  it('handles underline formatting', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const underlineButton = screen.getByText('U');
    fireEvent.click(underlineButton);

    expect(document.execCommand).toHaveBeenCalledWith('underline', false, undefined);
  });

  it('handles ordered list creation', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const orderedListButton = screen.getByTitle('Numbered List');
    fireEvent.click(orderedListButton);

    expect(document.execCommand).toHaveBeenCalledWith('insertOrderedList', false, undefined);
  });

  it('handles unordered list creation', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const unorderedListButton = screen.getByTitle('Bullet List');
    fireEvent.click(unorderedListButton);

    expect(document.execCommand).toHaveBeenCalledWith('insertUnorderedList', false, undefined);
  });

  it('calls onChange when content is modified', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const editor = screen.getByTestId('rich-text-editor').querySelector('[contenteditable="true"]');
    
    // Simulate content change
    Object.defineProperty(editor, 'innerHTML', { value: '<p>New content</p>', configurable: true });
    fireEvent.input(editor!);

    expect(mockOnChange).toHaveBeenCalledWith('<p>New content</p>');
  });

  it('validates file types for upload', async () => {
    const mockAlert = jest.fn();
    Object.defineProperty(window, 'alert', { value: mockAlert });

    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const fileInput = screen.getByTestId('rich-text-editor').querySelector('input[type="file"]');
    const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });

    fireEvent.change(fileInput as Element, { target: { files: [invalidFile] } });

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Please select a valid image or video file (JPEG, PNG, GIF, WebP, MP4, WebM)'
      );
    });
  });

  it('validates file size for upload', async () => {
    const mockAlert = jest.fn();
    Object.defineProperty(window, 'alert', { value: mockAlert });

    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const fileInput = screen.getByTestId('rich-text-editor').querySelector('input[type="file"]');
    
    // Create a file larger than 10MB
    const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput as Element, { target: { files: [largeFile] } });

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith('File size must be less than 10MB');
    });
  });

  it('handles successful image upload', async () => {
    mockUploadBytes.mockResolvedValue({ ref: 'mock-ref' });
    mockGetDownloadURL.mockResolvedValue('https://example.com/image.jpg');

    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const fileInput = screen.getByTestId('rich-text-editor').querySelector('input[type="file"]');
    const validFile = new File(['image content'], 'test.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput as Element, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(mockUploadBytes).toHaveBeenCalled();
      expect(mockGetDownloadURL).toHaveBeenCalled();
    });

    // Wait a bit more for the insertHTML to be called
    await waitFor(() => {
      expect(document.execCommand).toHaveBeenCalledWith(
        'insertHTML', 
        false, 
        expect.stringContaining('https://example.com/image.jpg')
      );
    });
  });

  it('handles upload timeout error', async () => {
    const mockAlert = jest.fn();
    Object.defineProperty(window, 'alert', { value: mockAlert });

    // Mock upload to never resolve (timeout scenario)
    mockUploadBytes.mockImplementation(() => new Promise(() => {}));

    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const fileInput = screen.getByTestId('rich-text-editor').querySelector('input[type="file"]');
    const validFile = new File(['image content'], 'test.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput as Element, { target: { files: [validFile] } });

    // Wait for timeout to occur
    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Upload timed out. Firebase Storage may not be set up or there are network issues.'
      );
    }, { timeout: 15000 });
  });

  it('shows upload loading state', async () => {
    mockUploadBytes.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const fileInput = screen.getByTestId('rich-text-editor').querySelector('input[type="file"]');
    const validFile = new File(['image content'], 'test.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput as Element, { target: { files: [validFile] } });

    // Check for loading spinner
    await waitFor(() => {
      const uploadButton = screen.getByTitle('Upload Image/Video');
      const loadingSpinner = uploadButton.querySelector('.animate-spin');
      expect(loadingSpinner).toBeInTheDocument();
    });
  });

  it('clears placeholder when focused with no content', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
        placeholder="Enter your content..."
      />
    );

    const editor = screen.getByTestId('rich-text-editor').querySelector('[contenteditable="true"]');
    fireEvent.focus(editor!);

    // Placeholder should still be visible since value is empty
    expect(screen.getByText('Enter your content...')).toBeInTheDocument();
  });

  it('applies correct CSS classes for styling', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
        className="custom-class"
      />
    );

    const container = screen.getByTestId('rich-text-editor');
    expect(container).toHaveClass('custom-class', 'border-gray-300', 'rounded-lg');
  });

  it('maintains LTR text direction', () => {
    render(
      <RichTextEditor
        value=""
        onChange={mockOnChange}
      />
    );

    const editor = screen.getByTestId('rich-text-editor').querySelector('[contenteditable="true"]');
    expect(editor).toHaveStyle('direction: ltr');
    expect(editor).toHaveStyle('text-align: left');
  });
});