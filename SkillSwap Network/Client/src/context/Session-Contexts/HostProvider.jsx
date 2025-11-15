import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axiosInstance from "../../api/axios";
import { useSocket } from "../SocketProvider";
import { useUserProfile } from "../UserProfileProvider";

export const HostContext = createContext();

const HostProvider = ({ children }) => {
  const { socket } = useSocket();
  const { userInfo } = useUserProfile();

  const [hostInfo, setHostInfo] = useState(null);
  const [hostedRoom, setHostedRoom] = useState(() => {
    try {
      const savedRoom = localStorage.getItem('hostedRoom');
      return savedRoom ? JSON.parse(savedRoom) : null;
    } catch (error) {
      return null;
    }
  });

  const [currentHostingSession, setCurrentHostingSession] = useState(() => {
    try {
      const savedSession = localStorage.getItem('currentHostingSession');
      return savedSession ? JSON.parse(savedSession) : null;
    } catch (error) {
      return null;
    }
  });

  const [isHost, setIsHost] = useState(false);
  const [requestsToJoin, setRequestsToJoin] = useState(null);
  const [hostRemoteSocketIds, setHostRemoteSocketIds] = useState({});

  useEffect(() => { console.log(currentHostingSession)}, [currentHostingSession]);

  useEffect(() => {
    if (currentHostingSession?.attendees && userInfo) {
      const myInfo = currentHostingSession?.attendees?.find(a => a?.user?._id === userInfo?._id);
      setHostInfo(myInfo);
    }
  }, [currentHostingSession?.attendees]);

  useEffect(() => {
    if (userInfo?._id && hostedRoom?._id) {
      socket.emit('join-socket-room', { roomId: hostedRoom?._id, userId: userInfo?._id });
    }
  }, [userInfo?._id, hostedRoom?._id]);
  
  useEffect(() => {
    if (hostedRoom?._id) {
      setIsHost(hostedRoom?.host === userInfo?._id);
    }
  }, [hostedRoom?._id]);

  useEffect(() => {
    if (userInfo === null) {
      setHostedRoom(null);
      setRequestsToJoin(null);
      setCurrentHostingSession(null);
    }
  }, [userInfo]);

  useEffect(() => {
    if (hostedRoom)
      localStorage.setItem('hostedRoom', JSON.stringify(hostedRoom));
  }, [hostedRoom]);

  useEffect(() => {
    if (currentHostingSession)
      localStorage.setItem('currentHostingSession', JSON.stringify(currentHostingSession));
  }, [currentHostingSession]);

  const endRoom = () => {
    setHostedRoom(null);
    setRequestsToJoin(null);
    setCurrentHostingSession(null);
    localStorage.clear();
  }

  const startRoom = (room) => {
    localStorage.removeItem('hostedRoom');
    localStorage.removeItem('currentHostingSession');
    setHostedRoom(room);
  }

  useEffect(() => {
    const controller = new AbortController();
  
    const fetchHostedSession = async () => {
      if (!hostedRoom) return;

      try {
        const response = await axiosInstance.get(`api/session/${hostedRoom?.session}`,
          { signal: controller.signal }
        );

        const { session } = response.data;
        setCurrentHostingSession(session);
      } catch (error) {
        if (error.name === 'CanceledError') {
          console.log('Request canceled');
        } else {
          const { type, message } = error.response?.data || {};
          showAlert(type || 'error', message || 'Something went wrong');
        }
      }
    };
  
    fetchHostedSession();

    return () => controller.abort();
  }, [hostedRoom?._id]);

  useEffect(() => {
    if (0 !== currentHostingSession?.attendees?.length) {
      const requestedToJoin = currentHostingSession?.attendees?.filter(user => !user.approvedByHost)
      setRequestsToJoin(requestedToJoin);
    }
  }, [currentHostingSession?.attendees]);
  
  const acceptJoinRequest = async (attendeeId) => {
    try {
      const sessionId = currentHostingSession._id;
      const response = await axiosInstance.patch(`api/session/accept-join-request/${sessionId}/${attendeeId}`);
      if (response.status === 200) {
        const updatedAttendees = currentHostingSession.attendees.map(attendee => {
          return attendee.user._id === attendeeId ? { ...attendee, approvedByHost: true } : attendee;
        })
        const updatedSession = {...currentHostingSession, attendees: updatedAttendees};
        setCurrentHostingSession(updatedSession);

        socket.emit('send-updates-to-room', { session: updatedSession, room: hostedRoom });
        socket.emit('user-joining-request-accepted', { to: attendeeId, room: hostedRoom._id });
      }
    } catch (error) {
      
    }
  }

  const handleAddParticipant = useCallback(async ({ room, session }) => {
    if (session?.host?._id === userInfo?._id) {
      setHostedRoom(room);
      setCurrentHostingSession(session);
    }
  }, [socket]);

  const handleMapRemoteSocketId = useCallback(({ userId, socketId }) => {
    if (userInfo?._id === currentHostingSession?.host?._id) {
      if (userId) {
        setHostRemoteSocketIds((prevState) => ({ ...prevState, [userId]: socketId }));
        socket.emit('update-joined-attendee-socket-id-map', { to: socketId, userId: userInfo?._id });
      }
    }
  }, [socket]);
  
  const handleUpdateMapRemoteSocketId = useCallback(({ userId, socketId }) => {
    if (userInfo?._id === currentHostingSession?.host?._id && currentHostingSession !== null) {
      setHostRemoteSocketIds((prevState) => ({ ...prevState, [userId]: socketId }));
    }
  }, [socket]);

  const handleUpdateAttendee = useCallback(({ attendee }) => {
    if (userInfo?._id === currentHostingSession?.host?._id && currentHostingSession !== null) {
      const updatedAttendees = currentHostingSession?.attendees?.map(user => {
        return user._id === attendee._id ? attendee : user;
      })
      setCurrentHostingSession(prev => ({ ...prev, attendees: updatedAttendees }));
    }
  }, [socket]);

  const handleUpdateHostInfo = (host) => {
    setHostInfo(prev => ({ ...prev, ...host}));
  }

  useEffect(() => {
    socket.on('joined-user', handleAddParticipant);
    socket.on('update-attendee', handleUpdateAttendee);
    socket.on('update-attendee-socket-id-map', handleUpdateMapRemoteSocketId);
    socket.on('update-attendees-socket-id-map', handleMapRemoteSocketId);
    
    return () => {
      socket.off('joined-user', handleAddParticipant);
      socket.off('update-attendee', handleUpdateAttendee);
      socket.off('update-attendee-socket-id-map', handleUpdateMapRemoteSocketId);
      socket.off('update-attendees-socket-id-map', handleMapRemoteSocketId);
    }
  }, [socket, handleAddParticipant]);

  return (
    <HostContext.Provider value={{ isHost, hostInfo, handleUpdateHostInfo, currentHostingSession, setCurrentHostingSession, requestsToJoin, acceptJoinRequest, hostRemoteSocketIds, hostedRoom, startRoom, endRoom }}>
      {children}
    </HostContext.Provider>
  );
};

export const useHostContext = () => {
  return useContext(HostContext);
};

export default HostProvider;