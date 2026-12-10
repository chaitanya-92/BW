"use client";
import React from "react";

/** Stable, circular initials avoid broken or empty remote Google avatars. */
export default function ProfileAvatar({ person, className = "" }) {
  const identity = (person?.name || person?.email || "U").trim();
  const parts = identity.split(/\s+/).filter(Boolean);
  const initials =
    parts.length > 1
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : (parts[0]?.[0] || "U").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={["profile-avatar", "profile-initial", className].filter(Boolean).join(" ")}
    >
      {initials}
    </span>
  );
}
