import './Search.css';
import axiosInstance from '../../api/axios';
import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import SkillList from '../../components/SkillList/SkillList';
import { useAlertContext } from '../../context/AlertContext';
import { useSettingContext } from '../../context/SettingContext.jsx';
import { useUserProfile } from '../../context/UserProfileProvider.jsx';
import { useBreadcrumbsContext } from '../../context/BreadcrumbsContext';
import { useRecommendation } from '../../context/RecommendationProvider.jsx';
import UserCard from '../../components/Profile-Module/User-Card/User-Card.jsx';
import SuggestedGroupCard from './SuggestedGroupCard.jsx';

const Search = () => {
    const { showAlert } = useAlertContext();
    const { changeActiveLink } = useSettingContext();
    const { userInfo, setUserInfo } = useUserProfile();
    const { suggestedUsers } = useRecommendation();
    const { addBreadcrumb, resetBreadcrumbs } = useBreadcrumbsContext();
    
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    
    
    useEffect(() => changeActiveLink('Search'), []);

    const handleProfileClick = (user) => {
        resetBreadcrumbs();
        addBreadcrumb({ href: "/dashboard/search", label: "Search" });
        navigate('/dashboard/user-profile', { state: { user } });
        addBreadcrumb({ href: "#", label: `${user.username}'s Profile` });
    };

    return (
        <div className='search-screen'>
            <header className='search-header'>
                <select className='search-type'>
                    <option disabled value='none'>Search Type</option>
                    <option value='students'>Students</option>
                    <option value='groups'>Groups</option>
                    <option value='sessions'>Sessions</option>
                </select>
                <input
                    type='text'
                    value={searchQuery}
                    placeholder='Search...'
                    className='searchbar'
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button className='search-btn'>
                    <span className='material-symbols-outlined'>search</span>
                </button>
            </header>

            <h2 className='suggested-legend'>Suggested Users</h2>
            <div className='suggested-users'>
                {suggestedUsers.length > 0 ? (
                    suggestedUsers.map(user => <UserCard user={user} redirectToProfile={handleProfileClick} key={user._id} />)
                ) : (
                    <p className="no-results">No suggested users found.</p>
                )}
            </div>
            <h2 className='suggested-legend'>Suggested Groups</h2>
            <div className='suggested-users'>
                {suggestedUsers.length > 0 ? (
                    [1, 2, 3].map(user => <SuggestedGroupCard />)
                ) : (
                    <p className="no-results">No suggested users found.</p>
                )}
            </div>
        </div>
    );
};

export default Search;