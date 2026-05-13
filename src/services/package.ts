import {CustomError} from '../utils/customError';
import logger from '../utils/logger';
import {prisma} from '../config/db';

import {PACKAGE_RESPONSE_MSG} from "../utils/consts/responseMsg";
import {RESPONSE_MSG_CODE} from '../utils/consts/reponse';

const getPackages = async () => {
    try {
        logger.debug('PACKAGE SERVICE: Getting packages ...');

        return  await prisma.package.findMany({
            orderBy: {
                price: 'asc'
            }
        })
        
    } catch (error) {
        logger.error(`PACKAGE SERVICE: Error getting packages: ${error}`);
        return new CustomError(
            PACKAGE_RESPONSE_MSG.GETTING_PACKAGES_SUCCESS,
            RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
            true
        );
    }
}

export const PackageService = {
    getPackages,
};