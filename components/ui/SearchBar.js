"use client";

import { Search, SlidersHorizontal, X, ArrowLeft } from "lucide-react";

export default function SearchBar({
  value = "",
  onChange,
  onClear,
  placeholder = "Search...",
  showFilter = true,
  onFilterClick,
  inputRef,
  onFocus,
  onKeyDown,
  showBack = false,
  onBack,
  enterKeyHint = "search",
  autoFocus = false,
}) {
  return (
    <div className="relative flex items-center w-full">
      {showBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Exit search"
          className="motion-btn absolute left-2 z-10 w-8 h-8 flex items-center justify-center rounded-full text-ink hover:bg-tile"
        >
          <ArrowLeft size={18} strokeWidth={1.8} />
        </button>
      ) : (
        <div className="absolute left-4 text-muted pointer-events-none">
          <Search size={18} strokeWidth={1.5} />
        </div>
      )}
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        enterKeyHint={enterKeyHint}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        autoFocus={autoFocus}
        className="motion-search-input w-full bg-surface border border-line rounded-pill py-2.5 pl-11 pr-14 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none shadow-soft [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute right-2.5 flex items-center gap-1">
        {value && (
          <button
            type="button"
            onClick={onClear}
            className="motion-btn p-1.5 text-muted hover:text-ink rounded-full"
            aria-label="Clear search"
          >
            <X size={15} strokeWidth={1.8} />
          </button>
        )}
        {showFilter && (
          <button
            type="button"
            onClick={onFilterClick}
            className="motion-btn p-1.5 text-muted hover:text-brand rounded-full"
            aria-label="Filter options"
          >
            <SlidersHorizontal size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </div>
  );
}
