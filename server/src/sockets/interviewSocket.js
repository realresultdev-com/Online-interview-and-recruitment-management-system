const logger = require('../config/logger');
const { Interview, InterviewParticipant, Application, Job } = require('../models');

// Tracks active socket participants per roomToken: Map<roomToken, Map<socketId, userMeta>>
const activeRooms = new Map();

function getRoomUsers(roomToken) {
  const map = activeRooms.get(roomToken);
  if (!map) return [];
  return Array.from(map.values());
}

function setupInterviewSocket(io) {
  const nsp = io.of('/interview');

  nsp.on('connection', (socket) => {
    const user = socket.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.on('room:join', async ({ roomToken }, ack) => {
      try {
        const interview = await Interview.findOne({
          where: { room_token: roomToken },
          include: [
            { model: InterviewParticipant, as: 'participants' },
            { model: Application, as: 'application', include: [{ model: Job, as: 'job' }] },
          ],
        });

        if (!interview) {
          if (ack) ack({ ok: false, error: 'Interview room not found' });
          return;
        }

        const participant = interview.participants.find((p) => p.user_id === user.id);
        const isCompanyRecruiter =
          user.role === 'recruiter' && interview.application?.job?.company_id === user.company_id;

        if (!participant && !isCompanyRecruiter && user.role !== 'admin') {
          if (ack) ack({ ok: false, error: 'Unauthorized for this interview room' });
          return;
        }

        if (participant) {
          await participant.update({ joined_at: participant.joined_at || new Date() });
        }

        socket.join(roomToken);
        socket.data.roomToken = roomToken;
        socket.data.interviewId = interview.id;

        if (!activeRooms.has(roomToken)) {
          activeRooms.set(roomToken, new Map());
        }

        const userMeta = {
          socketId: socket.id,
          userId: user.id,
          name: `${user.first_name} ${user.last_name}`,
          role: user.role,
        };

        const existingUsers = getRoomUsers(roomToken).filter((u) => u.socketId !== socket.id);
        activeRooms.get(roomToken).set(socket.id, userMeta);

        socket.to(roomToken).emit('room:user-joined', userMeta);
        nsp.to(roomToken).emit('room:participants', getRoomUsers(roomToken));

        if (ack) {
          ack({
            ok: true,
            peers: existingUsers,
            sharedCode: interview.shared_code || '',
            codeLanguage: interview.code_language || 'javascript',
          });
        }
      } catch (err) {
        logger.error('Socket room:join error', { error: err.message });
        if (ack) ack({ ok: false, error: 'Failed to join room' });
      }
    });

    // WebRTC signaling relay (simple-peer offer/answer/ICE)
    socket.on('webrtc:signal', ({ targetSocketId, signal }) => {
      if (!targetSocketId || !signal) return;
      nsp.to(targetSocketId).emit('webrtc:signal', {
        fromSocketId: socket.id,
        fromUser: {
          userId: user.id,
          name: `${user.first_name} ${user.last_name}`,
          role: user.role,
        },
        signal,
      });
    });

    // Real-time chat
    socket.on('chat:message', ({ roomToken, text }) => {
      if (!roomToken || !text || !String(text).trim()) return;
      const msg = {
        id: `${Date.now()}-${socket.id.slice(0, 6)}`,
        userId: user.id,
        senderName: `${user.first_name} ${user.last_name}`,
        senderRole: user.role,
        text: String(text).slice(0, 2000),
        timestamp: new Date().toISOString(),
      };
      nsp.to(roomToken).emit('chat:message', msg);
    });

    // Real-time shared Monaco code synchronization
    socket.on('code:change', async ({ roomToken, code }) => {
      if (!roomToken || typeof code !== 'string') return;
      socket.to(roomToken).emit('code:change', { code, updatedBy: user.id });
      if (socket.data.interviewId) {
        Interview.update({ shared_code: code }, { where: { id: socket.data.interviewId } }).catch(() => {});
      }
    });

    socket.on('code:language', async ({ roomToken, language }) => {
      if (!roomToken || !language) return;
      socket.to(roomToken).emit('code:language', { language, updatedBy: user.id });
      if (socket.data.interviewId) {
        Interview.update({ code_language: language }, { where: { id: socket.data.interviewId } }).catch(() => {});
      }
    });

    socket.on('code:output', ({ roomToken, output }) => {
      if (!roomToken) return;
      nsp.to(roomToken).emit('code:output', { output, executedBy: `${user.first_name} ${user.last_name}` });
    });

    const handleLeave = async () => {
      const roomToken = socket.data.roomToken;
      if (!roomToken) return;
      const roomMap = activeRooms.get(roomToken);
      if (roomMap) {
        roomMap.delete(socket.id);
        if (roomMap.size === 0) {
          activeRooms.delete(roomToken);
        }
      }
      if (socket.data.interviewId) {
        InterviewParticipant.update(
          { left_at: new Date() },
          { where: { interview_id: socket.data.interviewId, user_id: user.id } }
        ).catch(() => {});
      }
      socket.to(roomToken).emit('room:user-left', { socketId: socket.id, userId: user.id });
      nsp.to(roomToken).emit('room:participants', getRoomUsers(roomToken));
    };

    socket.on('room:leave', handleLeave);
    socket.on('disconnect', handleLeave);
  });
}

module.exports = setupInterviewSocket;
