import axiosInstance from "../../api/axios";
import { useSocket } from "../SocketProvider";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useUserProfile } from "../UserProfileProvider";
import { useNavigate } from "react-router-dom";

export const AttendeeContext = createContext();

const AttendeeProvider = ({ children }) => {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { userInfo } = useUserProfile();

  const [attendeeInfo, setAttendeeInfo] = useState(null);

  const [currentAttendingRoom, setCurrentAttendingRoom] = useState(() => {
    try {
      const savedRoom = localStorage.getItem('currentAttendingRoom');
      return savedRoom ? JSON.parse(savedRoom) : null;
    } catch (error) {
      return null;
    }
  });

  const [currentAttendingSession, setCurrentAttendingSession] = useState(() => {
    try {
      const savedSession = localStorage.getItem('currentAttendingSession');
      return savedSession ? JSON.parse(savedSession) : null;
    } catch (error) {
      return null;
    }
  });

  useEffect(() => { console.log(currentAttendingSession)}, [currentAttendingSession]);

  const [attendeeRequestsToJoin, setRequestsToJoin] = useState(null);
  const [attendeeRemoteSocketIds, setAttendeeRemoteSocketIds] = useState({});

  useEffect(() => {
    const controller = new AbortController();
  
    const fetchHostedSession = async () => {
      if (!currentAttendingRoom) return;

      try {
        const response = await axiosInstance.get(`api/session/${currentAttendingRoom?.session}`,
          { signal: controller.signal }
        );

        const { session } = response.data;
        setCurrentAttendingSession(session);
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
  }, [currentAttendingRoom?._id]);

  useEffect(() => {
    if (currentAttendingSession && userInfo) {
      const myInfo = currentAttendingSession?.attendees?.find(a => a?.user?._id === userInfo?._id);
      setAttendeeInfo(myInfo);
    }
  }, [currentAttendingSession?.attendees]);

  useEffect(() => {
    if (userInfo?._id && currentAttendingRoom?._id) {
      socket.emit('join-socket-room', { roomId: currentAttendingRoom?._id, userId: userInfo?._id });
    }
  }, [userInfo?._id, currentAttendingRoom?._id]);

  useEffect(() => {
    if (0 !== currentAttendingSession?.attendees?.length) {
      const requestedToJoin = currentAttendingSession?.attendees?.filter(user => !user.approvedByHost)
      setRequestsToJoin(requestedToJoin);
    }
  }, [currentAttendingSession?.attendees]);

  useEffect(() => {
    if (userInfo === null) {
      setCurrentAttendingRoom(null);
      setCurrentAttendingSession(null);
      localStorage.clear();
    }
  }, [userInfo]);

  useEffect(() => {
    if (currentAttendingRoom)
      localStorage.setItem('currentAttendingRoom', JSON.stringify(currentAttendingRoom));
  }, [currentAttendingRoom]);

  useEffect(() => {
    if (currentAttendingSession)
      localStorage.setItem('currentAttendingSession', JSON.stringify(currentAttendingSession));
  }, [currentAttendingSession]);
  
  const attendSession = async (sessionId) => {
    try {
      localStorage.removeItem('currentAttendingRoom');
      localStorage.removeItem('currentAttendingSession');
      const response = await axiosInstance.put(`api/room/join-room/${sessionId}`);
      if (response.status === 200) {
        const { room, session } = response.data;
        await socket.emit('join-socket-room', { roomId: room._id });
        socket.emit('send-updates-to-room', { room, session });
        const isAlreadyJoined = session.attendees.find(a => a.user._id === userInfo?._id)
        if (isAlreadyJoined.approvedByHost) {
          navigate(`/dashboard/live-session/${room?._id}`);
        } else 
          navigate(`/dashboard/waiting-screen`);
      }
    } catch (error) {
      console.log(error)
    }
  }

  const handleAddParticipant = useCallback(async ({ room, session }) => {
    const attendee = session?.attendees?.find(a => a?.user?._id === userInfo?._id);
    if (session?.host?._id !== userInfo?._id) {
      setAttendeeInfo(attendee);
      setCurrentAttendingRoom(room);
      setCurrentAttendingSession(session);
    }
  }, [socket]);

  const handleNavigateToLiveSession = useCallback(async ({ roomId }) => {
    navigate(`/dashboard/live-session/${roomId}`);
  }, [socket]);

  const handleMapRemoteSocketId = useCallback(({ userId, socketId}) => {
    if (userInfo?._id !== currentAttendingSession?.host?._id) {
      if (userId) {
        setAttendeeRemoteSocketIds((prevState) => ({ ...prevState, [userId]: socketId }));
        socket.emit('update-joined-attendee-socket-id-map', { to: socketId, userId: userInfo?._id });
      }
    }
  }, [socket]);

  const handleUpdateMapRemoteSocketId = useCallback(({ userId, socketId }) => {
    if (userInfo?._id !== currentAttendingSession?.host?._id) {
      setAttendeeRemoteSocketIds((prevState) => ({ ...prevState, [userId]: socketId }));
    }
  }, [socket]);

  const handleUpdateAttendee = useCallback(({ attendee }) => {
    if (userInfo?._id !== currentAttendingSession?.host?._id && currentAttendingSession !== null) {

      const updatedAttendees = currentAttendingSession?.attendees?.map(user => {
        return user._id === attendee._id ? attendee : user;
      })

      setCurrentAttendingSession(prev => ({ ...prev, attendees: updatedAttendees }));
    }
  }, [socket]);

  const handleUpdateAttendeeInfo = (attendee) => {
    setAttendeeInfo(prev => ({ ...prev, ...attendee}));
  }

  useEffect(() => {
    socket.on('joined-user', handleAddParticipant);
    socket.on('update-attendee-socket-id-map', handleUpdateMapRemoteSocketId);
    socket.on('update-attendees-socket-id-map', handleMapRemoteSocketId);
    socket.on('navigate-attendee-to-live-session', handleNavigateToLiveSession);
    socket.on('update-attendee', handleUpdateAttendee);
    
    return () => {
      socket.off('update-attendee', handleUpdateAttendee);
      socket.off('joined-user', handleAddParticipant);
      socket.off('update-attendee-socket-id-map', handleUpdateMapRemoteSocketId);
      socket.off('update-attendees-socket-id-map', handleMapRemoteSocketId);
      socket.off('navigate-attendee-to-live-session', handleNavigateToLiveSession);
    }
  }, [socket, handleUpdateAttendee, handleAddParticipant, handleUpdateMapRemoteSocketId, handleMapRemoteSocketId, handleNavigateToLiveSession]);

  return (
    <AttendeeContext.Provider value={{ attendeeInfo, handleUpdateAttendeeInfo, currentAttendingSession, setCurrentAttendingSession, attendSession, currentAttendingRoom, attendeeRemoteSocketIds, attendeeRequestsToJoin }}>
      {children}
    </AttendeeContext.Provider>
  );
};

export const useAttendeeContext = () =>  useContext(AttendeeContext);
export default AttendeeProvider;