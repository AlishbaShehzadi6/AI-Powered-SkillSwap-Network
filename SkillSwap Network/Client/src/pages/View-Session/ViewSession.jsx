import '../View-Post/ViewPost.css';
import axiosInstance from '../../api/axios';
import { useLocation } from 'react-router-dom';
import Modal from '../../components/Custom/Modal';
import React, { useEffect, useState } from 'react';
import Session from '../../components/Session-Section/Session';
import PostShareModel from '../../components/Post-Section/PostShareModel';
import CommentSection from '../../components/Common/Comment-Section/Comment-Section';

const ViewSession = () => {
  const location = useLocation();
  const receivedSession = location.state?.session;

  const [postId, setPostId] = useState(null);
  const [hostId, setHostId] = useState(null);
  const [sharedPost, setSharedPost] = useState(null);
  const [commentsToDisplay, setCommentsToDisplay] = useState([]);
  const [showPostOptionsId, setShowPostOptionsId] = useState(null);
  const [showCommentSection, setShowCommentSection] = useState(false);
  const [showPostShareModel, setShowPostShareModel] = useState(false);

    const openCommentSection = (postId, hostId, comments) => {
      setPostId(postId);
      setHostId(hostId);
      setShowCommentSection(true);
      setCommentsToDisplay(comments);
    }

    const closeCommentSection = () => {
      setPostId(null);
      setHostId(null);
      setCommentsToDisplay([]);
      setShowCommentSection(false);
    }

    const openPostShareModel = (post) => {
      setShowPostShareModel(true);
      setSharedPost(post);
    }
    
    const closePostShareModel = () => {
      document.querySelector('.modal-overlay').classList.remove('show');
      setTimeout(() => {
        setShowPostShareModel(false)
        setSharedPost(null);
      }, 300);
    }

    const handleCommentAdded = (updatedPost) => {
      setSession(updatedPost);
      setCommentsToDisplay(updatedPost.comments);
    };
  
  const [session, setSession] = useState(receivedSession);

  useEffect(() => {
    const fetchPostComments = async () => {
      const response = await axiosInstance.get(`api/session/fetch-session-comments/${session._id}`);

      if (response.status === 200)
        setSession(prev => ({ ...prev, comments: response.data.comments }));
    }

    const hasPopulatedUsers = session.comments?.some(comment => comment.user?.username);
    if (session.comments.length && !hasPopulatedUsers) {
      fetchPostComments();
    }
  }, [session.comments]);

  return (
    <div className='post-view-container'>
      <div className='post-adjustment'>
        <Session 
          session={session}
          showOptions={showPostOptionsId === session?._id}
          setOptionsPostId={setShowPostOptionsId}
          openCommentSection={openCommentSection}
          openPostShareModel={openPostShareModel}
        />
      </div>

      <Modal isOpen={showCommentSection} onClose={closeCommentSection} modalType={"bottomHalf"}>
        <CommentSection 
          post_id={postId}
          authorId={session?.host?._id}
          comments={commentsToDisplay} 
          onCommentAdded={handleCommentAdded}
          commentSectionType={"session"}
        />
      </Modal>

      <Modal isOpen={showPostShareModel} onClose={closePostShareModel} modalType={"bottomHalf"}>
        <PostShareModel postId={sharedPost?._id} post={sharedPost} closePostShareModel={closePostShareModel} />
      </Modal>
    </div>
  )
};

export default ViewSession;