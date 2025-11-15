import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUserProfile } from './UserProfileProvider';
import axiosInstance from '../api/axios';
import { useAlertContext } from './AlertContext';

const AchievementContext = createContext();

const AchievementProvider = ({ children }) => {
    const { userInfo } = useUserProfile();
    const { showAlert } = useAlertContext();

    const [achievements, setAchievements] = useState([]);

    const fetchAchievements = async () => {
        try {
            const response = await axiosInstance.get('api/achievements/');
            if (200 === response.status)
                setAchievements(response.data.achievements);
        } catch (error) {
            showAlert('error', 'Failed to fetch achievements');
        }
    }

    useEffect(() => {
        if (userInfo)
            fetchAchievements();
    }, [userInfo?._id]);

    return (
        <AchievementContext.Provider value={{ achievements }}>
            {children}
        </AchievementContext.Provider>
    );
};

export const useAchievements = () => useContext(AchievementContext);

export default AchievementProvider;