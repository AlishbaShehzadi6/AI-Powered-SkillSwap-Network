import './Notification.css';
import image from '../../assets/Professor.avif';
import React, { useEffect } from 'react';
import { useSettingContext } from '../../context/SettingContext';
import { useNotifications } from '../../context/NotificationsProvider';

const Notification = () => {
  const { notifications } = useNotifications();
  const { changeActiveLink } = useSettingContext();

  useEffect(() => {
    changeActiveLink('Notifications');
  }, []);

  return (
    <div className="notifications-container">
      <h1>Notifications</h1>

      { 0 !== notifications.length ?
          notifications.map((notification) => {
            return (
              <div key={notification._id} className={`notification-item ${notification.isRead ? "read" : "unread"}`}>
                <img src={`${import.meta.env.VITE_SERVER_SIDE_API_URL}api/get-media/user-media/${notification.sender.profilePicture}`} 
                      alt={notification.sender.username} 
                      onError={(e) => e.target.src = image}
                      className="sender-avatar" />
                <div className='notification-item-content'>
                  <strong>{notification.sender.username}</strong>
                  <span>
                      {notification.type === "like-post" && " liked a post."}
                      {notification.type === "like-session" && " liked a session."}
                      {notification.type === "comment-on-post" && " added a comment on a post."}
                      {notification.type === "comment-on-session" && " added a comment on a session."}
                      {notification.type === "like-post-comment" && " liked your comment."}
                      {notification.type === "like-session-comment" && " liked your comment."}
                      {notification.type === "follow" && " started following you."}
                      {notification.type === "message" && " sent you a message."}
                      {notification.type === "like_reply" && " liked your reply."}
                      {notification.type === "reply_comment" && " replied to your comment."}
                      {notification.type === "share_post" && " shared a post with you."}
                  </span>
                </div>
                <span className="timestamp">{new Date(notification.createdAt).toLocaleString()}</span>
              </div>
            )
          })
        :
          <p className='no-result'>No notifications yet</p>
      }
    </div>
  );
};

export default Notification;