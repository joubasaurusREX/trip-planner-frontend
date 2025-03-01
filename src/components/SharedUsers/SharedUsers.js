import React from 'react';
import './SharedUsers.css';

function SharedUsers({ sharedUsers, onAddUser, onRemoveUser }) {
  return (
    <div className="shared-users-section">
      <h3>Share with Others</h3>
      <button 
        type="button"
        onClick={onAddUser}
        className="add-user-button"
      >
        Add User
      </button>
      {sharedUsers.length > 0 && (
        <ul className="shared-users-list">
          {sharedUsers.map(email => (
            <li key={email}>
              {email}
              <button
                type="button"
                onClick={() => onRemoveUser(email)}
                className="remove-user-button"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SharedUsers;