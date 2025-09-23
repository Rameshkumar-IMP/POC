/**
 * UserCard Component
 * 
 * A reusable component for displaying user information in a card format.
 * Supports various display modes and interactive features.
 */

import React, { useState, useCallback } from 'react';
import './UserCard.css';

// Type definitions
export interface User {
  id: string;
  username: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
  avatar_url?: string;
}

export interface UserCardProps {
  /** User data to display */
  user: User;
  /** Display mode for the card */
  variant?: 'default' | 'compact' | 'detailed';
  /** Whether to show action buttons */
  showActions?: boolean;
  /** Whether the card is clickable */
  clickable?: boolean;
  /** Custom click handler */
  onClick?: (user: User) => void;
  /** Custom action handlers */
  onEdit?: (user: User) => void;
  onDelete?: (user: User) => void;
  /** Additional CSS classes */
  className?: string;
  /** Loading state */
  loading?: boolean;
}

/**
 * UserCard - A component for displaying user information
 * 
 * @example
 * ```tsx
 * const user = {
 *   id: '1',
 *   username: 'johndoe',
 *   email: 'john@example.com',
 *   full_name: 'John Doe',
 *   is_active: true,
 *   created_at: '2023-01-01T00:00:00Z'
 * };
 * 
 * <UserCard 
 *   user={user}
 *   variant="detailed"
 *   showActions={true}
 *   onEdit={(user) => console.log('Edit user:', user)}
 *   onDelete={(user) => console.log('Delete user:', user)}
 * />
 * ```
 */
export const UserCard: React.FC<UserCardProps> = ({
  user,
  variant = 'default',
  showActions = false,
  clickable = false,
  onClick,
  onEdit,
  onDelete,
  className = '',
  loading = false
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Handle card click
  const handleCardClick = useCallback(() => {
    if (clickable && onClick) {
      onClick(user);
    }
  }, [clickable, onClick, user]);

  // Handle edit action
  const handleEdit = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit(user);
    }
  }, [onEdit, user]);

  // Handle delete action
  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(user);
    }
  }, [onDelete, user]);

  // Format creation date
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Get user initials for avatar
  const getUserInitials = (user: User): string => {
    if (user.full_name) {
      return user.full_name
        .split(' ')
        .map(name => name[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return user.username.slice(0, 2).toUpperCase();
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className={`user-card user-card--loading ${className}`}>
        <div className="user-card__skeleton">
          <div className="user-card__avatar-skeleton"></div>
          <div className="user-card__content-skeleton">
            <div className="user-card__name-skeleton"></div>
            <div className="user-card__email-skeleton"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`
        user-card 
        user-card--${variant}
        ${clickable ? 'user-card--clickable' : ''}
        ${isHovered ? 'user-card--hovered' : ''}
        ${className}
      `}
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={(e) => {
        if (clickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleCardClick();
        }
      }}
    >
      {/* Avatar */}
      <div className="user-card__avatar">
        {user.avatar_url ? (
          <img 
            src={user.avatar_url} 
            alt={`${user.full_name || user.username} avatar`}
            className="user-card__avatar-image"
          />
        ) : (
          <div className="user-card__avatar-placeholder">
            {getUserInitials(user)}
          </div>
        )}
        {!user.is_active && (
          <div className="user-card__status-indicator user-card__status-indicator--inactive" />
        )}
      </div>

      {/* Content */}
      <div className="user-card__content">
        <div className="user-card__header">
          <h3 className="user-card__name">
            {user.full_name || user.username}
          </h3>
          {user.full_name && (
            <span className="user-card__username">@{user.username}</span>
          )}
        </div>

        <p className="user-card__email">{user.email}</p>

        {variant === 'detailed' && (
          <div className="user-card__details">
            <div className="user-card__detail">
              <span className="user-card__detail-label">Status:</span>
              <span className={`user-card__status user-card__status--${user.is_active ? 'active' : 'inactive'}`}>
                {user.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="user-card__detail">
              <span className="user-card__detail-label">Joined:</span>
              <span className="user-card__date">{formatDate(user.created_at)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      {showActions && (
        <div className="user-card__actions">
          {onEdit && (
            <button
              className="user-card__action user-card__action--edit"
              onClick={handleEdit}
              title="Edit user"
              aria-label={`Edit ${user.full_name || user.username}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
              </svg>
            </button>
          )}
          {onDelete && (
            <button
              className="user-card__action user-card__action--delete"
              onClick={handleDelete}
              title="Delete user"
              aria-label={`Delete ${user.full_name || user.username}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default UserCard;