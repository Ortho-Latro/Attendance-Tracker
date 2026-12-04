import User from "../models/User.js";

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
        const lastStudent = await User.findOne({
            role: 'user',
            studentId: new RegExp(`/${ethYear}$`),
        }).sort({createdAt: -1});

        let nextNumber = 1;

        if(lastStudent && lastStudent.studentId) {
            const parts = lastStudent.studentId.split('/');
            if (parts.length === 3) {
                const lastNumber = parseInt(parts[1], 10);
                if (!isNaN(lastNumber)){
                    nextNumber = lastNumber + 1;
                }
            }
        }

        const formattedNumber = String(nextNumber).padStart(4, '0');
        return `መርሐ/${formattedNumber}/${ethYear}`;
        
    } catch(error) {
        throw new Error(`Failed to generate student ID: ${error.message}`);
    }
}

export {getStudentId};