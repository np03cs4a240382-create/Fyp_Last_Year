import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer | null = null;

export function initSocket(httpServer: HttpServer, corsOrigin: string): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: { origin: corsOrigin, methods: ['GET', 'POST', 'PATCH'] },
  });

  io.on('connection', (socket) => {
    socket.on('report:join', (reportId: string) => {
      if (typeof reportId === 'string' && reportId.trim()) {
        socket.join(`report:${reportId}`);
      }
    });

    socket.on('report:leave', (reportId: string) => {
      if (typeof reportId === 'string' && reportId.trim()) {
        socket.leave(`report:${reportId}`);
      }
    });

    socket.on('note:join', (noteId: string) => {
      if (typeof noteId === 'string' && noteId.trim()) {
        socket.join(`note:${noteId}`);
      }
    });

    socket.on('note:leave', (noteId: string) => {
      if (typeof noteId === 'string' && noteId.trim()) {
        socket.leave(`note:${noteId}`);
      }
    });
  });

  return io;
}

export function emitReportReply(reportId: string, reply: unknown): void {
  io?.to(`report:${reportId}`).emit('report:reply', reply);
}

export function emitReportStatus(reportId: string, status: string): void {
  io?.to(`report:${reportId}`).emit('report:status', { reportId, status });
}

export function emitNoteCorrection(noteId: string, correction: unknown): void {
  io?.to(`note:${noteId}`).emit('note:correction', correction);
}
