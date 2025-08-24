import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import leadRoutes from './routes/leads.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));

app.get('/', (_req, res) => res.send('Erino LMS API running'));
app.use('/auth', authRoutes);
app.use('/leads', leadRoutes);

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`API on :${port}`));
