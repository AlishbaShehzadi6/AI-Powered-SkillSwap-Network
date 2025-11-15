import './Message.css';
import React from 'react';

const GroupEventMessage = ({ event }) => {
  const senderName = event.sender?.username;
  const targetName = event.target?.username;


  const renderMessage = () => {
    switch (event.eventType) {
      case 'added':
        return (
          <>
            <button className="event-user sender" onClick={() => handleUserClick(senderName)}>
              {senderName}
            </button>
            <span className="event-action"> added </span>
            <button className="event-user target" onClick={() => handleUserClick(targetName)}>
              {targetName}
            </button>
          </>
        );
      case 'left':
        return (
          <>
            <button className="event-user sender" onClick={() => handleUserClick(senderName)}>
              {senderName}
            </button>
            <span className="event-action"> left the group </span>
          </>
        );
      case 'removed':
        return (
          <>
            <button className="event-user sender" onClick={() => handleUserClick(senderName)}>
              {senderName}
            </button>
            <span className="event-action"> removed </span>
            <button className="event-user target" onClick={() => handleUserClick(targetName)}>
              {targetName}
            </button>
          </>
        );
      case 'admin_assigned':
        return (
          <>
            <button className="event-user sender" onClick={() => handleUserClick(senderName)}>
              {senderName}
            </button>
            <span className="event-action"> made </span>
            <button className="event-user target" onClick={() => handleUserClick(targetName)}>
              {targetName}
            </button>
            <span className="event-action"> an admin </span>
          </>
        );
      case 'nickname_changed':
        return (
          <>
            <button className="event-user sender" onClick={() => handleUserClick(senderName)}>
              {senderName}
            </button>
            <span className="event-action"> changed </span>
            <button className="event-user target" onClick={() => handleUserClick(targetName)}>
              {targetName}
            </button>
            <span className="event-action">’s nickname to </span>
            <span className="event-meta">"{event.meta?.get('newNickname')}"</span>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div key={event._id} className="event-message">
      {renderMessage()}
    </div>
  );
};

export default GroupEventMessage;