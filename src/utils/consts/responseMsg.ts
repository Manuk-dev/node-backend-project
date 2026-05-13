export const PDF_RESPONSE_MSG = {
    PDF_FILE_NOT_PROVIDED: 'Pdf file not provided',
    PDF_FILE_SENT_SUCCESSFULLY: 'Pdf file sent successfully',
    PROVIDE_ALL_REQUIRED_FIELDS: 'Please provide all required fields',
}

export const AUTH_RESPONSE_MSG = {
    UNAUTHORIZED: 'Authorization denied',
    SIGNUP_SUCCESS: 'You was signed up successfully, please check your email !',
    EXISTING_USER: 'User with this email already exists',
    EXISTING_EMAIL_USER: 'User with this email already exists. Please use your email and password to login.',
    ERROR_SIGNUP: 'Error while signing up the user.',
    ERROR_VERIFY_EMAIL: 'Error while verifiing the user.',
    USER_NOT_FOUND: 'User not found.',
    USER_NOT_VERIFIED: 'User is not verified',
    ERROR_SIGN_IN: 'Error signing in the user.',
    INCORRECT_PASSWORD: 'Password is incorrect',
    SIGN_IN_SUCCESSFUL: 'Signed in successfully.',
    VERIFY_SUCCESSFUL: 'User verified successfully'
}

export const USER_RESPONSE_MSG = {
    GET_USER_SUCCESS: 'User retrieved successfully',
    ERR_GETTING_USER: 'Error while getting user.'
}

export const CLIENT_RESPONSE_MSG = {
    CLIENT_NOT_FOUND: 'Client not found',
    CREATE_SUCCESS: 'Client created successfully',
    CREATE_ERROR: 'Error creating client',
    EXISTING_CLIENT: 'Client with phone number/email already exists',
    GET_CLIENTS_SUCCESS: 'Clients retrieved successfully',
    GET_CLIENTS_ERROR: 'Error while getting clients',
    GET_CLIENTS_BY_TYPE_SUCCESS: 'Clients filtered by type and name retrieved successfully',
    CREATE_BATCH_CLIENTS_SUCCESS: 'Success creating clients',
    CREATE_BATCH_CLIENTS_ERROR: 'Error while creating batch users',
    DELETE_CLIENT_SUCCESS: 'Client deleted successfully',
    DELETE_CLIENT_ERROR: 'Error deleting client',
    EDIT_CLIENT_SUCCESS: 'Client edited successfully',
    EDIT_CLIENT_ERROR: 'Error editing client',
    DOWNLOAD_TEMPLATE_SUCCESS: 'Template downloaded successfully',
    DOWNLOAD_TEMPLATE_ERROR: 'Error downloading template',
}

export const FILE_RESPONSE_MSG = {
    GET_FILES_ERROR: 'Error while getting files',
    GET_FILES_SUCCESS: 'Files retrieved successfully',
}

export const VALIDATION_MESSAGES = {
    ERROR_VALIDATION_DATA: 'Error while validating data'
}

export const FOLDER_RESPONSE_MSG = {
    FOLDER_NOT_FOUND: 'Folder not found',
    EDIT_FOLDER_ERROR: 'Error editing folder',
    ERROR_GET_FOLDERS: 'Error while getting folders',
    EDIT_FOLDER_SUCCESS: 'Folder edited successfully',
    ERROR_CREATE_FOLDER: 'Error while creating folder',
    ERROR_DELETE_FOLDER: 'Error while deleting folder',
    SUCCESS_CREATE_FOLDER: 'Folder created successfully',
    SUCCESS_DELETE_FOLDER: 'Folder deleted successfully',
    SUCCESS_GET_FOLDERS: 'Folders retrieved successfully'
}

export const TEMPLATE_RESPONSE_MSG = {
    TEMPLATE_FILE_NOT_PROVIDED: 'Template file not provided',
    ERROR_CREATING_TEMPLATE: "Error creating template",
    ERROR_GETTING_TEMPLATE: 'Error getting template',
    TEMPLATE_CREATED_SUCCESSFULLY: 'Template created successfully',
    TEMPLATE_RETRIEVED_SUCCESSFULLY: 'Template retrieved successfully',
    TEMPLATES_RETRIEVED_SUCCESSFULLY: 'Templates retrieved successfully',
    TEMPLATE_DELETED_SUCCESSFULLY: 'Template deleted successfully',
    TEMPLATE_NOT_FOUND: 'Template not found',
    ERROR_GETTING_TEMPLATES: 'Error getting templates',
    ERROR_DELETING_TEMPLATE: 'Error deleting template',
    ERROR_GETTING_TEMPLATE_FILL_INFO: 'Error fetching fill info.',
    PROVIDE_ALL_REQUIRED_FIELDS: 'Please provide all required fields',
    EDIT_TEMPLATE_ERROR: 'Error editing file',
    GET_TEMPLATES_ERROR: 'Error while getting files',
    EDIT_TEMPLATE_SUCCESS: 'Template edited successfully',
    DELETE_TEMPLATE_ERROR: 'Error while deleting file',
    DELETE_TEMPLATE_SUCCESS: 'Template deleted successfully',
    GET_TEMPLATE_SUCCESS: 'Template retrieved successfully',
    EXISTING_TEMPLATE: 'Template with this name already exists',
}

export const TASK_RESPONSE_MSG = {
    TASK_FILE_NOT_PROVIDED: 'Task file not provided',
    TASK_CREATED_SUCCESSFULLY: 'Task created successfully',
    ERROR_CREATING_TASK: 'Error creating task',
    TASK_FIELDS_FILLED_SUCCESSFULLY: 'Fields filled successfully.',
    ERROR_FILLING_FIELDS: 'Error filling fields.',
    TASK_FILL_INFO_SUCCESS: 'Fill info fetched successfully.',
    ERROR_GETTING_TASK: 'Error getting task',
    REMINDER_SENT_SUCCESSFULLY: 'Reminder sent successfully',
    ERROR_SENDING_REMINDER: 'Error sending reminder',
    TASK_NOT_FOUND: 'Task not found',
    CLIENT_NOT_FOUND: 'Client not found',
    CLIENT_NOT_ASSOCIATED_WITH_TASK: 'Client is not associated with this task',
    SENDER_NOT_FOUND: 'Sender information not found',
    MISSING_TASK_ID: 'Task ID is required',
    TASK_CANCELED_SUCCESSFULLY: 'Task canceled successfully',
    ERROR_CANCELING_TASK: 'Error canceling task',
    TASK_ALREADY_CANCELED: 'Task is already canceled',
    TASK_ALREADY_COMPLETED: 'Task is already completed',
    TRACKS_RETRIEVED_SUCCESSFULLY: 'Tracks retrieved successfully',
    ERROR_GETTING_TRACKS: 'Error getting tracks',
    TRACK_NOT_FOUND: 'Track not found',
    BULK_TASKS_CREATED_SUCCESSFULLY: 'Bulk tasks created successfully',
    ERROR_CREATING_BULK_TASKS: 'Error creating bulk tasks',
    CSV_FILE_NOT_PROVIDED: 'CSV file not provided for bulk task creation',
    TEMPLATE_ID_REQUIRED: 'Template ID is required',
    JOB_ID_REQUIRED: 'Job ID is required for progress tracking',
    TEMPLATE_NOT_FOUND: 'Template not found',
    NO_CLIENTS_FOUND: 'No clients found in CSV file',
    CLIENT_MISSING_CONTACT: 'Client must have either email or WhatsApp',
    FAILED_TO_CREATE_TASK: 'Failed to create task',
    FAILED_TO_CREATE_BULK_TASKS: 'Failed to create bulk tasks',
    BULK_TASKS_COMPLETED: 'Bulk task creation completed',
    TASK_RETRIEVED_SUCCESSFULLY: 'Task retrieved successfully',
    FILL_PDF_GENERATED_SUCCESSFULLY: 'Filled PDF generated successfully',
    ERROR_GENERATING_FILL_PDF: 'Error generating filled PDF',
    DOCUMENT_NOT_SIGNED: 'Document is not fully signed. All fields must be completed before generating the filled PDF.',
}

export const BATCH_RESPONSE_MSG = {
    BATCH_PROGRESS_RETRIEVED_SUCCESSFULLY: 'Batch progress retrieved successfully',
    NO_PROGRESS_FOUND: 'No progress found for job',
    ERROR_GETTING_BATCH_PROGRESS: 'Failed to get batch progress',
    JOB_ID_REQUIRED: 'Job ID is required',
    INTERNAL_SERVER_ERROR: 'Internal server error',
}

export const SHARED_MESSAGES = {
    ACCESS_DENIED: 'Access denied'
}

export const DASHBOARD_RESPONSE_MSG = {
    DASHBOARD_SUMMARY_FETCHED_SUCCESSFULLY: 'Dashboard summary fetched successfully',
    ERROR_FETCHING_DASHBOARD_SUMMARY: 'Error fetching dashboard summary',
}

export const NOTIFICATIONS_RESPONSE_MSG = {
    NOT_FOUND_NOTIFICATIONS: 'Notifications not found',
    SUCCESS_UPDATE_AS_READ_NOTIFICATIONS: 'Notifications updated successfully',
    ERROR_UPDATE_AS_READ_NOTIFICATIONS: 'Error updating Notifications',
    GET_USER_NOTIFICATIONS_SUCCESS: 'User notifications retrieved successfully',
    ERROR_GETTING_USER_NOTIFICATIONS: 'Error getting user notifications',
}

export const PACKAGE_RESPONSE_MSG = {
    PACKAGE_NOT_FOUND: "Package not found",
    GETTING_PACKAGES_ERROR: "Error getting packages",
    GETTING_PACKAGES_SUCCESS: "Packages retrieved successfully"
}

export const PAYMENT_RESPONSE_MSG = {
    FOLDER_NOT_FOUND: 'Folder not found',
    CREATE_CHECKOUT_SESSION_SUCCESS: "Checkout session created successfully",
    CREATE_CHECKOUT_SESSION_ERROR: "Error while creating checkout session",
    PAYMENT_HISTORY_ERROR: "Error while getting payment history"
}

export const WEBHOOK_RESPONSE_MSG = {
    PAYMENT_WEBHOOK_EVENT_SUCCESS: "Payment Webhook event triggered successfully",
}

export const SUBSCRIPTION_RESPONSE_MSG = {
    INACTIVE_SUBSCRIPTION: "User do not have active subscription",
    DOCUMENT_LIMIT_REACHED: "User subscription document limit has been reached",
    CONTACT_LIMIT_REACHED: "User subscription contact limit has been reached",
    CONTACT_DOCUMENT_LIMIT_REACHED: "User subscription contact and document limit has been reached",
    TIME_EXPIRED: "User subscription time has expired",
}