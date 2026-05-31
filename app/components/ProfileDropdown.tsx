"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, LogOut, Gamepad2 } from "lucide-react";

interface Props {
  onProfile: () => void;
  onDisconnect: () => void;
  trigger: ReactNode;
  profileLabel?: string;
}

export function ProfileDropdown({ onProfile, onDisconnect, trigger, profileLabel = "Profile" }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isLobbyAction = profileLabel.toLowerCase() === "lobby";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={dropdownRef} className="profile-dropdown-container">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="profile-dropdown-trigger"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {trigger}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="profile-dropdown-menu"
          >
            <button
              onClick={() => {
                setIsOpen(false);
                onProfile();
              }}
              className="profile-dropdown-item"
            >
              {isLobbyAction ? <Gamepad2 className="w-4 h-4" /> : <User className="w-4 h-4" />}
              <span>{profileLabel}</span>
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                onDisconnect();
              }}
              className="profile-dropdown-item profile-dropdown-item--danger"
            >
              <LogOut className="w-4 h-4" />
              <span>Disconnect</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
