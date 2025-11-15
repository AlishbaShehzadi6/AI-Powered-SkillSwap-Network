import "./Live-Session.css";
import Attendee from "./Attendee.jsx";
import peer from "../../services/Peer";
import SessionInfo from "./SessionInfo.jsx";
import axiosInstance from "../../api/axios.js";
import { useNavigate } from "react-router-dom";
import AttendeeStream from "./AttendeeStream.jsx";
import Modal from "../../components/Custom/Modal.jsx";
import Recorder from "../../services/SessionRecorder.js";
import { useSocket } from "../../context/SocketProvider";
import React, { useCallback, useEffect, useState, useRef } from "react";
import { useAlertContext } from "../../context/AlertContext.jsx";
import { useSettingContext } from "../../context/SettingContext";
import { useUserProfile } from '../../context/UserProfileProvider.jsx';
import { useHostContext } from "../../context/Session-Contexts/HostProvider";
import { useAttendeeContext } from "../../context/Session-Contexts/AttendeeProvider.jsx";
import CommentSection from "../../components/Common/Comment-Section/Comment-Section.jsx";

const LiveSession = ({ recentScreen = "/Dashboard" }) => {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { userInfo } = useUserProfile();
  const { showAlert } = useAlertContext();
  
  if (recentScreen === undefined) {
    return (
      <div className="invalid-route">
        <h2>Unauthorized Access</h2>
        <p>You cannot access the live session directly.</p>
        <button onClick={() => navigate(recentScreen)} className="redirect-btn">
          Go to Dashboard
        </button>
      </div>
    );
  }
  
  const { attendeeInfo, currentAttendingSession, setCurrentAttendingSession, currentAttendingRoom, attendeeRemoteSocketIds, attendeeRequestsToJoin } = useAttendeeContext();
  const { isHost, hostInfo, currentHostingSession, setCurrentHostingSession, requestsToJoin, hostedRoom, hostRemoteSocketIds } = useHostContext();

  const getRoomId = () => isHost ? hostedRoom?._id : currentAttendingRoom?._id;
  const getSessionId = () => isHost ? currentHostingSession?._id : currentAttendingSession?._id;

  const {  startWithCameraOff, autoTurnOffCameraOnRecord, muteOnJoin } = useSettingContext();

  const [viewSessionInfo, setViewSessionInfo] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [openCommentSection, setOpenCommentSection] = useState(false);

  const mySharedScreenRef = useRef(null);

  const [myStream, setMyStream] = useState(null);
  const [isMicOn, setIsMicOn] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScreenSharingOn, setIsScreenSharingOn] = useState(false);
  
  const [activeTab, setActiveTab] = useState(null);
  const [headerMsg, setHeaderMsg] = useState("Live Session.");

  const [remoteStream, setRemoteStream] = useState({});

  useEffect(() => {
    console.table(remoteStream);
  }, [remoteStream]);

  useEffect(() => {
    if (isHost) {
      setIsMicOn(hostInfo?.isMicOn);
      setIsCameraOn(hostInfo?.isCameraOn);
    } else if (!isHost) {
      setIsMicOn(attendeeInfo?.isMicOn);
      setIsCameraOn(attendeeInfo?.isCameraOn);
    }
  }, [hostInfo, attendeeInfo]);
  
  useEffect(() => {
    const getInitialStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true,
        });
        setMyStream(stream);
      } catch (error) {
        console.error("Failed to get media:", error);
      }
    };
  
    getInitialStream();
  }, []);

  const handleNegotiation = async (socketId) => {
    const offer = await peer.getOffer(socketId);
    socket.emit('peer-nego-needed', { to: socketId, offer });
  };
  
  const handleTrackEvent = (ev, userId) => {
    const remoteStream = ev.streams?.[0];
    if (remoteStream) {
      setRemoteStream(prev => ({ ...prev, [userId]: remoteStream }));
    } else {
      const newStream = new MediaStream();
      newStream.addTrack(ev.track);
      setRemoteStream(prev => ({ ...prev, [userId]: newStream }));
    }
  }

  function handleICECandidateEvent(e, socketId) {
    if (e.candidate)
      socket.emit("ice-candidate", { to: socketId, candidate: e.candidate});
  }

  useEffect(() => {
    if (!isHost || !myStream) return;
    
    Object.entries(hostRemoteSocketIds).forEach(async ([userId, socketId]) => {
      const isAllowed = currentHostingSession?.attendees?.some(attendee => attendee?.user?._id === userId && attendee?.approvedByHost && attendee?.user?._id !== userInfo?._id);
      
      if (isAllowed) {
        const alreadyConnected = peer.isAlreadyConnected(socketId);

        if (!alreadyConnected) {
          const connection = peer.createPeerConnection(socketId, userId, handleTrackEvent, handleNegotiation, handleICECandidateEvent);
          const offer = await peer.getOffer(socketId);
          socket.emit('call-user', { to: socketId, offer, userId });
          myStream.getTracks().forEach(track => connection.addTrack(track, myStream));
        }
      }
    });
  }, [currentHostingSession?.attendees, myStream, isHost, hostRemoteSocketIds]);
  
  useEffect(() => {
    if (isHost || !myStream) return;

    Object.entries(attendeeRemoteSocketIds).forEach(async ([userId, socketId]) => {

      const isAllowed = currentAttendingSession?.attendees?.some(attendee => attendee?.user?._id === userId && attendee?.approvedByHost && attendee?.user?._id !== userInfo?._id);
      
      if (isAllowed) {
        const alreadyConnected = peer.isAlreadyConnected(socketId);

        if (!alreadyConnected) {
          const connection = peer.createPeerConnection(socketId, userId, handleTrackEvent, handleNegotiation, handleICECandidateEvent);
          const offer = await peer.getOffer(socketId);
          socket.emit('call-user', { to: socketId, offer, userId });
          myStream.getTracks().forEach(track => connection.addTrack(track, myStream));
        }
      }
    });
  }, [currentAttendingSession?.attendees, myStream, isHost, attendeeRemoteSocketIds]);

  const handleIncommingCall = useCallback(async ({ from, offer, userId }) => {
    const connection = peer.createPeerConnection(from, userId, handleTrackEvent, handleNegotiation, handleICECandidateEvent);
    const answer = await peer.getAnswer(from, offer);
    await socket.emit('call-accepted', { to: from, answer });

    let stream;
    if (!myStream) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setMyStream(stream);
    }
    stream.getTracks().forEach(track => connection.addTrack(track, stream));
  }, [socket]);

  const handleCallAccepted = useCallback(({ from, answer }) => {
    peer.setLocalDescription(from, answer);
  }, []); 

  const handleIncommingNegoNeeded = useCallback(async ({ from, offer }) => {
    const answer = await peer.getAnswer(from, offer);
    socket.emit('peer-nego-done', { to: from, answer });
  }, [socket]);

  const handleFinalPeerNegotiation = useCallback(async ({ from, answer }) => {
    await peer.setLocalDescription(from, answer);
  }, [socket]);

  const handleNewIceCandidateMsg = useCallback(async ({ from, candidate }) => {
    const peerConnection = peer.peers[from];
    if (peerConnection) {
      try {
        const cand = new RTCIceCandidate(candidate);
        await peerConnection.addIceCandidate(cand);
      } catch (err) {
        console.error("[ICE ERROR] Failed to add ICE Candidate", err);
      }
    } else {
      console.warn(`[ICE WARNING] Peer connection not found for ${from}`);
    }
  });
  

  useEffect(() => {
    socket.on('incomming-call', handleIncommingCall);
    socket.on('call-accepted', handleCallAccepted);
    socket.on('peer-nego-needed', handleIncommingNegoNeeded);
    socket.on('peer-negotiation-final', handleFinalPeerNegotiation);
    socket.on('ice-candidate', handleNewIceCandidateMsg);
    
    return () => {
      socket.off('incomming-call', handleIncommingCall);
      socket.off('call-accepted', handleCallAccepted);
      socket.off('peer-nego-needed', handleIncommingNegoNeeded);
      socket.off('peer-negotiation-final', handleFinalPeerNegotiation);
      socket.off('ice-candidate', handleNewIceCandidateMsg);
    }
  }, [socket, handleIncommingCall, handleCallAccepted, handleIncommingNegoNeeded, handleFinalPeerNegotiation, handleNewIceCandidateMsg]);

  const handleOpenCommentSection = async () => {
    setOpenCommentSection(true);
    setActiveTab("discussion");
  }
  
  const handleCloseCommentSection = async () => {
    setOpenCommentSection(false);
    setActiveTab(null);
  }

  const handleCommentAdded = (updatedSession) => {
    if (isHost) {
      setCurrentHostingSession(prev => ({...prev, comments: updatedSession.comments}));
    } else {
      setCurrentAttendingSession(prev => ({...prev, comments: updatedSession.comments}));
    }
  };

  const handleViewSessionInfo = async () => {
    setActiveTab("info");
    setViewSessionInfo(true);
  }
  
  const handleCloseSessionInfo = async () => {
    setActiveTab(null);
    setViewSessionInfo(false);
  }

  useEffect(() => {
    const handleBeforeUnload = () => {
      myStream?.getTracks()?.forEach(track => track.stop());
  
      const remoteIds = isHost ? hostRemoteSocketIds : attendeeRemoteSocketIds;
  
      Object.values(remoteIds).forEach(socketId => {
        const peerConnection = peer.peers?.[socketId];
        if (peerConnection) peerConnection.close();
      });
    };
  
    window.addEventListener('beforeunload', handleBeforeUnload);
  
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isHost, hostRemoteSocketIds, attendeeRemoteSocketIds, myStream]);  

  const handleTurnOnMic = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/on-attendee-mic/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isMicOn = true;
        setIsMicOn(true);

        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }

  const handleTurnOffMic = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/off-attendee-mic/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isMicOn = false;
        setIsMicOn(false);

        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }

  const handleTurnOnCamera = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/on-attendee-camera/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isCameraOn = true;
        setIsCameraOn(true);

        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }

  const handleTurnOffCamera = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/off-attendee-camera/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isCameraOn = false;
        setIsCameraOn(false);

        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }
  
  const handleShareScreen = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/share-attendee-screen/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isPresenting = true;
        shareScreen();
        setIsScreenSharingOn(true);
        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }

  const handleTurnOffSharedScreen = async () => {
    try {
      const roomId = getRoomId();
      const sessionId = getSessionId();
      const response = await axiosInstance.patch(`api/session/turn-off-attendee-screen/${sessionId}`);
      
      if (response.status === 200) {
        let attendee = isHost ? hostInfo : attendeeInfo;

        attendee.isPresenting = false;
        setIsScreenSharingOn(false);
        
        socket.emit('notify-attendee-about-update', { roomId, attendee });
      }
    } catch (error) {
      const { type, message } = error.response.data;
      showAlert(type, message);
    }
  }

  const shareScreen = () => {
    navigator.mediaDevices.getDisplayMedia({ cursor: true }).then((stream) => {
      mySharedScreenRef.current = stream;
      const screenTrack = stream.getVideoTracks()[0];
      const originalVideoTrack = myStream.getVideoTracks()[0];
  
      Object.entries(peer.peers).forEach(([socketId, connection]) => {
        const sender = connection.getSenders().find(s => s.track.kind === 'video');
        if (sender) sender.replaceTrack(screenTrack);
        else connection.addTrack(screenTrack, stream);
      });

      screenTrack.onended = () => {
        stopSharing(originalVideoTrack);
      };
    });
  };

  const stopSharing = (originalTrack) => {
    Object.values(peer.peers).forEach(pc => {
      const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
      if (sender) sender.replaceTrack(originalTrack);
    });
  
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
    }
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    Recorder.start(myStream);
  }

  const handleStopRecording = async () => {
    setIsRecording(false);
    Recorder.stop();
    // const videoBlob = await Recorder.finalize();

    // if (!videoBlob || !(videoBlob instanceof Blob)) {
    //   console.error("Recorder did not return a valid Blob.");
    //   return;
    // }

    // const videoURL = URL.createObjectURL(videoBlob);
    // const videoEl = document.getElementById('video');
    // videoEl.src = videoURL;
    // videoEl.controls = true;
    // videoEl.play();
  }

  useEffect(() => {
    const overlay = document.getElementById('screen-shot-prevention');
  
    const handleFocus = () => {
      if (overlay) overlay.style.display = 'none';
    };
  
    const handleBlur = () => {
      if (overlay) overlay.style.display = 'initial';
    };

    const handleKeyDown = (e) => {
      if ((e.key === 'PrintScreen') || (e.ctrlKey && e.key === 'p')) { // Windows screenshot
        e.preventDefault();
        if (overlay) overlay.style.display = 'initial';
      }
    
      // Mac screenshot
      if (e.metaKey) {
        e.preventDefault();
        if (overlay) overlay.style.display = 'initial';
      }

      if (e.shiftKey) {
        e.preventDefault();
        if (overlay) overlay.style.display = 'initial';
      }

      if ((e.metaKey && e.shiftKey && (e.key === '3' || e.key === '4'))) {
        e.preventDefault();
        if (overlay) overlay.style.display = 'initial';
      }
    };

    const handleKeyUp = (e) => {
      if ((e.key === 'PrintScreen') || (e.ctrlKey && e.key === 'p')) { // Windows screenshot
        e.preventDefault();
        if (overlay) overlay.style.display = 'none';
      }
    
      // Mac screenshot
      if (e.key === 'Meta') {
        e.preventDefault();
        if (overlay) overlay.style.display = 'none';
      }
      if (e.key === 'Shift') {
        e.preventDefault();
        if (overlay) overlay.style.display = 'none';
      }
      if ((e.key === 'Meta' && e.key === 'Shift' && (e.key === '3' || e.key === '4'))) {
        e.preventDefault();
        if (overlay) overlay.style.display = 'none';
      }
    };    
    
    const handleHideOverlay = () => {
      if (overlay) overlay.style.display = 'none';
    }

    window.addEventListener('load', handleHideOverlay)
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <div className="session-container">
      <div id="screen-shot-prevention"></div>
      <header className="session-header">
        <button className="back-btn" type="button" onClick={() => navigate(recentScreen)}>
          <span className="material-symbols-outlined back-btn-icon">keyboard_backspace</span>
        </button>
        <h2 className="header-msg">{headerMsg}</h2>

        <button type="button" className="recording-btn" onClick={isRecording ? handleStopRecording : handleStartRecording} style={{background: isRecording ? 'var(--main-color)' : 'var(--secondary-color)'}}>
          {
            isRecording ? 
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" className="bi bi-stop-circle" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16"/>
                <path d="M5 6.5A1.5 1.5 0 0 1 6.5 5h3A1.5 1.5 0 0 1 11 6.5v3A1.5 1.5 0 0 1 9.5 11h-3A1.5 1.5 0 0 1 5 9.5z"/>
              </svg>
            : 
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" className="bi bi-record-circle" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16"/>
                <path d="M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/>
              </svg>
          }
        </button>
        <button type="button" className={`comment-session-btn ${activeTab === "discussion" ? "active-btn" : "inactive-btn"}`} onClick={handleOpenCommentSection}>
          <span className="material-symbols-outlined">chat</span>
        </button>
        <button type="button" className={`session-info-btn ${activeTab === "info" ? "active-btn" : "inactive-btn"}`} onClick={handleViewSessionInfo}>
          <span className="material-symbols-outlined">info</span>
        </button>
      </header>
      
      <main className="session-main">
        <div className="video-section">
          {
            0 !== currentHostingSession?.attendees?.length && currentHostingSession?.attendees
              ?.filter(attendee => attendee.approvedByHost)
              ?.map(attendee => {
                return (
                  <AttendeeStream 
                    user={attendee.user} 
                    isCameraOn={attendee.isCameraOn}
                    isMicOn={attendee.isMicOn}
                    myStream={attendee.user._id === userInfo._id ? isScreenSharingOn ? mySharedScreenRef?.current : myStream : remoteStream[attendee.user._id]}
                  />
                )
            })
          }
          {
            0 !== currentAttendingSession?.attendees?.length && currentAttendingSession?.attendees
              ?.filter(attendee => attendee.approvedByHost)
              ?.map(attendee => {
                return (
                  <AttendeeStream
                    user={attendee.user}
                    isCameraOn={attendee.isCameraOn}
                    isMicOn={attendee.isMicOn}
                    myStream={attendee.user._id === userInfo._id ? myStream : remoteStream[attendee.user._id]}
                  />
                )
            })
          }

          <div className="control-bar">
            {
              isMicOn && 
              <button type="button" onClick={handleTurnOffMic} className={`control-btn active-btn}`}>
                <span className="material-symbols-outlined">mic</span>
              </button>
            }
            {
              !isMicOn && 
              <button type="button" onClick={handleTurnOnMic} className={`control-btn inactive-btn`}>
                <span className="material-symbols-outlined">mic_off</span>
              </button>
            }
            {
              isCameraOn &&
              <button type="button" onClick={handleTurnOffCamera} className={`control-btn active-btn`}>
                <span className="material-symbols-outlined">videocam</span>
              </button>
            }
            {
              !isCameraOn &&
              <button type="button" onClick={handleTurnOnCamera} className={`control-btn inactive-btn`}>
                <span className="material-symbols-outlined">videocam_off</span>
              </button>
            }
            {
              isScreenSharingOn &&
              <button type="button" onClick={handleTurnOffSharedScreen} className={`control-btn active-btn`}>
                <span className="material-symbols-outlined">screen_share</span>
              </button>
            }
            {
              !isScreenSharingOn &&
              <button type="button" onClick={handleShareScreen} className={`control-btn inactive-btn`}>
                <span className="material-symbols-outlined">screen_share</span>
              </button>
            }
            <button className="end-call-btn">
              <span className="material-symbols-outlined">call_end</span>
            </button>
          </div>
        </div>

        <aside className="session-sidebar">
          <h2 className="attendees-container">
            <span>Attendees</span>
            <span className="material-symbols-outlined">group</span>
          </h2>
          
          { // attendees list for host
            0 !== currentHostingSession?.attendees?.length ?
              currentHostingSession?.attendees
                ?.filter(attendee => hostedRoom?.participants.includes(attendee.user._id) && attendee.approvedByHost)
                ?.map(attendee => {
                  return <Attendee key={attendee?.user?._id} attendee={attendee} host={attendee.isHost} />
                })
            :
              <p>No one joined yet.</p>
          }

          { // attendees list for others
            0 !== currentAttendingSession?.attendees?.length ?
              currentAttendingSession?.attendees
                ?.filter(attendee => currentAttendingRoom?.participants?.includes(attendee.user._id) && attendee.approvedByHost)
                ?.map(attendee => {
                  return <Attendee key={attendee?.user?._id} attendee={attendee} host={false} />
                })
            :
              <p>No one joined yet.</p>
          }

          {
            requestsToJoin && 
            <h3 className="request-to-join-container">
                <span>Requests to join</span>
                <span no-of-requests={requestsToJoin?.length || 0} className="material-symbols-outlined request-icon">notification_add</span>
            </h3>
          }
          {
            requestsToJoin && requestsToJoin?.map((user, index) => (
              <Attendee attendee={user} host={false} />
            ))
          }

          {
            attendeeRequestsToJoin && 
            <h3 className="request-to-join-container">
                <span>Requests to join</span>
                <span no-of-requests={attendeeRequestsToJoin?.length || 0} className="material-symbols-outlined request-icon">notification_add</span>
            </h3>
          }
          {
            attendeeRequestsToJoin && attendeeRequestsToJoin?.map((user, index) => (
              <Attendee attendee={user} host={false} />
            ))
          }
        </aside>
      </main>

      <Modal isOpen={openCommentSection} onClose={handleCloseCommentSection} modalType={"bottomHalf"}>
        <CommentSection 
          post_id={currentHostingSession?._id || currentAttendingSession?._id}
          authorId={currentHostingSession?.host?._id || currentAttendingSession?.host?._id}
          comments={currentHostingSession?.comments || currentAttendingSession?.comments}
          onCommentAdded={handleCommentAdded}
          commentSectionType={"session"}
        />
      </Modal>
      
      <Modal isOpen={viewSessionInfo} onClose={handleCloseSessionInfo} modalType={"center"}>
        <SessionInfo session={isHost ? currentHostingSession : currentAttendingSession} />
      </Modal>
    </div>
  );
};

export default LiveSession;