import User from "../models/User.js";
import studentCounter from "../models/studentCounter.js";

const getEthiopianYearTwoDigits = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat(`en-US`, {
        timeZone: 'Africa/Addis_Ababa',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, Number(value)])
    );

    const {year: gYear, month: gMonth, day: gDay } = values;

    const isAfterEnkutatash = 
            (gMonth > 9) || (gMonth === 9 && gDay >= 11);

    const ethYear = isAfterEnkutatash ? gYear - 7 : gYear - 8;

    return ethYear.toString().slice(-2);
};

const getStudentId = async () => {
    try {
        const ethYear = getEthiopianYearTwoDigits();
        const existingStudents = await User.find({
            role: 'user',
            studentId: new RegExp(`^መርሐ/\\d{4}/${ethYear}$`)
        }).select('studentId');

        const highestNumber = existingStudents.reduce(
            (highest, student) => {
                const number = Number(student.studentId.split('/')[1]);
                return Math.max(highest, number);
            },
            0
        );

        try {
            await studentCounter.updateOne(
                { _id: ethYear },
                { $setOnInsert: { sequence: highestNumber }},
                { upsert: true } 
            );
        } catch (error) {
            if (error.code !== 11000) throw error;
        }

        const counter = await studentCounter.findOneAndUpdate(
            { _id: ethYear },
            { $inc: { sequence: 1} },
            { new: true }
        );

        const formattedNumber = String(counter.sequence).padStart(4, '0');
        return `መርሐ/${formattedNumber}/${ethYear}`;
        
    } catch(error) {
        throw new Error(`Failed to generate student ID: ${error.message}`);
    }
}

export {getStudentId};