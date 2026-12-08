import 'dotenv/config';
import { createApp } from './app.js';
import { getStorageMode } from './db.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(
    `Samskruthi Academy Backend listening on http://localhost:${PORT} (storage: ${getStorageMode()})`
  );
});
