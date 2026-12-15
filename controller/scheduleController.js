import Schedule from "../models/Schedule.js";
import { filterExpiredOverrides } from "../utils/scheduleHelper.js";
import {  timeToMinutes } from "../utils/timeHelper.js";

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const validateWindow = ({ days, startTime, lateThreshold, endTime }) => {
    if (!Array.isArray(days) || days.length === 0) {
        return "Please select at least one day.";
    }

    if (
        !TIME_24H_REGEX.test(startTime) ||
        !TIME_24H_REGEX.test(lateThreshold) ||
        !TIME_24H_REGEX.test(endTime)
    ) {
        return "Times must use 24-hour HH:MM format (e.g. 08:30).";
    }

    const start = timeToMinutes(startTime);
    const late = timeToMinutes(lateThreshold);
    const end = timeToMinutes(endTime);

    if (!(start <= late && late <= end && start < end)) {
        return "Time order must satisfy startTime <= lateThreshold <= endTime (and startTime < endTime).";
    }

    return null;
}
const createOrUpdateSchedule = async (req, res, next) => {
    try {
        const {className, regularSchedule } = req.body;

        if (typeof className !== 'string' || !className.trim() || !Array.isArray(regularSchedule) || regularSchedule.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a class name and a regular schedule"
            });
        }

        for (const window of regularSchedule) {
            const windowError = validateWindow(window);
            if (windowError) {
                return res.status(400).json({
                    success: false,
                    message: windowError
                });
            }
        }
    
        const updatedSchedule = await Schedule.findOneAndUpdate(
            { className: className.trim()},
            { 
                className: className.trim(),
                regularSchedule
            },
            {
                new: true,
                upsert:true,
                runValidators: true 
            }
        );
        return res.status(200).json({
            success: true,
            message: "Regular schedule configured successfully.",
            data: updatedSchedule
        });
    } catch(error) {
        next(error);
    }
}

const addTemporarySchedule = async (req, res, next) => {
    try {
        const {className, title, startDate, endDate, days, startTime, lateThreshold, endTime} = req.body;

        if (typeof className !== 'string' || !className.trim() || !startDate || !endDate || !days || !startTime || !lateThreshold || !endTime ) {
            return res.status(400).json({
                success: false,
                message: 'Please fill all the required fields for the temporary schedule form'
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid start and end dates."
            });
        }

        if (start > end) {
            return res.status(400).json({
                success: false,
                message: "End date can not be earlier than start date."
            });
        }

        const windowError = validateWindow({ days, startTime, lateThreshold, endTime });
        if (windowError) {
            return res.status(400).json({
                success: false,
                message: windowError
            });
        }

        const schedule = await Schedule.findOne({ className: className.trim()});
        if(!schedule){
            return res.status(400).json({
                success: false,
                message: `No regular schedule for '${className}'. Please provide a baseline schedule first.`
            });
        }

        const overrideData = {
            title: title || "Temporary Session",
            startDate: start, 
            endDate: end,
            days, 
            startTime,
            lateThreshold,
            endTime
        }

        filterExpiredOverrides(schedule);

        schedule. temporaryOverrides.push(overrideData);
        await schedule.save();
        return res.status(200).json({
            success: true,
            message: "Temporary schedule is added successfully.",
            data: schedule
        });
    } catch(error) {
        next(error);
    }
}

const getAllSchedules = async (req, res, next) => {
    try {
        const scheduleRecords = await Schedule.find({});

        for(const schedule of scheduleRecords) {
            filterExpiredOverrides(schedule);
        }

        return res.status(200).json({
            success: true,
            data: scheduleRecords
        });

    } catch(error) {
        next(error);
    }
}

const getScheduleByClass = async (req, res, next) => {
    try {
        const {className} = req.params;

        const scheduleClass = await Schedule.findOne({
            className: className.trim()
        });

        if(!scheduleClass) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found for this specific class."
            });
        }

        filterExpiredOverrides(scheduleClass);

        return res.status(200).json({
            success: true,
            message: `Schedule for class: ${className}.`,
            data: scheduleClass
        });

    } catch(error) {
        next(error);
    }
}

const deleteSchedule = async (req, res, next) => {
    try {
        const {className} = req.params;
        const deletedSchedule = await Schedule.findOneAndDelete({
            className: className.trim()
        });

        if(!deletedSchedule) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found or already deleted."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Class schedule is successfully deleted.",
            data: deletedSchedule.className
        });
    } catch(error) {
        next(error);
    }
}

export {createOrUpdateSchedule, addTemporarySchedule, getAllSchedules, getScheduleByClass, deleteSchedule};