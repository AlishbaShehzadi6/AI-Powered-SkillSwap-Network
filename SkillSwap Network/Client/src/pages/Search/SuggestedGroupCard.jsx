import './SuggestedGroupCard.css';
import React from 'react';
import Image from '../../assets/JavaScript.webp';

const SuggestedGroupCard = () => {
  return (
    <div className='suggested-group-card'>
        <img 
            src={Image}
        />
        <span className='group-name'>JavaScript Learners Hub</span>
        <p className='group-description'>A group for students to collaborate, share resources, and learn JavaScript together.</p>

        <button type='button' className='join-group-btn'>Join Group</button>
    </div>
  )
}

export default SuggestedGroupCard;