import './GroupChatInfo.css';
import Modal from '../../Custom/Modal.jsx';
import React, { useEffect, useState } from 'react';
import { useChat } from '../../../context/ChatProvider';

const GroupChatInfo = ({ showChatInfo, setShowChatInfo }) => {
  const { selectedGroupChat, clearChat, deleteChat } = useChat();
  const [nickname, setNickname] = useState("");
  const [showParticipantOptions, setShowParticipantOptions] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  
  useEffect(() => {
    if(showChatInfo)
      setIsEditing(false);
  }, [showChatInfo]);


  useEffect(() => {
    if (Object.keys(showParticipantOptions).length && selectedGroupChat?.nicknames &&
      selectedGroupChat.nicknames[showParticipantOptions._id]
    ) {
      setNickname(selectedGroupChat.nicknames[showParticipantOptions._id]);
    } else
      setNickname("");
  }, [showParticipantOptions]);
  

  const handleShowOptions = async (participant) => {
    setShowParticipantOptions({ _id: participant._id, username: participant.username });
  }

  const handleSaveChatInfo = async () => {

  }

  return (

    <div className={`chat-person-info ${showChatInfo === true? "open" : ""}`}>
      <header>
        <button onClick={() => setShowChatInfo(false)}>
          <span className='material-symbols-outlined'>arrow_back_ios</span>
        </button>
        <h2>Group Info</h2>
        {
          !isEditing && <button className='edit-btn' onClick={() => setIsEditing(true)}>Edit</button>
        }
        {
          isEditing && <button className='edit-btn' onClick={() => handleSaveChatInfo()}>Save</button>
        }
      </header>
        <img
          className='contact-profile' 
          src={`${import.meta.env.VITE_SERVER_SIDE_API_URL}api/get-media/group-chat-media/${selectedGroupChat?.profile}`}
          alt='User Profile'
        />
        <h2 style={{alignSelf: 'center'}}>{`${selectedGroupChat?.name}`}</h2>
        <p style={{alignSelf: 'center'}}>{`Group - ${selectedGroupChat?.participants.length} members`}</p>
        <p style={{alignSelf: 'center'}}>{`${selectedGroupChat?.description}`}</p>

        <h3 style={{marginTop: '10px'}}>Participants</h3>
        <div className='group-members'>
          {
            selectedGroupChat?.participants.map(member => (
              <div className="group-participant-container" key={member._id}>
                <img
                  src={`${import.meta.env.VITE_SERVER_SIDE_API_URL}api/get-media/user-media/${member?.profilePicture}`}
                />
                <span
                  className={selectedGroupChat?.admin?._id === member._id? "participant-name admin" : "participant-name"}
                >
                  {member.username}
                </span>
                {
                  selectedGroupChat?.admin?._id === member._id && (
                    <span className="admin-tag">(Admin)</span>
                  )
                }
                <button type="button" className="action-btn" onClick={() => handleShowOptions(member)}>...</button>
              </div>
            ))
          }
        </div>

        <div className='button-groups'>
          <button className='clear-chat-btn' onClick={() => clearChat(selectedGroupChat?._id)}>Clear Chat</button>
          <button className='delete-chat-btn' onClick={() => deleteChat(selectedGroupChat?._id)}>Delete Chat</button>
        </div>

        <Modal
          title={`Set ${showParticipantOptions?.username}'s nickname`}
          isOpen={!!showParticipantOptions._id}
          modalType="center"
        />
    </div>
  );
};

export default GroupChatInfo;