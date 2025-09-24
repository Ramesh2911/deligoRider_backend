import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config } from 'dotenv';
import express from 'express';
import authRoute from './routes/authRoutes.js';
import neworderRoutes from './routes/neworderRoutes.js';
import mappingRoutes from './routes/mappingRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import otpRoutes from './routes/otpRoutes.js';

config({
    path: './config.env'
});

const app = express();
app.use(cors({
    origin: [process.env.FRONTEND_URL, process.env.LOCAL_HOST],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api', neworderRoutes);
app.use('/api', authRoute);
app.use('/api', mappingRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', otpRoutes);

export default app;