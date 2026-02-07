import React, { useState, useCallback, useMemo } from 'react';

interface SearchFilterHook<T> {
  filteredData: T[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  activeFilters: Record<string, any>;
  setFilter: (key: string, value: any) => void;
  clearFilters: () => void;
  sortBy: string;
  setSortBy: (field: string) => void;
  sortOrder: 'asc' | 'desc';
  setSortOrder: (order: 'asc' | 'desc') => void;
}

interface UseSearchFilterProps<T> {
  data: T[];
  searchFields: (keyof T)[];
  filterConfig?: {
    [key: string]: {
      type: 'select' | 'range' | 'date' | 'boolean';
      field: keyof T;
      options?: any[];
    };
  };
  defaultSort?: keyof T;
}

export function useSearchFilter<T extends Record<string, any>>({
  data,
  searchFields,
  filterConfig = {},
  defaultSort
}: UseSearchFilterProps<T>): SearchFilterHook<T> {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [sortBy, setSortBy] = useState<string>(defaultSort as string || '');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const setFilter = useCallback((key: string, value: any) => {
    setActiveFilters(prev => ({
      ...prev,
      [key]: value === '' || value === null ? undefined : value
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setActiveFilters({});
    setSearchTerm('');
  }, []);

  const filteredData = useMemo(() => {
    let result = [...data];

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      result = result.filter(item =>
        searchFields.some(field => {
          const value = item[field];
          return value && value.toString().toLowerCase().includes(searchLower);
        })
      );
    }

    // Apply active filters
    Object.entries(activeFilters).forEach(([key, filterValue]) => {
      if (filterValue === undefined) return;

      const config = filterConfig[key];
      if (!config) return;

      const field = config.field;

      switch (config.type) {
        case 'select':
          result = result.filter(item => item[field] === filterValue);
          break;
        case 'range':
          if (filterValue.min !== undefined) {
            result = result.filter(item => Number(item[field]) >= filterValue.min);
          }
          if (filterValue.max !== undefined) {
            result = result.filter(item => Number(item[field]) <= filterValue.max);
          }
          break;
        case 'date':
          const itemDate = new Date(item[field]);
          if (filterValue.start) {
            result = result.filter(item => itemDate >= new Date(filterValue.start));
          }
          if (filterValue.end) {
            result = result.filter(item => itemDate <= new Date(filterValue.end));
          }
          break;
        case 'boolean':
          result = result.filter(item => Boolean(item[field]) === filterValue);
          break;
      }
    });

    // Apply sorting
    if (sortBy) {
      result.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        
        let comparison = 0;
        if (aVal > bVal) comparison = 1;
        if (aVal < bVal) comparison = -1;
        
        return sortOrder === 'desc' ? -comparison : comparison;
      });
    }

    return result;
  }, [data, searchTerm, searchFields, activeFilters, filterConfig, sortBy, sortOrder]);

  return {
    filteredData,
    searchTerm,
    setSearchTerm,
    activeFilters,
    setFilter,
    clearFilters,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder
  };
}

// Enhanced Search Component
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  suggestions?: string[];
  onSuggestionClick?: (suggestion: string) => void;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = "Search...",
  suggestions = [],
  onSuggestionClick,
  className = ""
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);

  const filteredSuggestions = suggestions.filter(suggestion =>
    suggestion.toLowerCase().includes(value.toLowerCase())
  ).slice(0, 5);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || filteredSuggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestion(prev => 
          prev < filteredSuggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestion(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (activeSuggestion >= 0) {
          const suggestion = filteredSuggestions[activeSuggestion];
          onChange(suggestion);
          onSuggestionClick?.(suggestion);
          setShowSuggestions(false);
          setActiveSuggestion(-1);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setActiveSuggestion(-1);
        break;
    }
  };

  return (
    <div className={`search-container ${className}`}>
      <div className="search-input-container">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="search-input"
          aria-label="Search"
          autoComplete="off"
        />
        <div className="search-icon">🔍</div>
        {value && (
          <button
            className="search-clear"
            onClick={() => {
              onChange('');
              setShowSuggestions(false);
              setActiveSuggestion(-1);
            }}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="search-suggestions">
          {filteredSuggestions.map((suggestion, index) => (
            <div
              key={suggestion}
              className={`suggestion-item ${index === activeSuggestion ? 'active' : ''}`}
              onClick={() => {
                onChange(suggestion);
                onSuggestionClick?.(suggestion);
                setShowSuggestions(false);
              }}
            >
              {suggestion}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Quick Filter Chips Component
interface FilterChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
}

const FilterChip: React.FC<FilterChipProps> = ({ label, active, onClick, count }) => (
  <button
    className={`filter-chip ${active ? 'active' : ''}`}
    onClick={onClick}
  >
    {label}
    {count !== undefined && <span className="chip-count">({count})</span>}
  </button>
);

interface QuickFiltersProps {
  filters: Array<{
    key: string;
    label: string;
    count?: number;
  }>;
  activeFilter: string | null;
  onFilterChange: (key: string | null) => void;
}

export const QuickFilters: React.FC<QuickFiltersProps> = ({
  filters,
  activeFilter,
  onFilterChange
}) => (
  <div className="quick-filters">
    <FilterChip
      label="All"
      active={activeFilter === null}
      onClick={() => onFilterChange(null)}
    />
    {filters.map(filter => (
      <FilterChip
        key={filter.key}
        label={filter.label}
        active={activeFilter === filter.key}
        onClick={() => onFilterChange(filter.key === activeFilter ? null : filter.key)}
        count={filter.count}
      />
    ))}
  </div>
);