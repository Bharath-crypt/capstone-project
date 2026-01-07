import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';

const app = express();

app.use(cors({
	origin: process.env.CORS_ORIGIN?.split(',').map(s => s.trim()) || '*',
	credentials: true
}));
app.use(express.json());

app.get('/api/health', (_req, res) => {
	res.json({ ok: true, service: 'school-portal-backend', time: new Date().toISOString() });
});

app.use('/api/auth', authRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
	// eslint-disable-next-line no-console
	console.log(`Server running on http://localhost:${PORT}`);
});


