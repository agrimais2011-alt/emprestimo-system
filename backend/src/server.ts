import { app } from './app.js';
import { config } from './lib/config.js';
import { initDatabase } from './db/database.js';
import express from 'express';
import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await initDatabase();

// Em produção, serve o frontend estático
const frontendPath = resolve(__dirname, '../../frontend/dist');
if (existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
  // Qualquer rota que não seja /api retorna o index.html (SPA)
  app.get('*', (_req, res, next) => {
    if (_req.path.startsWith('/api')) return next();
    res.sendFile(resolve(frontendPath, 'index.html'));
  });
}

const port = process.env.PORT || config.port;

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});
