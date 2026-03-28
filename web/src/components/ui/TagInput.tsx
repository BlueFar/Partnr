'use client';

import React, { useState, useRef, useEffect, useCallback, KeyboardEvent } from 'react';
import { PROJECT_TYPES, PROJECT_TYPE_OPTIONS, getProjectTypeColor, getProjectTypeName } from '@/constants/projectTypes';
import { BLOCKCHAIN_OPTIONS, getBlockchainDisplayName } from '@/constants/blockchains';

interface TagInputProps {
  label: string;
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder: string;
  type: 'project_types' | 'blockchain_support';
  maxTags?: number;
  className?: string;
}

interface Tag {
  id: string;
  displayName: string;
  color?: string;
}

export default function TagInput({
  label,
  value,
  onChange,
  placeholder,
  type,
  maxTags = 10,
  className = ''
}: TagInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<Tag[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [focusedSuggestionIndex, setFocusedSuggestionIndex] = useState(-1);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Get all available options based on type
  const getAllOptions = useCallback(() => {
    if (type === 'project_types') {
      return PROJECT_TYPE_OPTIONS.map(key => ({
        id: key,
        displayName: getProjectTypeName(key),
        color: getProjectTypeColor(key)
      }));
    } else {
      return BLOCKCHAIN_OPTIONS.map(blockchain => ({
        id: blockchain,
        displayName: getBlockchainDisplayName(blockchain)
      }));
    }
  }, [type]);

  // Fuzzy matching function that ignores special characters
  const fuzzyMatch = useCallback((text: string, searchTerm: string): boolean => {
    const normalizeText = (str: string) => 
      str.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    
    const normalizedText = normalizeText(text);
    const normalizedSearch = normalizeText(searchTerm);
    
    if (normalizedSearch === '') return false;
    
    // Exact match
    if (normalizedText.includes(normalizedSearch)) return true;
    
    // Fuzzy match - check if all characters of search term appear in order
    let searchIndex = 0;
    for (let i = 0; i < normalizedText.length && searchIndex < normalizedSearch.length; i++) {
      if (normalizedText[i] === normalizedSearch[searchIndex]) {
        searchIndex++;
      }
    }
    
    return searchIndex === normalizedSearch.length;
  }, []);

  // Filter suggestions based on input
  const updateSuggestions = useCallback(() => {
    if (inputValue.trim() === '') {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const allOptions = getAllOptions();
    const filteredOptions = allOptions
      .filter(option => {
        // Skip already selected tags
        if (value.includes(option.id)) {
          return false;
        }
        
        // Check both display name and ID for matches
        return fuzzyMatch(option.displayName, inputValue) || fuzzyMatch(option.id, inputValue);
      })
      .slice(0, 8); // Limit to 8 suggestions

    setSuggestions(filteredOptions);
    setShowSuggestions(filteredOptions.length > 0);
    setFocusedSuggestionIndex(-1);
  }, [inputValue, value, getAllOptions, fuzzyMatch]);

  useEffect(() => {
    updateSuggestions();
  }, [updateSuggestions]);

  // Handle tag selection
  const selectTag = useCallback((tagId: string) => {
    if (value.length < maxTags && !value.includes(tagId)) {
      onChange([...value, tagId]);
    }
    setInputValue('');
    setShowSuggestions(false);
    setFocusedSuggestionIndex(-1);
    inputRef.current?.focus();
  }, [value, onChange, maxTags]);

  // Handle tag removal
  const removeTag = useCallback((tagToRemove: string) => {
    onChange(value.filter(tag => tag !== tagToRemove));
    inputRef.current?.focus();
  }, [value, onChange]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setFocusedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setFocusedSuggestionIndex(prev => prev > 0 ? prev - 1 : prev);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && focusedSuggestionIndex >= 0 && focusedSuggestionIndex < suggestions.length) {
        selectTag(suggestions[focusedSuggestionIndex].id);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setFocusedSuggestionIndex(-1);
    } else if (e.key === 'Backspace' && inputValue.trim() === '' && value.length > 0) {
      // Remove last tag when backspace is pressed on empty input
      e.preventDefault();
      removeTag(value[value.length - 1]);
    }
  }, [showSuggestions, suggestions, focusedSuggestionIndex, selectTag, inputValue, value, removeTag]);

  // Handle clicking outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current && 
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={`${type}-input`} className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      
      <div className="relative">
        {/* Input container with tags */}
        <div className="min-h-[42px] w-full px-3 py-2 border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent bg-white">
          <div className="flex flex-wrap items-center gap-2">
            {/* Selected tags */}
            {value.map((tagId) => {
              const tag = getAllOptions().find(opt => opt.id === tagId);
              if (!tag) return null;
              
              return (
                <div
                  key={tagId}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white"
                  style={{
                    backgroundColor: tag.color || '#6B7280'
                  }}
                >
                  <span>{tag.displayName}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tagId)}
                    className="ml-1 hover:bg-black hover:bg-opacity-20 rounded-full p-0.5 transition-colors"
                    aria-label={`Remove ${tag.displayName} tag`}
                  >
                    <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor">
                      <path d="M6 4.586L9.707.879A1 1 0 0111.121 2.293L7.414 6l3.707 3.707a1 1 0 01-1.414 1.414L6 7.414l-3.707 3.707a1 1 0 01-1.414-1.414L4.586 6 .879 2.293A1 1 0 012.293.879L6 4.586z"/>
                    </svg>
                  </button>
                </div>
              );
            })}
            
            {/* Input field */}
            {value.length < maxTags && (
              <input
                ref={inputRef}
                id={`${type}-input`}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  if (inputValue.trim() !== '') {
                    updateSuggestions();
                  }
                }}
                placeholder={value.length === 0 ? placeholder : ''}
                className="flex-1 min-w-[120px] outline-none border-none bg-transparent text-sm placeholder-gray-400"
              />
            )}
          </div>
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto"
          >
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => selectTag(suggestion.id)}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors ${
                  index === focusedSuggestionIndex ? 'bg-gray-50' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  {suggestion.color && (
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: suggestion.color }}
                    />
                  )}
                  <span className="text-gray-900">{suggestion.displayName}</span>
                  {suggestion.id !== suggestion.displayName && (
                    <span className="text-gray-500 text-xs ml-auto">{suggestion.id}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Help text */}
      <p className="mt-1 text-xs text-gray-500">
        {value.length >= maxTags 
          ? `Maximum ${maxTags} tags selected`
          : `Type to search and select tags (${value.length}/${maxTags})`
        }
      </p>
    </div>
  );
}