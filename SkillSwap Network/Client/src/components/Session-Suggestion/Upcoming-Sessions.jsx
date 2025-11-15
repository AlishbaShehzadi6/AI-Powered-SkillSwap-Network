import React, { useState, useEffect } from 'react';
import './Upcoming-Sessions.css';
import Image from '../../assets/No-Profile.webp';
import { useThemeContext } from '../../context/ThemeContext';
import truncateTitle from '../../services/Strings';

const UpcomingSessions = () => {
    const { theme } = useThemeContext();
    const [screenWidth, setScreenWidth] = useState(window.innerWidth);

    const formatToDateAndTime = (dateString) => {
        const date = new Date(dateString);
        const options = { day: 'numeric', month: 'short', hour: 'numeric', minute: 'numeric', hour12: true };
        return date.toLocaleString('en-US', options).replace(',', '');
    };

    useEffect(() => {
        const handleResize = () => setScreenWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const upcomingSessions = [
        {
            sessionId: '123abc',
            hostProfile: 'https://example.com/profile.jpg',
            title: 'AI Innovations 2025',
            startTime: '2025-01-06T10:00:00Z',
        },
        {
            sessionId: '789ghi',
            hostProfile: 'https://example.com/profile2.jpg',
            title: 'Sustainability and Tech',
            startTime: '2025-01-06T15:00:00Z',
        },
        {
            sessionId: '456def',
            hostProfile: 'https://example.com/profile3.jpg',
            title: 'Health Tech Advances',
            startTime: '2025-01-07T08:30:00Z',
        },
    ];

    return (
        <div className='sessions-container'>
            <h4 className='suggestion-title'>Upcoming Sessions</h4>
            <ul className='sessions-list'>
                {upcomingSessions.map((session, index) => (
                    <li className='session-item' key={index}>
                        <div className='session-detail'>
                            <img className='profile-picture' src={Image} alt="Host Profile" />
                            <div className='session-info'>
                                <h4
                                    className='session-title'
                                    title={session.title}
                                >
                                    {
                                        screenWidth >= 1150
                                            ? session.title
                                            : truncateTitle(session.title, screenWidth >= 1024 ? 16 : 12) // Adjusted truncation
                                    }
                                </h4>
                                <p className='session-time'>
                                    {formatToDateAndTime(session.startTime)}
                                </p>
                            </div>
                        </div>
                        <span className="material-symbols-outlined" id='info-icon'>
                            info
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default UpcomingSessions;