import React, { useState, useEffect, useRef } from 'react';
import './SearchableDropdown.css';

const SearchableDropdown = ({
  placeholder,
  value,
  onChange,
  onSelect,
  options = [],
  isLoading = false,
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredOptions, setFilteredOptions] = useState(options);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setFilteredOptions(options);
  }, [options]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredOptions(options);
    } else {
      const filtered = options.filter(option => {
        // Safety check for option and its properties
        if (!option || !option.label) return false;
        
        const label = option.label.toLowerCase();
        const searchLower = searchTerm.toLowerCase();
        
        // Check if label includes search term
        if (label.includes(searchLower)) return true;
        
        // Check if value/id includes search term (if available)
        if (option.value && option.value.toLowerCase().includes(searchLower)) return true;
        if (option.id && option.id.toLowerCase().includes(searchLower)) return true;
        
        return false;
      });
      setFilteredOptions(filtered);
    }
    setHighlightedIndex(-1);
  }, [searchTerm, options]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    onChange(value);
    setIsOpen(true);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleOptionSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      default:
        break;
    }
  };

  const handleOptionSelect = (option) => {
    if (!option || !option.label) return;
    
    setSearchTerm(option.label);
    onChange(option.label);
    onSelect(option);
    setIsOpen(false);
    setHighlightedIndex(-1);
    setFilteredOptions(options);
  };

  const handleInputClick = () => {
    setIsOpen(!isOpen);
  };

  const clearInput = () => {
    setSearchTerm('');
    onChange('');
    setFilteredOptions(options);
    inputRef.current?.focus();
  };

  return (
    <div className={`searchable-dropdown ${className}`} ref={dropdownRef}>
      <div className="dropdown-input-container">
        <input
          ref={inputRef}
          type="text"
          className="dropdown-input"
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onClick={handleInputClick}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          autoComplete="off"
        />
        {searchTerm && (
          <button
            type="button"
            className="clear-button"
            onClick={clearInput}
            title="Clear input"
          >
            ×
          </button>
        )}
        <button
          type="button"
          className={`dropdown-arrow ${isOpen ? 'open' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
        >
          ▼
        </button>
      </div>

      {isOpen && (
        <div className="dropdown-menu">
          {isLoading ? (
            <div className="dropdown-loading">
              <div className="spinner"></div>
              <span>Loading...</span>
            </div>
          ) : filteredOptions.length === 0 ? (
            <div className="dropdown-no-results">
              No results found
            </div>
          ) : (
            <div className="dropdown-options">
              {filteredOptions.map((option, index) => {
                // Safety check for option
                if (!option || !option.label) return null;
                
                return (
                  <div
                    key={option.id || option.value || index}
                    className={`dropdown-option ${
                      index === highlightedIndex ? 'highlighted' : ''
                    }`}
                    onClick={() => handleOptionSelect(option)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    <div className="option-label">{option.label}</div>
                    {option.description && (
                      <div className="option-description">{option.description}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableDropdown;
