import './ViewPost.css';
import axiosInstance from '../../api/axios';
import { useLocation } from 'react-router-dom';
import Modal from '../../components/Custom/Modal';
import React, { useEffect, useState } from 'react';
import Post from '../../components/Post-Section/Post';
import UpdatePostForm from '../../components/Forms/UpdatePostForm';
import PostShareModel from '../../components/Post-Section/PostShareModel';
import CommentSection from '../../components/Common/Comment-Section/Comment-Section';

const ViewPost = () => {
  const location = useLocation();
  const receivedPost = location.state?.post;

  const [postId, setPostId] = useState(null);
  const [sharedPost, setSharedPost] = useState(null);
  const [postToUpdate, setPostToUpdate] = useState(null);

  const [commentsToDisplay, setCommentsToDisplay] = useState([]);
  const [showPostOptionsId, setShowPostOptionsId] = useState(null);
  const [showPostShareModel, setShowPostShareModel] = useState(false);
  const [showCommentSection, setShowCommentSection] = useState(false);
  const [showUpdatePostForm, setShowUpdatePostForm] = useState(false);

    const openCommentSection = (postId, _, comments) => {
      setPostId(postId);
      setShowCommentSection(true);
      setCommentsToDisplay(comments);
    }

    const closeCommentSection = () => {
      setPostId(null);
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

    const closeUpdatePostForm = () => {
      document.querySelector('.modal-overlay').classList.remove('show');
      setTimeout(() => {
        setShowUpdatePostForm(false);
        setPostToUpdate(null);
      }, 300);
    }

    const handleCommentAdded = (updatedPost) => {
      setPost(updatedPost);
      setCommentsToDisplay(updatedPost.comments);
    };
  
  const [post, setPost] = useState(receivedPost);

  useEffect(() => {
    const fetchPostComments = async () => {
      const response = await axiosInstance.get(`api/post/fetch-post-comments/${post._id}`);
      console.log(response.data)
      if (response.status === 200)
        setPost(prev => ({ ...prev, comments: response.data.comments }));
    }

    const hasPopulatedUsers = post.comments?.some(comment => comment.user?.username);
    if (post.comments.length && !hasPopulatedUsers) {
      fetchPostComments();
    }
  }, [post.comments]);

  return (
    <div className='post-view-container'>
      <div className='post-adjustment'>
        <Post 
          post={post}
          setPostToUpdate={setPostToUpdate}
          setOptionsPostId={setShowPostOptionsId}
          openCommentSection={openCommentSection}
          openPostShareModel={openPostShareModel}
          showOptions={showPostOptionsId === post?._id}
          setShowUpdatePostForm={setShowUpdatePostForm}
        />
      </div>

      <Modal isOpen={showCommentSection} onClose={closeCommentSection} modalType={"bottomHalf"}>
        <CommentSection 
          post_id={postId} 
          authorId={post?.user?._id}
          comments={commentsToDisplay} 
          onCommentAdded={handleCommentAdded}
          commentSectionType={"post"}
        />
      </Modal>

      <Modal isOpen={showPostShareModel} onClose={closePostShareModel} modalType={"bottomHalf"}>
        <PostShareModel postId={sharedPost?._id} post={sharedPost} closePostShareModel={closePostShareModel} />
      </Modal>

      <Modal isOpen={showUpdatePostForm} onClose={closeUpdatePostForm} modalType={"center"}>
        <UpdatePostForm post={postToUpdate} closeUpdatePostForm={closeUpdatePostForm} />
      </Modal>
    </div>
  )
};

export default ViewPost;