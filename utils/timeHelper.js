const ETHIOPIA_TIMEZONE = 'Africa/Addis_Ababa';

const timeToMinutes= (timeString) => {
    if(!timeString || typeof timeString !== 'string') return 0;

    const [hours, minutes] = timeString.split(':').map(Number);
    return (hours * 60) + minutes;
};

const getCurrentTimeInMinutes= (date = new Date()) => {
    const { hour, minute } = getEthiopianDateParts(date);

    return (Number(hour) * 60) + Number(minute); 
};

const getDayName = ( date = new Date()) => {
    return getEthiopianDateParts(date).weekday;
};

const evaluateAttendanceWindow = (schedule, date = new Date()) => {
    const currentDate = getEthiopianDateKey(date);
    const todayDayName = getDayName(date);

    if (schedule.temporaryOverrides && schedule.temporaryOverrides.length > 0) {
        for (let override of schedule.temporaryOverrides) {
            const overrideStart = getEthiopianDateKey(override.startDate);
            const overrideEnd = getEthiopianDateKey(override.endDate);

            const isDateInRange = currentDate >= overrideStart && currentDate <= overrideEnd;
            const isDayMatch = override.days.includes(todayDayName);

            if (isDateInRange && isDayMatch) {
                return {
                    startTime: override.startTime,
                    lateThreshold: override.lateThreshold,
                    endTime: override.endTime
                };
            }
        }
    }

    if (schedule.regularSchedule && schedule.regularSchedule.length > 0) {
        for (let regular of schedule.regularSchedule) {
            if (regular.days.includes(todayDayName)) {
                return {
                    startTime: regular.startTime,
                    lateThreshold: regular.lateThreshold,
                    endTime: regular.endTime
                };
            }
        }
    }

    return null;
}

const getEthiopianDateKey = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: ETHIOPIA_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(({type, value}) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day}`;
};

const getEthiopianDateParts = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: ETHIOPIA_TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        weekday: 'long'
    }).formatToParts(date);

    return Object.fromEntries(
        parts.map(({ type, value}) => [type, value])
    );
};
export {
    timeToMinutes,
    getCurrentTimeInMinutes, 
    getDayName, 
    evaluateAttendanceWindow,
    getEthiopianDateKey,
    getEthiopianDateParts
};
