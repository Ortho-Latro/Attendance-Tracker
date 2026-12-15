import cron from 'node-cron';
import Schedule from '../models/Schedule.js';
import { filterExpiredOverrides } from './scheduleHelper.js';

const cleanupExpiredScheduleOverrides = async () => {
    try {
        const schedules = await Schedule.find({});
        let updatedCount = 0;

        for(let schedule of schedules) {
            const hasExpired = filterExpiredOverrides(schedule);

            if (hasExpired) {
                await schedule.save();
                updatedCount++;
            }
        }
        console.log(`Schedule cleanup completed. Updated schedules: ${updatedCount}`);
    } catch (error) {
        console.error('Schedule cleanup failed: ', error);
    }
};

const startScheduleCleanup = () => {
    cleanupExpiredScheduleOverrides();

    cron.schedule(
        '5 0 * * *',
        cleanupExpiredScheduleOverrides,
        { timezone: 'Africa/Addis_Ababa'}
    );

    console.log('Daily schedule cleanup task started.');
};

export { startScheduleCleanup };