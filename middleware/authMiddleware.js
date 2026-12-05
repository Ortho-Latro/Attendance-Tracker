import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: "Please provide a valid Authorization header."
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: No token provided."
        });
    }

    let decoded;

    // Verify the JWT separately from the database lookup.
    try {
        decoded = jwt.verify(token, process.env.SECRET_KEY);
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: Token is invalid or expired."
        });
    }

    // Database errors must reach the central error middleware.
    try {
        req.user = await User.findById(decoded.id).select('-passwordHash');

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User no longer exists."
            });
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        return next();
    }

    return res.status(403).json({
        success: false,
        message: "Access denied: Admin privileges required."
    });
};

const ownerOrAdmin = (req, res, next) => {
    const requestedStudentId = req.params.studentId;

    if (
        req.user &&
        (
            req.user.role === 'admin' ||
            (req.user.role === 'user' && req.user.studentId === requestedStudentId)
        )
    ) {
        return next();
    }

    return res.status(403).json({
        success: false,
        message: "Access denied: You can only access your own attendance records."
    });
};

export { protect, adminOnly, ownerOrAdmin };