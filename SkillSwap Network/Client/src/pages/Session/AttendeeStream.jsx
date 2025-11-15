import './AttendeeStream.css';
import React, { useEffect, useRef } from 'react';
import { useUserProfile } from '../../context/UserProfileProvider';

const AttendeeStream = ({ user = {}, isCameraOn = false, isMicOn = false, myStream = null }) => {
    const videoRef = useRef(null);
    const { getUserProfile } = useUserProfile();
    const profilePicURL = getUserProfile(user?.username, user?.profilePicture);

    useEffect(() => {
        if (videoRef.current && myStream) {
            videoRef.current.srcObject = myStream;
        }
    }, [myStream, isCameraOn]);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.muted = !isMicOn;
        }
    }, [isMicOn]);

    return (
        <div className="attendee-stream-container">
            {
                !isCameraOn &&
                <img
                    src={profilePicURL}
                    className='attendee-profile'
                    onError={(e) => e.src = profilePicURL}
                    alt={user?.username}
                />
            }
            {
                isCameraOn &&
                <video
                    ref={videoRef}
                    autoPlay
                    muted={!isMicOn}
                    className="attendee-video"
                />
            }
            <span className='attendee-name'>{user?.username}</span>
        </div>
    );
};

export default AttendeeStream;