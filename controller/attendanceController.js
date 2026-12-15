import User from '../models/User.js';
import Attendance from '../models/attendance.js';
import Schedule from '../models/Schedule.js';
import { evaluateAttendanceWindow, timeToMinutes, getCurrentTimeInMinutes, getEthiopianDateKey } from '../utils/timeHelper.js';

// CheckIn students
const checkInStudent = async (req, res, next) => {
    try {
        const { studentId } = req.body;
        if (!studentId ) {
            return res.status(400).json({ 
                success: false,
                message:"Please provide a student ID."
            });
        }

        const student = await User.findOne({
            studentId, 
            role: 'user'
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (!student.className) {
            return res.status(400).json({
                success: false,
                message: "Student has not been assigned to a class."
            });
        }

        const className = student.className;

        const schedule = await Schedule.findOne({
            className, 
            isActive: true
        });
        
        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: `No schedule found for class: '${className}'.`
            });
        }

        const activeWindow = evaluateAttendanceWindow(schedule);
        if(!activeWindow) {
            return res.status(400).json({
                success: false,
                message: "Attendance is closed. No class is scheduled for today."
            });
        }

        const currentTime = getCurrentTimeInMinutes();
        const startMinutes = timeToMinutes(activeWindow.startTime);
        const lateMinutes = timeToMinutes(activeWindow.lateThreshold);
        const endMinutes = timeToMinutes(activeWindow.endTime);

        let attendanceStatus = "";

        if (currentTime < startMinutes) {
            return res.status(400).json({
                success: false,
                message: "Check-in failed: Class has not started yet."
            });
        } else if (currentTime >= endMinutes) {
            return res.status(400).json({
                success: false,
                message: "Check-in failed: Attendance window is closed for today."
            });
        } else if (currentTime <= lateMinutes) {
            attendanceStatus = "present";
        } else {
            attendanceStatus = "late";
        }

        const todayDate = getEthiopianDateKey();

        const existingAttendance = await Attendance.findOne({
            studentId,
            className,
            date: todayDate
        });

        if (existingAttendance) {
            return res.status(400).json({
                success: false,
                message: "Check-in failed: Student has already checked in for this class today."
            });
        }

        const newAttendance = new Attendance({
            studentId,
            className,
            date: todayDate,
            status: attendanceStatus,
            checkInTime: new Date()
        });

        await newAttendance.save();

        return res.status(200).json({
            success: true,
            message: `Check-in recorded successfully as ${attendanceStatus}.`,
            data: newAttendance
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Check-in failed: Student has already checked in today."
            });
        }
        
        next(error);
    }
};

// Fetch all attendance records
const fetchAttendance = async (req, res, next) => {
    try {
        
        const attendanceRecords = await Attendance.find().sort({date: -1});

        return res.status(200).json({
            success: true,
            count: attendanceRecords.length,
            data: attendanceRecords
        });

    } catch (error) {
        next(error);
    }
};

//Fetch a single student attendance record
const getStudentAttendance = async (req, res, next) =>{
    try {
        const studentId = decodeURIComponent(req.params.studentId);
        const attendanceRecords = await Attendance.find({studentId}).sort({ date:-1 });

        return res.status(200).json({
            success: true,
            count: attendanceRecords.length,
            data: attendanceRecords
        });
    } catch(error) {
        next(error);
    }
}

// Update an attendance record
const updateAttendance = async (req, res, next) => {
    try {
        const studentId = req.params.studentId;
        const { date, status, className } = req.body;

        if (!date || !status) {
            return res.status(400).json({
                message: "Both 'date' and new 'status' are required"
            });
        }

        const targetDate = new Date(date);

        // Check whether the date is valid
        if (isNaN(targetDate.getTime())) {
            return res.status(400).json({
                message: "Invalid date format"
            });
        }

        // Define the beginning of the requested day
        const startOfDay = new Date(targetDate);
        startOfDay.setUTCHours(0, 0, 0, 0);

        // Define the beginning of the next day
        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

        const filter = {
            studentId,
            date: {
                $gte: startOfDay,
                $lt: endOfDay 
            }
        };
        if (typeof className === 'string' && className.trim()) {
            filter.className = className.trim();
        }

        const updateRecord = await Attendance.findOneAndUpdate(
            filter,
            { status },
            { new: true, runValidators: true }
        );

        if (!updateRecord) {
            return res.status(404).json({
                message: "Attendance record not found for this student"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Attendance record updated successfully",
            data: updateRecord
        });

    } catch (error) {
        next(error);
    }
};

//Delete an existing attendance record
const deleteAttendance = async(req, res, next) => {
    try {
        const studentId = decodeURIComponent(req.params.studentId);
        const dateStr = req.query.date || req.body.date;
        const className = req.query.className || req.body?.className;

        if (!dateStr || typeof dateStr !== 'string'){
            return res.status(400).json({ 
                message: "A valid date is required."
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            return res.status(400).json({
                success: false,
                message: 'Date must use YYYY-MM-DD format.'
            });
        }

        const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

        if (
            Number.isNaN(targetDate.getTime()) ||
            targetDate.toISOString().slice(0, 10) !== dateStr 
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid calendar date.'
            });
        }
        const filter = {
            studentId,
            date: targetDate
        };
        if (typeof className === 'string' && className.trim()) {
            filter.className = className.trim();
        }

        const deleteRecord = await Attendance.findOneAndDelete({filter});

        if (!deleteRecord) {
            return res.status(404).json({message: "Attendance record not found for this student"})
        }
        
        return res.status(200).json({
            success: true,
            message: "Attendance record Deleted successfully"
        })
    } catch (error) {
        next(error);
    }
} 

export { checkInStudent, fetchAttendance, getStudentAttendance, updateAttendance, deleteAttendance };
