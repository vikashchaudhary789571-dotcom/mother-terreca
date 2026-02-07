import React, { useEffect } from 'react';

// Global keyboard shortcuts
const shortcuts = {
  'ctrl+k': 'Quick search',
  'ctrl+/': 'Show shortcuts',
  'ctrl+b': 'Toggle sidebar',
  'esc': 'Close modal/Clear search',
  'ctrl+shift+n': 'New item',
  'ctrl+s': 'Save',
  'ctrl+enter': 'Submit form',
  'alt+1': 'Switch to tab 1',
  'alt+2': 'Switch to tab 2',
  'alt+3': 'Switch to tab 3',
  'alt+4': 'Switch to tab 4',
  'f1': 'Help'
};

interface KeyboardShortcutProps {
  onShortcut?: (action: string, event: KeyboardEvent) => void;
}

export const KeyboardShortcuts: React.FC<KeyboardShortcutProps> = ({ onShortcut }) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { ctrlKey, shiftKey, altKey, key, metaKey } = event;
      const cmdKey = metaKey; // For Mac compatibility
      
      // Prevent shortcuts when typing in inputs
      const activeElement = document.activeElement;
      if (activeElement && (
        activeElement.tagName === 'INPUT' || 
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.contentEditable === 'true'
      )) {
        // Only allow escape to work in inputs
        if (key !== 'Escape') return;
      }

      let action = '';
      let shortcut = '';

      // Build shortcut string
      if (ctrlKey || cmdKey) shortcut += 'ctrl+';
      if (shiftKey) shortcut += 'shift+';
      if (altKey) shortcut += 'alt+';
      shortcut += key.toLowerCase();

      // Map shortcuts to actions
      switch (shortcut) {
        case 'ctrl+k':
          action = 'quickSearch';
          event.preventDefault();
          break;
        case 'ctrl+/':
          action = 'showShortcuts';
          event.preventDefault();
          break;
        case 'ctrl+b':
          action = 'toggleSidebar';
          event.preventDefault();
          break;
        case 'escape':
          action = 'escape';
          break;
        case 'ctrl+shift+n':
          action = 'newItem';
          event.preventDefault();
          break;
        case 'ctrl+s':
          action = 'save';
          event.preventDefault();
          break;
        case 'ctrl+enter':
          action = 'submitForm';
          event.preventDefault();
          break;
        case 'alt+1':
          action = 'switchTab1';
          event.preventDefault();
          break;
        case 'alt+2':
          action = 'switchTab2';
          event.preventDefault();
          break;
        case 'alt+3':
          action = 'switchTab3';
          event.preventDefault();
          break;
        case 'alt+4':
          action = 'switchTab4';
          event.preventDefault();
          break;
        case 'f1':
          action = 'help';
          event.preventDefault();
          break;
      }

      if (action && onShortcut) {
        onShortcut(action, event);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onShortcut]);

  return null; // This component doesn't render anything
};

// Shortcuts help modal
interface ShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsHelp: React.FC<ShortcutsHelpProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="shortcuts-modal-overlay" onClick={onClose}>
      <div className="shortcuts-modal" onClick={e => e.stopPropagation()}>
        <div className="shortcuts-header">
          <h3>Keyboard Shortcuts</h3>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="shortcuts-content">
          <div className="shortcuts-category">
            <h4>General</h4>
            <div className="shortcut-list">
              {Object.entries(shortcuts).map(([key, description]) => (
                <div key={key} className="shortcut-item">
                  <kbd className="shortcut-key">{key}</kbd>
                  <span className="shortcut-description">{description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Hook for using keyboard shortcuts in components
export const useKeyboardShortcuts = (shortcuts: {[key: string]: () => void}) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { ctrlKey, shiftKey, altKey, key, metaKey } = event;
      
      // Don't trigger shortcuts when typing
      const activeElement = document.activeElement;
      if (activeElement && (
        activeElement.tagName === 'INPUT' || 
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.contentEditable === 'true'
      )) {
        return;
      }

      let shortcut = '';
      if (ctrlKey || metaKey) shortcut += 'ctrl+';
      if (shiftKey) shortcut += 'shift+';
      if (altKey) shortcut += 'alt+';
      shortcut += key.toLowerCase();

      if (shortcuts[shortcut]) {
        event.preventDefault();
        shortcuts[shortcut]();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};