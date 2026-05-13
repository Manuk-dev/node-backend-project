import {PackageInterval} from "@prisma/client";

export function createSubscriptionDates(interval: PackageInterval): { startDate: Date; endDate: Date } {
    const startDate = new Date();
    const endDate = new Date(startDate);

    switch (interval) {
        case PackageInterval.day:
            endDate.setDate(startDate.getDate() + 1);
            break;

        case PackageInterval.week:
            endDate.setDate(startDate.getDate() + 7);
            break;

        case PackageInterval.month:
            endDate.setMonth(startDate.getMonth() + 1);
            break;

        default:
            throw new Error('Invalid subscription interval');
    }

    return { startDate, endDate };
}