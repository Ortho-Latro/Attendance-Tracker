import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import attendanceRouters from './route/attendanceRoute.js';
import authRouters from './route/authRoute.js';
import adminRouters from './route/adminRoute.js';
import scheduleRouters from './route/scheduleRoute.js';
import { seedAdmin } from './utils/seedAdmin.js';
import errorMiddleware from './middleware/errorHandler.js';
import { startScheduleCleanup } from './utils/scheduleCleanup.js';

const app = express();
const PORT = process.env.PORT;

const allowedOrigins = (
    process.env.CLIENT_ORIGIN || ''
)
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Mount the attendance routes
app.use('/api/attendance', attendanceRouters);
app.use('/api/auth', authRouters);
app.use('/api/admin', adminRouters);
app.use('/api/schedules', scheduleRouters);

// Centralized error handling middleware 
app.use(errorMiddleware); 

//Validate required environment variables
const validateEnvironment = () => {
    const requiredVariables = [
        'MONGODB_URI',
        'SECRET_KEY',
        'ADMIN_ID',
        'ADMIN_FULL_NAME',
        'ADMIN_PASSWORD'
    ];

    const missingVariables = requiredVariables.filter(
        (variable) => !process.env[variable]?.trim()
    );

    if (missingVariables.length > 0) {
        throw new Error(
            `Missing required environment varibales: ${missingVariables.join(', ')}`
        );
    }
};

const startServer = async () => {
    try {

        validateEnvironment();

        await connectDB();

        await seedAdmin();

        startScheduleCleanup();

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Application startup failed:", error);
        process.exit(1);
    }
};

startServer();
