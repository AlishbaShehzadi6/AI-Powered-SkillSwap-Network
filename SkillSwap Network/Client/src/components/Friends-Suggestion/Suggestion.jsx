import './Suggestions.css';
import axiosInstance from '../../api/axios';
import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { useThemeContext } from '../../context/ThemeContext';
import { useBreadcrumbsContext } from '../../context/BreadcrumbsContext';

const FriendsSuggestions = () => {
    
    const { theme } = useThemeContext();
    const { addBreadcrumb, resetBreadcrumbs } = useBreadcrumbsContext();
    const [suggestedUsers, setSuggestedUsers] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        axiosInstance.get('api/recommendations/suggested-users')
            .then((response) => {
                setSuggestedUsers(response.data.suggestedUsers);
            })
            .catch((error) => {
                console.error('Error fetching suggested users:', error);
            });
    }, []);

    const followUser = (e) => {
        e.target.innerText = "Unfollow";
    };

    const handleProfileClick = (user) => {
        resetBreadcrumbs();
        addBreadcrumb({ href: "/dashboard", label: "Dashboard" });
        navigate('/dashboard/user-profile', { state: { user } });
        addBreadcrumb({ href: "#", label: `${user.username}'s Profile` });
    };   

    return (
        suggestedUsers.length > 0 && <div className='friends-suggestion-container'>
            <h4 className='suggestion-title'>Suggested for you</h4>
            <ul className='friends-suggestion-list'>
                {suggestedUsers.map((user, index) => (
                    <li className='friend-suggestion' key={index}>
                        <div className='suggested-friend-detail'>
                            <button 
                                type='button' 
                                className='view-profile-btn' 
                                onClick={() => handleProfileClick(user)}
                            >
                                <img 
                                    className='profile-picture'
                                    src={`${import.meta.env.VITE_SERVER_SIDE_API_URL}api/get-media/user-media/${user.profilePicture}`}
                                    alt={user.username}
                                />
                            </button>
                            <div className='suggested-person-detail'>
                                <h4 className='username'>{user.username}</h4>
                                <p className='message'>Suggested for you</p>
                            </div>
                        </div>
                        <button type='button' className='follow-btn'>Follow</button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default FriendsSuggestions;