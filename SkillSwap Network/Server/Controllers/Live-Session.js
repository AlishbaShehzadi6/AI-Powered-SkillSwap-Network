const NotificationCollection = require('../Models/Notifications.js');
const mongoose = require("../Configuration/Mongo-Config.js");
const { getSocketId } = require('../Services/OnlineUsers');
const SessionCollection = require("../Models/Session.js");
const { io } = require('../Configuration/Socket.js');
const RoomCollection = require("../Models/Rooms.js");
const { GridFSBucket } = require("mongodb");
const stream = require("stream");

let SessionBucket;
const conn = mongoose.connection;

conn.once("open", () => {
  SessionBucket = new GridFSBucket(conn.db, { bucketName: "session-media" });
});

const acceptAttendeeJoinRequest = async (req, res) => {
    try {
        const {attendeeId, sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });

        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? { ...attendee.toObject(), approvedByHost: true, kickedByHost: false } : attendee;
        });
        session.attendees = updatedAttendees;
        await session.save();
        return res.status(200).json({ type: "success", message: "Attendee request to join session accepted successfully!" });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const makeAttendeeCoHost = async (req, res) => {
    try {
        const {attendeeId, sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });

        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? { ...attendee.toObject(), isCoHost: true } : attendee;
        });
        session.attendees = updatedAttendees;
        await session.save();
        return res.status(200).json({ type: "success" });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const removeAttendeeFromCoHost = async (req, res) => {
    try {
        const {attendeeId, sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });

        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? { ...attendee.toObject(), isCoHost: false } : attendee;
        });
        session.attendees = updatedAttendees;
        await session.save();
        return res.status(200).json({ type: "success", message: "Attendee request to join session accepted successfully!" });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const kickAttendeeFromSession = async (req, res) => {
    try {
        const {roomId, attendeeId, sessionId} = req.params;

        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });

        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? 
            { ...attendee.toObject(), isCoHost: false, kickedByHost: true, approvedByHost: false } : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();

        await RoomCollection.updateOne({ _id: roomId }, { $pull: { participants: attendeeId } });
        return res.status(200).json({ type: "success", message: "Attendee request to join session accepted successfully!" });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const onAttendeeMic = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? { ...attendee.toObject(), isMicOn: true } : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your mic is toggled.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const offAttendeeMic = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? { ...attendee.toObject(), isMicOn: false } : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your mic is toggled.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const onAttendeeCamera = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? 
            { ...attendee.toObject(), isCameraOn: true } 
            : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your camera is toggled.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}
const offAttendeeCamera = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? 
            { ...attendee.toObject(), isCameraOn: false } 
            : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your camera is toggled.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const shareAttendeeScreen = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? 
            { ...attendee.toObject(), isPresenting: true }
            : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your screen is shared with members.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

const closeAttendeeScreen = async (req, res) => {
    try {
        const attendeeId = req.userId;
        const {sessionId} = req.params;
        
        const session = await SessionCollection.findById(sessionId);
        if (!session) return res.status(404).json({ type: "error", message: "Session not found." });
        
        const updatedAttendees = session.attendees.map(attendee => {
            return attendee.user.toString() === attendeeId ? 
            { ...attendee.toObject(), isPresenting: false }
            : attendee;
        });

        session.attendees = updatedAttendees;
        await session.save();
        
        return res.status(200).json({ type: "success", message: `Your shared screen is turned off.` });
    } catch (error) {
        return res.status(500).json({ type: "error", message: "Internal Server Error" });
    }
}

module.exports = { 
    makeAttendeeCoHost, removeAttendeeFromCoHost, 
    acceptAttendeeJoinRequest, kickAttendeeFromSession,
    onAttendeeMic, offAttendeeMic, onAttendeeCamera, offAttendeeCamera, shareAttendeeScreen, closeAttendeeScreen, 
};