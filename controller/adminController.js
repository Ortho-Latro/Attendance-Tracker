import User from '../models/User.js';
import { getStudentId } from '../utils/ethDateHelper.js';
import bcrypt from 'bcrypt';

// Add student to system
const createStudent = async (req, res, next) => {
    try {
        const { fullName, password, className } = req.body;
        if(!fullName || !password || !className) {
            return res.status(400).json({ messsage: "Please provide full name, temporary password and class name of the student"});
        }

        const studentId = await getStudentId();

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newStudent = await User.create({ 
            fullName, 
            studentId,
            passwordHash: hashedPassword,
            role: 'user',
            className: className.trim() 
        });


        return res.status(201).json({ 
            message: "User created successfully",
            student: {
                id: newStudent._id,
                fullName: newStudent.fullName,
                studentId: newStudent.studentId,
                role: newStudent.role,
                className: newStudent.className 
            }
        });
        
    } catch (error) {
        next(error);
    }
}

// Listing all students from the system
const getAllStudents = async (req, res, next) => {
    try {
        const students = await User.find({role:"user"}).select('fullName studentId className -_id').sort({ createdAt:-1});
        return res.status(200).json({
            success: 'true',
            message: "Students list retrieved successfully",
            count: students.length,
            list: students 
        });

    } catch (error) {
        next(error);
    }
}


// Retrieve a single student info.
const getStudentById = async (req, res, next) => {
    try {
        const studentId = decodeURIComponent(req.params.studentId);
        const student = await User.findOne({ studentId, role: "user" }) .select('fullName studentId role className createdAt');

        if(!student) {
            return res.status(404).json({message: "Studnet NOT FOUND"});
        }

        return res.status(200).json({
            message: "Student information is retrieved succesfully",
            student
        })
    } catch(error) {
        next(error);
    }
} 

export {createStudent, getAllStudents, getStudentById};