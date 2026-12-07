import 'dotenv/config';
import User from '../models/User.js';
import bcrypt from 'bcrypt';

const seedAdmin = async () => {
    try {
        const {
            ADMIN_ID,
            ADMIN_FULL_NAME,
            ADMIN_PASSWORD
        } = process.env;

        if(!ADMIN_ID || !ADMIN_FULL_NAME || !ADMIN_PASSWORD) {
            throw new Error('Admin environment variables are missing.');
        }
        
        const exisitngAdmin = await User.findOne({
            studentId: ADMIN_ID
        });

        if (exisitngAdmin) {
            if (exisitngAdmin.role !== 'admin') {
                throw new Error('The configured admin ID belongs to a user.');
            }

            console.log('Admin account already exists.');
            return;
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

        await User.create({
            studentId: ADMIN_ID,
            fullName: ADMIN_FULL_NAME,
            passwordHash: hashedPassword,
            role: 'admin'
        })

        console.log("Initial admin account created successfully");

    } catch (error) {
        console.error(
            "Admin seeding failed: ",  
            error.message
        );
        throw error; 
    }
};

export {seedAdmin};