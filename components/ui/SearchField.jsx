"use client";
import React, { forwardRef, useRef } from "react";
import { Search, X } from "lucide-react";
import "../../styles/shared-controls.css";

/** Controlled search; the caller owns filtering, pagination and debouncing. */
const SearchField = forwardRef(function SearchField(
  {
    value,
    onChange,
    label,
    placeholder = "Search…",
    className = "",
    clearLabel = "Clear search",
    clearable = true,
    iconSize = 15,
  },
  forwardedRef,
) {
  const inputRef = useRef(null);
  function assignRef(node) {
    inputRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }
  return (
    <div className={"muni-search-field " + className}>
      <Search size={iconSize} aria-hidden="true" />
      <input
        ref={assignRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {clearable && value && (
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          aria-label={clearLabel}
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
export default SearchField;
