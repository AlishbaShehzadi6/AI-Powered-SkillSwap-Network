import axiosInstance from "../api/axios.js";
import { useAlertContext } from "./AlertContext.jsx";
import { useSocket } from "./SocketProvider.jsx";
import { useUserProfile } from "./UserProfileProvider.jsx";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

const RecommendationRecommendation = createContext();

const RecommendationProvider = ({ children }) => {
    const { socket } = useSocket();
    const { userInfo } = useUserProfile();
    const { showAlert } = useAlertContext();

    const [suggestedUsers, setSuggestedUsers] = useState([]);
    const [suggestedGroups, setSuggestedGroups] = useState(null);
    const [recommendedPosts, setRecommendedPosts] = useState([]);
    const [suggestedSessions, setSuggestedSessions] = useState(null);
    
    const fetchSuggestedUsers = async () => {
        try {
            const response = await axiosInstance.get('api/recommendations/suggested-users');
            if(response.status === 200)
                setSuggestedUsers(response.data.suggestedUsers);
        } catch (error) {
            const { type, message } = error.response.data;
            showAlert(type, message);
        }
    }
    
    const fetchPosts = async () => {
      try {
        const response = await axiosInstance.get(`api/post`);
        setRecommendedPosts(response.data.posts);
      } catch (error) {
        console.error("Error fetching posts:", error);
      }
    };

    useEffect(() => {
        if (userInfo && suggestedUsers.length === 0)
            fetchSuggestedUsers();
    
        if (userInfo && recommendedPosts.length === 0)
            fetchPosts();

        if (userInfo === null) {
            setSuggestedUsers([]);
            setSuggestedGroups([]);
            setSuggestedSessions([]);
        }
    }, [userInfo]);

    const handleUpdatePostLikes = useCallback(async ({ postId, likes }) => {
        setRecommendedPosts(prevPosts => {
          return prevPosts.map(post => post._id == postId ? { ...post, likes } : post);
        });
    }, [setRecommendedPosts]);
    
    const handleUpdatePostComments = useCallback(async ({ postId, comments }) => {
        setRecommendedPosts(prevPosts => {
          return prevPosts.map(post => post._id == postId ? { ...post, comments } : post);
        });
    }, [setRecommendedPosts]);
      
    const handleUpdatePostShare = useCallback(async ({ postId, sharedBy }) => {
        setRecommendedPosts(prevPosts => {
          return prevPosts.map(post => post._id == postId ? { ...post, sharedBy } : post);
        });
    }, [setRecommendedPosts]);
      
    const handleUpdateRecommendedPosts = useCallback(async ({ post }) => {
        setRecommendedPosts(prevPosts => [post, ...prevPosts]);
    }, [setRecommendedPosts]);

    const handleUpdatePost = useCallback(async ({ post }) => {
      setRecommendedPosts(prevPosts => prevPosts.map(p => {
        return p._id == post._id ? post : p;
      }));
    }, [setRecommendedPosts]);

    const handleDeleteRecommendedPost = async (postId) => {
      setRecommendedPosts(prev => prev.filter(post => post._id != postId));
    }

    useEffect(() => {
      socket.on('update-post', handleUpdatePost);
      socket.on('delete-post', handleDeleteRecommendedPost);
      socket.on('update-post-likes', handleUpdatePostLikes);
      socket.on('update-post-comments', handleUpdatePostComments);
      socket.on('update-post-share', handleUpdatePostShare);
      socket.on('update-followers-recommended-post', handleUpdateRecommendedPosts);
      
      return () => {
        socket.off('update-post', handleUpdatePost);
        socket.off('delete-post', handleDeleteRecommendedPost);
        socket.off('update-post-likes', handleUpdatePostLikes);
        socket.off('update-post-comments', handleUpdatePostComments);
        socket.off('update-post-share', handleUpdatePostShare);
        socket.off('update-followers-recommended-post', handleUpdateRecommendedPosts);
      }
    }, [socket, handleUpdatePost, handleUpdatePostLikes, handleUpdatePostComments, handleUpdatePostShare, handleUpdateRecommendedPosts]);

  return (
    <RecommendationRecommendation.Provider value={{ suggestedUsers, setSuggestedUsers, recommendedPosts, setRecommendedPosts }}>
      {children}
    </RecommendationRecommendation.Provider>
  );
};

export const useRecommendation = () => useContext(RecommendationRecommendation);

export default RecommendationProvider;