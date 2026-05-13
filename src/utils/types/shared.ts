export interface JwtPayloadITF {
    userId: string;
}

export interface CreateUserITF {
    name: string;
    surname: string;
    email: string;
    phoneNumber: string;
    password: string;
}

export interface CreateClientITF {
    name: string;
    email?: string;
    whatsApp?: string;
}

interface FieldDataITF {
    label: string;
    type: 'signature' | 'date' | 'checkbox' | 'freeText';
    x: number;
    y: number;
    width: number;
    height: number;
    receiverId: string;
    sendType?: 'email' | 'whatsApp';
    page: number
}

export interface CreateTaskRequestITF {
    taskName: string;
    fields: FieldDataITF[];
    sentTime?: string;
}

export interface CreateTemplateDataITF {
    templateName: string,
    fields: FieldDataITF[],
    folderId: string;
    file: Express.Multer.File
}

export interface TemplateFileITF {
    id: string;
    name: string;
    path: string;
}

export interface TemplateFieldITF {
    id: string;
    label: string;
    type: 'signature' | 'date' | 'checkbox' | 'freeText';
    height: number;
    width: number;
    x: number;
    y: number;
    receiverId?: string;
    templateId?: string;
    value?: string;
    taskId?: string;
    page: number
}

export interface TemplateITF {
    id: string;
    fileId: string;
    folderId: string;
    name: string;
    file: TemplateFileITF;
    fields: TemplateFieldITF[];
}

export interface FolderITF {
    id: string;
    name: string;
    createdAt: Date;
    templates: TemplateITF[];
}

export interface FolderWithTemplatesITF {
    id: string;
    name: string;
    createdAt: Date;
    templates: TemplateITF[];
}

export interface IEditClient {
    name: string
}

export interface IEditTemplate {
    name: string
}