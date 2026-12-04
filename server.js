import 'dotenv/config';
import express from 'express';
import connectDB from './config/db.js';
import attendanceRouters from './route/attendanceRoute.js';
import authRouters from './route/authRoute.js';
import adminRouters from './route/adminRoute.js';
import scheduleRouters from './route/scheduleRoute.js';
import { seedAdmin } from './utils/seedAdmin.js';

const app = express();

app.use(express.json());

// Mount the attendance routes
app.use('/api/attendance', attendanceRouters);
app.use('/api/auth', authRouters);
app.use('/api/admin', adminRouters);
app.use('/api/schedules', scheduleRouters);

const startServer = async () => {
    try {
        await connectDB();

        await seedAdmin();

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Application startup failed:", error);
        process.exit(1);
    }
};

startServer();
