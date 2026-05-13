import {extractS3KeyFromUrl, getSignedUrl} from "../utils/s3Utils";
import { CustomError } from "../utils/customError";
import { prisma } from "../config/db";
import logger from "../utils/logger";

import { FILE_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";

const getFiles = async (id: string) => {
    try {
        logger.debug('FILES SERVICE: Starting to get the files...');

        const files = await prisma.file.findMany({
            where: {
                folderId: id
            },
        })

        const filesWithPublicUrl = await Promise.all(files.map(async (file) => {
            const fileKey = extractS3KeyFromUrl(file.path);
            const publicUrl = await getSignedUrl(fileKey);

            return {
                ...file,
                path: publicUrl,
            }
        }))

        logger.info('FILES SERVICE: Files retrieved successfully');
        return filesWithPublicUrl
    } catch (error) {
        return new CustomError(FILE_RESPONSE_MSG.GET_FILES_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

export const FileService = {
    getFiles,
}