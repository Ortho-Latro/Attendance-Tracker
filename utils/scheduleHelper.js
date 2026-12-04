import { getEthiopianDateKey } from "./timeHelper.js";

const filterExpiredOverrides = (schedule) => {
    const currentDate = getEthiopianDateKey();
    const originalLength = schedule.temporaryOverrides.length;

    schedule.temporaryOverrides = schedule.temporaryOverrides.filter(override => {
        const endDate = getEthiopianDateKey(override.endDate);

        return endDate >= currentDate;
    });

    return schedule.temporaryOverrides.length !== originalLength;
};

export {filterExpiredOverrides};