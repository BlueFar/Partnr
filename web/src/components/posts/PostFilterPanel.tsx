'use client';

import { useState } from 'react';

interface FilterOption {
  id: string;
  label: string;
  count?: number;
}

interface FilterGroup {
  title: string;
  options: FilterOption[];
}

interface PostFilterPanelProps {
  onFilterChange?: (filters: Record<string, string[]>) => void;
}

export default function PostFilterPanel({ onFilterChange }: PostFilterPanelProps) {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    partnershipType: true,
    projectType: false,
    blockchain: false,
  });

  // Placeholder filter data - will be populated from API in future story
  const filterGroups: FilterGroup[] = [
    {
      title: 'Partnership Type',
      options: [
        { id: 'collaboration', label: 'Collaboration', count: 12 },
        { id: 'investment', label: 'Investment', count: 8 },
        { id: 'advisory', label: 'Advisory', count: 15 },
        { id: 'technical', label: 'Technical Partnership', count: 6 },
      ]
    },
    {
      title: 'Project Type',
      options: [
        { id: 'defi', label: 'DeFi', count: 18 },
        { id: 'nft', label: 'NFT', count: 9 },
        { id: 'gaming', label: 'Gaming', count: 11 },
        { id: 'infrastructure', label: 'Infrastructure', count: 7 },
      ]
    },
    {
      title: 'Blockchain',
      options: [
        { id: 'ethereum', label: 'Ethereum', count: 25 },
        { id: 'polygon', label: 'Polygon', count: 14 },
        { id: 'solana', label: 'Solana', count: 12 },
        { id: 'arbitrum', label: 'Arbitrum', count: 8 },
      ]
    }
  ];

  const toggleFilterGroup = (groupKey: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupKey]: !prev[groupKey]
    }));
  };

  const handleFilterToggle = (groupTitle: string, optionId: string) => {
    const groupKey = groupTitle.toLowerCase().replace(' ', '');
    setSelectedFilters(prev => {
      const currentGroupFilters = prev[groupKey] || [];
      const newGroupFilters = currentGroupFilters.includes(optionId)
        ? currentGroupFilters.filter(id => id !== optionId)
        : [...currentGroupFilters, optionId];

      const newFilters = {
        ...prev,
        [groupKey]: newGroupFilters
      };

      // Remove empty filter groups
      if (newGroupFilters.length === 0) {
        delete newFilters[groupKey];
      }

      onFilterChange?.(newFilters);
      return newFilters;
    });
  };

  const clearAllFilters = () => {
    setSelectedFilters({});
    onFilterChange?.({});
  };

  const hasActiveFilters = Object.keys(selectedFilters).length > 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-4">
        {filterGroups.map((group, groupIndex) => {
          const groupKey = group.title.toLowerCase().replace(' ', '');
          const isExpanded = expandedGroups[groupKey];
          
          return (
            <div key={groupIndex}>
              <button
                onClick={() => toggleFilterGroup(groupKey)}
                className="flex items-center justify-between w-full py-2 text-left"
              >
                <span className="font-medium text-gray-900">{group.title}</span>
                <svg
                  className={`w-5 h-5 text-gray-500 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {isExpanded && (
                <div className="mt-2 space-y-2">
                  {group.options.map((option) => {
                    const isSelected = selectedFilters[groupKey]?.includes(option.id) || false;
                    
                    return (
                      <label
                        key={option.id}
                        className="flex items-center cursor-pointer group"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleFilterToggle(group.title, option.id)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="ml-3 text-sm text-gray-700 group-hover:text-gray-900 flex-1">
                          {option.label}
                        </span>
                        {option.count !== undefined && (
                          <span className="ml-auto text-sm text-gray-500">
                            {option.count}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* TODO: Add date range filter in future story */}
      {/* TODO: Add proposal count range filter in future story */}
    </div>
  );
}