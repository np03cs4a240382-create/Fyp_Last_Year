import { createServer } from 'http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { initSocket } from './realtime/socket.js';

const config = loadConfig();
const app = createApp();
const httpServer = createServer(app);

initSocket(httpServer, config.corsOrigin);

httpServer.listen(config.port, () => {
  console.log(`Chupchap backend listening on port ${config.port}`);
});
