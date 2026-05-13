import Joi from "joi";
import {COIN_SYMBOL, LANGUAGE} from "../enum/global";

const signup = Joi.object({
  name: Joi.string().max(30).required().messages({
    "string.base": "Name should be a string",
    "string.min": "Name should have a minimum length of 3",
    "string.max": "Name should have a maximum length of 30",
    "any.required": "Name is required",
  }),

  surname: Joi.string().max(30).required().messages({
    "string.base": "Surname should be a string",
    "string.min": "Surname should have a minimum length of 3",
    "string.max": "Surname should have a maximum length of 30",
    "any.required": "Surname is required",
  }),

  email: Joi.string().email().required().messages({
    "string.base": "Email should be a string",
    "string.email": "Email must be a valid email address",
    "any.required": "Email is required",
  }),

  phoneNumber: Joi.string()
    .pattern(/^[0-9]+$/)
    .min(10)
    .max(15)
    .required()
    .messages({
      "string.base": "Phone number should be a string",
      "string.pattern.base": "Phone number should only contain numbers",
      "string.min": "Phone number should have a minimum length of 10",
      "string.max": "Phone number should have a maximum length of 15",
      "any.required": "Phone number is required",
    }),

  password: Joi.string().min(6).max(20).required().messages({
    "string.base": "Password should be a string",
    "string.min": "Password should have a minimum length of 6",
    "string.max": "Password should have a maximum length of 20",
    "any.required": "Password is required",
  }),
});

const login = Joi.object({
  email: Joi.string().email().required().messages({
    "string.base": "Email should be a string",
    "string.email": "Email must be a valid email address",
    "any.required": "Email is required",
  }),

  password: Joi.string().min(6).max(20).required().messages({
    "string.base": "Password should be a string",
    "string.min": "Password should have a minimum length of 6",
    "string.max": "Password should have a maximum length of 20",
    "any.required": "Password is required",
  }),
});

const verifyEmail = Joi.object({
  token: Joi.string().required().messages({
    "string.base": "Token should be a string",
    "any.required": "Token is required",
  }),
});

const createClient = Joi.object({
  name: Joi.string()
    .required()
    .messages({
      'string.base': 'Name must be a string.',
      'any.required': 'Name is required.',
    }),

  email: Joi.string()
    .email()
    .optional()
    .messages({
      'string.base': 'Email must be a string.',
      'string.email': 'Please provide a valid email address.',
    }),

  whatsApp: Joi.string()
    .optional()
    .messages({
      'string.base': 'Phone number must be a string.',
    }),
})
  .custom((value, helpers) => {
    const { email, whatsApp } = value;

    if (!email && !whatsApp) {
      return helpers.error('any.required', {
        message: 'Either email or phone number must be provided.',
      });
    }

    return value;
  })
  .messages({
    'any.required': 'Either email or phone number must be provided.',
  });

const createFolder = Joi.object({
  folderName: Joi.string()
    .required()
    .messages({
      'string.base': 'Folder name must be a string.',
      'any.required': 'Folder name is required.',
    }),
  parentId: Joi.string()
    .optional()
      .allow(null)
    .messages({
      'string.base': 'Parent Id must be a string.',
    }),
});

const editFolder = Joi.object({
    name: Joi.string()
        .required()
        .messages({
            'string.base': 'Folder Name must be a string.',
            'any.required': 'Folder Name is required.',
        }),
})

const createTask = Joi.object({
    fields: Joi.string()
        .required()
        .custom((value, helpers) => {
            try {
                const parsedFields = JSON.parse(value);

                if (!Array.isArray(parsedFields)) {
                    return helpers.error('any.invalid', { message: 'Fields must be a valid JSON array' });
                }

                for (let i = 0; i < parsedFields.length; i++) {
                    const field = parsedFields[i];

                    if (typeof field !== 'object' || field === null) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must be an object` });
                    }

                    if (!field.label || typeof field.label !== 'string') {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid label string` });
                    }

                    if (!field.type || !['signature', 'date', 'checkbox', 'freeText'].includes(field.type)) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid type (signature, date, checkbox, freeText)` });
                    }

                    if (typeof field.height !== 'number' || field.height <= 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid positive height number` });
                    }

                    if (typeof field.page !== 'number' || field.page <= 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid positive page number` });
                    }

                    if (typeof field.width !== 'number' || field.width <= 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid positive width number` });
                    }

                    if (typeof field.x !== 'number' || field.x < 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid non-negative x coordinate` });
                    }

                    if (typeof field.y !== 'number' || field.y < 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid non-negative y coordinate` });
                    }

                    if (field.receiverId !== undefined && field.receiverId !== null) {
                        if (typeof field.receiverId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(field.receiverId)) {
                            return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid ObjectId for receiverId` });
                        }
                    }
                }

                return value;
            } catch (error) {
                return helpers.error('any.invalid', { message: 'Fields must be a valid JSON string' });
            }
        })
        .messages({
            'string.base': 'Fields must be a string.',
            'any.required': 'Fields are required.',
            'any.invalid': 'Fields must be a valid JSON string containing an array of field objects.'
        }),

    sentTime: Joi.date()
        .iso()
        .greater('now')
        .optional()
        .messages({
            'date.base': 'Sent time must be a valid date.',
            'date.format': 'Sent time must be in ISO format (e.g., 2025-01-16T17:00:00.000Z).',
            'date.greater': 'Sent time must be in the future.',
            'any.optional': 'Sent time is optional.',
        })
});

const createTemplate = Joi.object({
    templateName: Joi.string()
        .required()
        .min(1)
        .max(100)
        .messages({
            'string.base': 'Template name must be a string.',
            'string.empty': 'Template name cannot be empty.',
            'string.min': 'Template name must be at least 1 character long.',
            'string.max': 'Template name cannot exceed 100 characters.',
            'any.required': 'Template name is required.',
        }),
    folderId: Joi.string()
        .required()
        .regex(/^[0-9a-fA-F]{24}$/)
        .messages({
            'string.base': 'Folder ID must be a string.',
            'string.pattern.base': 'Folder ID must be a valid ObjectId.',
            'any.required': 'Folder ID is required.',
        }),

    fields: Joi.string()
        .required()
        .custom((value, helpers) => {
            try {
                const parsedFields = JSON.parse(value);

                if (!Array.isArray(parsedFields)) {
                    return helpers.error('any.invalid', { message: 'Fields must be a valid JSON array' });
                }

                for (let i = 0; i < parsedFields.length; i++) {
                    const field = parsedFields[i];

                    if (typeof field !== 'object' || field === null) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must be an object` });
                    }

                    if (!field.label || typeof field.label !== 'string') {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid label string` });
                    }

                    if (!field.type || !['signature', 'date', 'checkbox', 'freeText'].includes(field.type)) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid type (signature, date, checkbox, freeText)` });
                    }

                    if (typeof field.height !== 'number' || field.height <= 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid positive height number` });
                    }

                    if (typeof field.width !== 'number' || field.width <= 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid positive width number` });
                    }

                    if (typeof field.x !== 'number' || field.x < 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid non-negative x coordinate` });
                    }

                    if (typeof field.y !== 'number' || field.y < 0) {
                        return helpers.error('any.invalid', { message: `Field at index ${i} must have a valid non-negative y coordinate` });
                    }
                }

                return value;
            } catch (error) {
                return helpers.error('any.invalid', { message: 'Fields must be a valid JSON string' });
            }
        })
        .messages({
            'string.base': 'Fields must be a string.',
            'any.required': 'Fields are required.',
            'any.invalid': 'Fields must be a valid JSON string containing an array of field objects.'
        })
});

const id = Joi.object({
  id: Joi.string()
      .required()
      .regex(/^[0-9a-fA-F]{24}$/)
      .messages({
        'string.base': 'Id must be a string.',
        'any.required': 'Id is required.',
      }),
})

const getClientsSchema = Joi.object({
    page: Joi.number().min(1).default(1).required(),
    limit: Joi.number().min(1).max(100).default(10).required(),
    search: Joi.string().trim().allow(''),
});

const getFolderFilerSchema = Joi.object({
    parentId: Joi.string().allow(''),
    search: Joi.string().allow(''),
});

const getFolderSchema = Joi.object({
    search: Joi.string().allow(''),
});

const getFileSchema = Joi.object({
    folderId: Joi.string().required(),
});

const getClientsByTypeAndNameSchema = Joi.object({
    type: Joi.string().valid('whatsApp', 'email').optional().messages({
        'string.base': 'Type must be a string.',
        'any.only': 'Type must be either "whatsApp" or "email".',
    }),
    value: Joi.string().trim().optional().messages({
        'string.base': 'Value must be a string.',
    }),
    page: Joi.number().min(1).default(1).optional(),
    limit: Joi.number().min(1).max(100).default(10).optional(),
});

const fillInfoParams = Joi.object({
  taskId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Template Id must be a string.',
    'string.length': 'Template Id must be 24 characters.',
    'string.hex': 'Template Id must be a valid hex string.',
    'any.required': 'Template Id is required.'
  }),
  clientId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Client Id must be a string.',
    'string.length': 'Client Id must be 24 characters.',
    'string.hex': 'Client Id must be a valid hex string.',
    'any.required': 'Client Id is required.'
  })
});

const fillFieldsBody = Joi.object({
  clientId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Client Id must be a string.',
    'string.length': 'Client Id must be 24 characters.',
    'string.hex': 'Client Id must be a valid hex string.',
    'any.required': 'Client Id is required.'
  }),
  fields: Joi.array().items(
    Joi.object({
      fieldId: Joi.string().length(24).hex().required().messages({
        'string.base': 'Field Id must be a string.',
        'string.length': 'Field Id must be 24 characters.',
        'string.hex': 'Field Id must be a valid hex string.',
        'any.required': 'Field Id is required.'
      }),
      value: Joi.string().required().messages({
        'string.base': 'Value must be a string.',
        'any.required': 'Value is required.'
      })
    })
  ).min(1).required().messages({
    'array.base': 'Fields must be an array.',
    'array.min': 'At least one field must be provided.',
    'any.required': 'Fields are required.'
  })
});

const sendReminderBody = Joi.object({
  taskId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Task Id must be a string.',
    'string.length': 'Task Id must be 24 characters.',
    'string.hex': 'Task Id must be a valid hex string.',
    'any.required': 'Task Id is required.'
  })
});

const cancelTaskBody = Joi.object({
  taskId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Task Id must be a string.',
    'string.length': 'Task Id must be 24 characters.',
    'string.hex': 'Task Id must be a valid hex string.',
    'any.required': 'Task Id is required.'
  })
});

const getTracksQuery = Joi.object({
  page: Joi.number().min(1).default(1).optional().messages({
    'number.base': 'Page must be a number.',
    'number.min': 'Page must be at least 1.',
  }),
  limit: Joi.number().min(1).max(100).default(10).optional().messages({
    'number.base': 'Limit must be a number.',
    'number.min': 'Limit must be at least 1.',
    'number.max': 'Limit cannot exceed 100.',
  }),
  status: Joi.string().valid('sent', 'scheduled', 'viewed', 'signed', 'canceled').optional().messages({
    'string.base': 'Status must be a string.',
    'any.only': 'Status must be one of: sent, scheduled, viewed, signed, canceled.',
  }),
  search: Joi.string().trim().allow('').optional().messages({
    'string.base': 'Search must be a string.',
  }),
    from: Joi.string().trim().allow('').optional().messages({
        'string.base': 'From must be a string.',
    }),
    to: Joi.string().trim().allow('').optional().messages({
        'string.base': 'To must be a string.',
    }),
});

export const createBatchClientsSchema = Joi.object({
  jobId: Joi.string().required(),
});

export const createBulkTasksSchema = Joi.object({
  templateId: Joi.string()
    .length(24)
    .hex()
    .required()
    .messages({
      'string.base': 'Template ID must be a string.',
      'string.length': 'Template ID must be 24 characters.',
      'string.hex': 'Template ID must be a valid hex string.',
      'any.required': 'Template ID is required.',
    }),
  jobId: Joi.string()
    .required()
    .messages({
      'string.base': 'Job ID must be a string.',
      'any.required': 'Job ID is required.',
    }),
});

export const batchProgressSchema = Joi.object({
  jobId: Joi.string()
    .required()
    .messages({
      'string.base': 'Job ID must be a string.',
      'any.required': 'Job ID is required.',
    }),
});

const fileNameSchema = Joi.object({
    name: Joi.string()
        .required()
        .trim()
        .min(1)
        .max(250)
        .pattern(/^[a-zA-Z0-9\s\-_]+(\.[a-zA-Z0-9]+)?$/)
        .messages({
            'string.empty': 'File name cannot be empty',
            'string.min': 'File name must be at least {#limit} character long',
            'string.max': 'File name must be less than {#limit} characters',
            'string.pattern.base': 'File name can only contain letters, numbers, spaces, hyphens (-) and underscores (_)',
            'any.required': 'File name is required'
        })
})

const changePassword = Joi.object({
  previousPassword: Joi.string().min(6).max(20).required().messages({
    "string.base": "Previous password should be a string",
    "string.min": "Previous password should have a minimum length of 6",
    "string.max": "Previous password should have a maximum length of 20",
    "any.required": "Previous password is required",
  }),
  newPassword: Joi.string().min(6).max(20).required().messages({
    "string.base": "New password should be a string",
    "string.min": "New password should have a minimum length of 6",
    "string.max": "New password should have a maximum length of 20",
    "any.required": "New password is required",
  }),
});

const getTemplatesWithFolders = getClientsSchema

const getTemplates = getClientsSchema

const getTaskById = Joi.object({
  taskId: Joi.string().length(24).hex().required().messages({
    'string.base': 'Task Id must be a string.',
    'string.length': 'Task Id must be 24 characters.',
    'string.hex': 'Task Id must be a valid hex string.',
    'any.required': 'Task Id is required.'
  })
});

const updateAsReadNotifications = Joi.object({
    notificationIds: Joi.array().items(
        Joi.string()
            .required()
            .length(24)
            .pattern(/^[0-9a-fA-F]{24}$/)
            .messages({
        'string.base': 'Notification Id must be a string.',
        'string.length': 'Notification Id must be 24 characters.',
        'string.hex': 'Notification Id must be a valid hex string.',
        'string.pattern.base': 'Notification Id must be a valid ObjectId.',
        'any.required': 'Notification Id is required.'
    }))
})

const checkout = Joi.object({
    packageId: Joi.string().length(24).hex().required().messages({
        'string.base': 'Package Id must be a string.',
        'string.length': 'Package Id must be 24 characters.',
        'string.hex': 'Package Id must be a valid hex string.',
        'any.required': 'Package Id is required.'
    }),
    language: Joi.string().valid(...Object.values(LANGUAGE)).optional(),
    coinId: Joi.number().valid(...Object.values(COIN_SYMBOL)).optional()
})

const paymentHistory = Joi.object({
    page: Joi.number().min(1).default(1).required(),
    limit: Joi.number().min(1).max(100).default(10).required(),
});

export const ValidationSchemas = {
  id,
  signup,
  login,
  editFolder,
  verifyEmail,
  createClient,
  createFolder,
  createTask,
  getFileSchema,
  getFolderSchema,
  getFolderFilerSchema,
  createTemplate,
  getClientsSchema,
  getClientsByTypeAndNameSchema,
  fillInfoParams,
  fillFieldsBody,
  sendReminderBody,
  cancelTaskBody,
  getTracksQuery,
  createBatchClientsSchema,
  createBulkTasksSchema,
  batchProgressSchema,
  fileNameSchema,
  getTemplatesWithFolders,
  changePassword,
  getTemplates,
  getTaskById,
  updateAsReadNotifications,
  checkout,
  paymentHistory
};
