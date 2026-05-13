import {extractS3KeyFromUrl, getSignedUrl, uploadToS3} from "../utils/s3Utils";
import { CustomError } from "../utils/customError";
import { prisma } from "../config/db";
import logger from "../utils/logger";

import { TEMPLATE_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";

import {
  TemplateITF,
  IEditTemplate,
  QueryParamsITF,
  CreateTemplateDataITF,
  FolderWithTemplatesITF
} from "../utils/types";

const createTemplate = async (
  data: CreateTemplateDataITF
) => {
  try {
    logger.debug("TEMPLATE SERVICE: Starting to create template...");

    const fileKey = `templates/${Date.now()}-${data.file.originalname}`;
    const fileUrl = await uploadToS3(
      data.file.buffer,
      fileKey,
      data.file.mimetype
    );

    const fileRecord = await prisma.file.create({
      data: {
        name: data.file.originalname,
        path: fileUrl,
        folderId: data.folderId,
      },
    });

    const template = await prisma.template.create({
      data: {
        name: data.templateName,
        fileId: fileRecord.id,
        folderId: data.folderId,
      },
    });

    if (data.fields && data.fields.length > 0) {
      await prisma.field.createMany({
        data: data.fields.map((field) => ({
          label: field.label,
          type: field.type,
          x: field.x,
          y: field.y,
          width: field.width,
          height: field.height,
          templateId: template.id,
          page: field.page,
        })),
      });
    }

    logger.info("TEMPLATE SERVICE: Template created successfully");
    return template;
  } catch (error) {
    logger.error("TEMPLATE SERVICE: Error creating template", error);
    return new CustomError(
      TEMPLATE_RESPONSE_MSG.ERROR_CREATING_TEMPLATE,
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

const getTemplateById = async (templateId: string) => {
  try {
    logger.debug(`TEMPLATE SERVICE: Fetching template with ID: ${templateId}`);

    const template = await prisma.template.findUnique({
      where: { id: templateId },
      include: {
        file: true,
        fields: true,
      },
    });

    if (!template) {
      return new CustomError(
        TEMPLATE_RESPONSE_MSG.TEMPLATE_NOT_FOUND,
        RESPONSE_MSG_CODE.NOT_FOUND,
        true
      );
    }

    const filePath = await getSignedUrl(extractS3KeyFromUrl(template.file.path));

    logger.info("TEMPLATE SERVICE: Template fetched successfully");
    return {...template, file: {
      ...template.file,
      path: filePath,
    }};
  } catch (error) {
    logger.error("TEMPLATE SERVICE: Error fetching template", error);
    return new CustomError(
      TEMPLATE_RESPONSE_MSG.ERROR_GETTING_TEMPLATE,
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

const getTemplatesWithFolders = async (query: QueryParamsITF) => {
  try {
    logger.debug("TEMPLATE SERVICE: Starting to retrieve all templates with folders...");

    const { page, limit, search } = query

    const skip = (page - 1) * limit;

    const templates = await prisma.template.findMany({
      ...(search && {
        where: {
          name: {contains: search, mode: 'insensitive'}
        }
      }),
      include: {
        file: true,
        fields: true,
        folder: true,
      },
      orderBy: {
        folder: {
          createdAt: 'desc',
        },
      },
      take: limit,
      skip
    });

    const totalCount = await prisma.template.count({
      ...(search && {
        where: {
          name: {contains: search, mode: 'insensitive'}
        }
      }),
    })

    const templatesWithSignedUrls: TemplateITF[] = await Promise.all(
      templates.map(async (template) => {
        const filePath = await getSignedUrl(extractS3KeyFromUrl(template.file.path));
        return {
          id: template.id,
          fileId: template.fileId,
          folderId: template.folderId,
          name: template.name,
          createdAt: template.createdAt,
          file: {
            id: template.file.id,
            name: template.file.name,
            path: filePath,
          },
          fields: template.fields,
        };
      })
    );

    const foldersWithTemplates: Record<string, FolderWithTemplatesITF> = templatesWithSignedUrls.reduce((acc, template) => {
      const folderId = template.folderId;
      
      if (!acc[folderId]) {
        acc[folderId] = {
          id: folderId,
          name: templates.find(t => t.folderId === folderId)?.folder.name || '',
          createdAt: templates.find(t => t.folderId === folderId)?.folder.createdAt || new Date(),
          templates: []
        };
      }
      
      acc[folderId].templates.push(template);
      
      return acc;
    }, {} as Record<string, FolderWithTemplatesITF>);

    const result: FolderWithTemplatesITF[] = Object.values(foldersWithTemplates).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    logger.info("TEMPLATE SERVICE: All templates with folders retrieved successfully");
    return {
      result,
      pagination : {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: skip + templates.length < totalCount,
      }
    };
  } catch (error) {
    logger.error("TEMPLATE SERVICE: Error fetching all templates with folders", error);
    return new CustomError(
      TEMPLATE_RESPONSE_MSG.ERROR_GETTING_TEMPLATE,
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

const editTemplate = async (id: string, templateData: IEditTemplate) => {
  try {
    logger.debug('TEMPLATE SERVICE: Starting to update the template...');

    const template = await prisma.template.findFirst({
      where: {id}
    })

    if (!template) {
      return new CustomError(
          TEMPLATE_RESPONSE_MSG.TEMPLATE_NOT_FOUND,
          RESPONSE_MSG_CODE.NOT_FOUND,
          true
      );
    }

    const existingFile = await prisma.template.findFirst({
      where: {
        AND: [
          {
            name: templateData.name
          },
          {
            NOT: [{ id }]
          }
        ]
      }
    })

    if (existingFile) {
      return new CustomError(TEMPLATE_RESPONSE_MSG.EXISTING_TEMPLATE, RESPONSE_MSG_CODE.BAD_REQUEST, true);
    }

    const editTemplate = await prisma.template.update({
      where: {
        id
      },
      data: {
        ...templateData
      }
    })

    logger.info('TEMPLATE SERVICE: Template edited successfully');

    return editTemplate;
  } catch (error) {
    return new CustomError(TEMPLATE_RESPONSE_MSG.EDIT_TEMPLATE_ERROR, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
  }
}

const deleteTemplate = async (id: string) => {
  try {
    logger.debug('TEMPLATE SERVICE: Starting to delete the template...');

    const template = await prisma.template.findFirst({
      where: {id},
      include: {
        file: true
      }
    })

    if (!template) {
      return new CustomError(
          TEMPLATE_RESPONSE_MSG.TEMPLATE_NOT_FOUND,
          RESPONSE_MSG_CODE.NOT_FOUND,
          true
      );
    }

    const deletedTemplate = await prisma.template.delete({
      where: {id}
    });

    logger.info('TEMPLATE SERVICE: Template deleted successfully');

    return deletedTemplate
  } catch (error) {
    return new CustomError(TEMPLATE_RESPONSE_MSG.ERROR_DELETING_TEMPLATE, RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR, true);
  }
}

const getTemplates = async (query: QueryParamsITF) => {
  try {
    logger.debug("TEMPLATE SERVICE: Starting to retrieve templates...");

    const { page, limit, search } = query

    const skip = (page - 1) * limit;

    const templates = await prisma.template.findMany({
      ...(search && {
        where: {
          name: {contains: search, mode: 'insensitive'}
        }
      }),
      take: limit,
      skip
    });

    const totalCount = await prisma.template.count({
      ...(search && {
        where: {
          name: {contains: search, mode: 'insensitive'}
        }
      }),
    })

    logger.info("TEMPLATE SERVICE: Templates retrieved successfully");
    return {
      data: templates,
      pagination : {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: skip + templates.length < totalCount,
      }
    };
  } catch (error) {
    logger.error("TEMPLATE SERVICE: Error fetching templates", error);
    return new CustomError(
        TEMPLATE_RESPONSE_MSG.ERROR_GETTING_TEMPLATE,
        RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
        true
    );
  }
};

export const TemplateService = {
  getTemplates,
  editTemplate,
  deleteTemplate,
  createTemplate,
  getTemplateById,
  getTemplatesWithFolders,
};
