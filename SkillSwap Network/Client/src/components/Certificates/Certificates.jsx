import './Certificates.css';
import React, { useState, useRef } from 'react';
import axiosInstance from '../../api/axios';
import { useAlertContext } from '../../context/AlertContext';
import { useUserProfile } from '../../context/UserProfileProvider.jsx';


const Certificates = ({ userInfo, editingRights = false }) => {
    const { showAlert } = useAlertContext();
    const { setUserInfo } = useUserProfile();

    const fileInputRef = useRef(null);
    const [isEditing, setIsEditing] = useState(false);

    const [deletedCertificates, setDeletedCertificates] = useState([]);
    const [newCertificates, setNewCertificates] = useState([]);

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length + newCertificates.length > 10) {
            alert("You can only upload up to 10 certificates.");
            return;
        }
        setNewCertificates([...newCertificates, ...files]);
    };

    const handleAttachClick = () => {
        fileInputRef.current.click();
    };

    const handleResetChanges = () => {
        setIsEditing(false);
        setNewCertificates([]);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (newCertificates.length === 0) {
            showAlert("info", "No new certificates to upload.");
            setIsEditing(false);
            return;
        }

        setIsEditing(false);
        const formData = new FormData();
        newCertificates.forEach((file) => formData.append('certificates', file));

        try {
            const response = await axiosInstance.patch('api/user-profile/update-user-certificates', formData);

            if (response.status === 200) {
                const { type, message, user } = response.data;
                showAlert(type, message);
                setUserInfo(user);
                setNewCertificates([]);
            }
        } catch (error) {
            showAlert("error", "Failed to upload certificates. Please try again.");
        }
    };


    return (
        <div>
            <div className='certificates'>
                {userInfo?.certificates?.length > 0 || newCertificates.length > 0 ? (
                    <>
                        {userInfo?.certificates?.map((cert, index) => (
                            <article key={index} className="certificate-item">
                                <img src={`${import.meta.env.VITE_SERVER_SIDE_API_URL}api/get-media/user-media/${cert}`} alt={`Certificate ${index + 1}`} className="certificate-preview" />
                            </article>
                        ))}
                        {newCertificates.length > 0 && newCertificates?.map((cert, index) => (
                            <article key={index} className="certificate-item">
                                <img src={URL.createObjectURL(cert)} alt={`Certificate ${index + 1}`} className="certificate-preview" />
                            </article>
                        ))}
                    </>
                ) : (
                    <p className="no-certificates">No certificates to display.</p>
                )}
            </div>

            {editingRights && (
                <form onSubmit={handleSave} className="button-container">
                    {!isEditing ? (
                        <button onClick={() => setIsEditing(true)} className="edit-btn">Manage Certificates</button>
                    ) : (
                        <>
                            <input 
                                type="file"
                                accept="image/*,application/pdf" 
                                onChange={handleFileChange}
                                multiple
                                ref={fileInputRef}
                                disabled={newCertificates.length >= 10}
                                hidden
                            />
                            <button type='button' className='attach-file-btn' onClick={handleAttachClick}>
                                <span className='material-symbols-outlined'>attach_file</span>
                            </button>
                            <button onClick={handleResetChanges} className="edit-btn">Discard Changes</button>
                            <button type='submit' className="save-btn">Save Changes</button>
                        </>
                    )}
                </form>
            )}
        </div>
    );
};

export default Certificates;
