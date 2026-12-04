import express from "express";
const router = express.Router();
import { checkInStudent, fetchAttendance, getStudentAttendance, updateAttendance, deleteAttendance } from "../controller/attendanceController.js";
import { validate } from "../middleware/validator.js";
import { createAttendanceRules, updateAttendanceRules } from "../middleware/attendanceValidator.js";
import { protect, adminOnly, ownerOrAdmin } from '../middleware/authMiddleware.js';

router.post("/", protect, adminOnly, createAttendanceRules, validate, checkInStudent);
router.get("/records", protect, adminOnly, fetchAttendance);
router.get("/student/:studentId", protect, ownerOrAdmin, getStudentAttendance);
router.patch("/update/:studentId", protect, adminOnly, updateAttendanceRules, validate, updateAttendance );
router.delete("/delete/:studentId", protect, adminOnly, deleteAttendance);
export default router;

