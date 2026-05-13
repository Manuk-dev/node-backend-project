import { CustomError } from "../utils/customError";
import { prisma } from "../config/db";
import logger from "../utils/logger";

import {extractS3KeyFromUrl, getSignedUrl} from "../utils/s3Utils";
import { FOLDER_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";

import { IEditClient } from "../utils/types";

const getFoldersAndFiles = async (parentId:string, search: string) => {
    try {
        logger.debug('FOLDER SERVICE: Starting to retrieve folders...');

        const folders = await prisma.folder.findMany({
            where: {
                ...(!search && {parentId: parentId ? parentId : null}),
                ...(search && {name: {contains: search.toLocaleLowerCase(), mode: 'insensitive'}})
            },
            include: {
                children: {
                    select: {
                        id: true
                    }
                },
                files: {
                    include: {
                        templates: {
                            include: {
                                file: true
                            }
                        }
                    }
                },
                Template: {
                    select: {
                        id: true
                    }
                }
            }
        });

        let templatesWithPublicUrl = null;

        if(parentId || search) {
            const templates = await prisma.template.findMany({
                where: {
                    ...(!search && parentId && {folderId: parentId }),
                    ...(search && {name: {contains: search.toLocaleLowerCase(), mode: 'insensitive'}})
                },
                include: {
                    file: true
                }
            });

            if(templates.length) {
                templatesWithPublicUrl = await Promise.all(templates.map(async (template) => {
                    const fileKey = extractS3KeyFromUrl(template.file.path);
                    const publicUrl = await getSignedUrl(fileKey);

                    return {
                        ...template,
                        file: {
                            ...template.file,
                            path: publicUrl,
                        }
                    }
                }))
            }
        }

        const processedFolders = await Promise.all(folders.map(async (folder) => {
            let processedFiles = null;
            if (folder.files && folder.files.length > 0) {
                processedFiles = await Promise.all(folder.files.map(async (file) => {
                    let processedFileTemplates = null;
                    if (file.templates && file.templates.length > 0) {
                        processedFileTemplates = await Promise.all(file.templates.map(async (template) => {
                            const fileKey = extractS3KeyFromUrl(template.file.path);
                            const publicUrl = await getSignedUrl(fileKey);

                            return {
                                ...template,
                                file: {
                                    ...template.file,
                                    path: publicUrl,
                                }
                            };
                        }));
                    }

                    return {
                        ...file,
                        templates: processedFileTemplates
                    };
                }));
            }

            return {
                id: folder.id,
                name: folder.name,
                parentId: folder.parentId,
                createdAt: folder.createdAt,
                updatedAt: folder.updatedAt,
                folderCount: folder.children ? folder.children.length : 0,
                fileCount: folder.Template ? folder.Template.length : 0
            };
        }));

        logger.info('FOLDER SERVICE: Folders and Files retrieved successfully');
        return {
            folders: processedFolders,
            templates: templatesWithPublicUrl,
        };
    } catch (error) {
        return new CustomError(FOLDER_RESPONSE_MSG.ERROR_GET_FOLDERS, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const getFolders = async (folderName:string) => {
    try {
        logger.debug('FOLDER SERVICE: Starting to retrieve folders...');

        const folders = await prisma.folder.findMany({
            ...(folderName && {
                where: {
                    name: {
                        contains: folderName,
                        mode: 'insensitive'
                    }
                }
            }),
        });

        logger.info('FOLDER SERVICE: Folders retrieved succcessfully');
        return folders;
    } catch (error) {
        return new CustomError(FOLDER_RESPONSE_MSG.ERROR_GET_FOLDERS, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const createFolder = async (folderName: string, parentId?: string) => {
  try {
    logger.debug("FOLDER SERVICE: Starting to create folder...");

    const newFolder = await prisma.folder.create({
      data: {
        name: folderName,
        parentId: parentId,
      },
    });

    logger.info("FOLDER SERVICE: Folder created successfully");
    return newFolder;
  } catch (error) {
    return new CustomError(
      FOLDER_RESPONSE_MSG.ERROR_CREATE_FOLDER,
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

const deleteFolder = async (id:string) => {
    try {
        logger.debug('FOLDER SERVICE: Starting to delete folder...');

        const folder = await prisma.folder.findFirst({
            where: {id}
        })

        if (!folder) {
            return new CustomError(
                FOLDER_RESPONSE_MSG.FOLDER_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const deletedClient = await prisma.folder.delete({
            where: {id}
        })

        logger.info('FOLDER SERVICE: Folder deleted successfully');

        return deletedClient;
    } catch(error) {
        logger.error(error)
        return new CustomError(FOLDER_RESPONSE_MSG.ERROR_DELETE_FOLDER, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

const editFolder = async (id: string, folderData: IEditClient) => {
    try {
        logger.debug('FOLDER SERVICE: Starting to update the folder...');

        const folder = await prisma.folder.findFirst({
            where: {id}
        })

        if (!folder) {
            return new CustomError(
                FOLDER_RESPONSE_MSG.FOLDER_NOT_FOUND,
                RESPONSE_MSG_CODE.NOT_FOUND,
                true
            );
        }

        const editClient = await prisma.folder.update({
            where: {
                id
            },
            data: {
                ...folderData
            }
        })

        logger.info('FOLDER SERVICE: Folder edited successfully');

        return editClient;
    } catch (error) {
        return new CustomError(FOLDER_RESPONSE_MSG.EDIT_FOLDER_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
    }
}

export const FolderService = {
    editFolder,
    getFolders,
    createFolder,
    deleteFolder,
    getFoldersAndFiles
}
