import AWS from "aws-sdk";
import { CustomError } from "./customError";
import { RESPONSE_MSG_CODE } from "./consts/reponse";
import logger from "./logger";

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || "us-east-1",
});

const s3 = new AWS.S3();
const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

if (!BUCKET_NAME) {
  throw new Error("AWS_S3_BUCKET_NAME environment variable is required");
}

export const uploadToS3 = async (
  fileBuffer: Buffer,
  key: string,
  contentType: string
): Promise<string> => {
  try {
    logger.debug(`S3 UTILS: Uploading file to S3 with key: ${key}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      ACL: "private",
    };

    const result = await s3.upload(params).promise();

    logger.debug(`S3 UTILS: File uploaded successfully to ${result.Location}`);
    return result.Location;
  } catch (error) {
    logger.error(`S3 UTILS: Error uploading file to S3: ${error}`);
    throw new CustomError(
      "Failed to upload file to S3",
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  try {
    logger.debug(`S3 UTILS: Deleting file from S3 with key: ${key}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
    };

    await s3.deleteObject(params).promise();

    logger.debug(`S3 UTILS: File deleted successfully from S3`);
  } catch (error) {
    logger.error(`S3 UTILS: Error deleting file from S3: ${error}`);
    throw new CustomError(
      "Failed to delete file from S3",
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

export const getSignedUrl = async (
  key: string,
  expiresIn: number = 3600
): Promise<string> => {
  try {
    logger.debug(`S3 UTILS: Generating signed URL for key: ${key}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
      Expires: expiresIn,
    };

    const signedUrl = await s3.getSignedUrlPromise("getObject", params);

    logger.debug(`S3 UTILS: Signed URL generated successfully`);
    return signedUrl;
  } catch (error) {
    logger.error(`S3 UTILS: Error generating signed URL: ${error}`);
    throw new CustomError(
      "Failed to generate signed URL",
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};

export const extractS3KeyFromUrl = (s3Url: string): string => {
  logger.debug(`S3 UTILS: Extracting key from URL: ${s3Url}`);
  
  try {
    const urlObj = new URL(s3Url);
    let key = urlObj.pathname.startsWith("/")
      ? urlObj.pathname.slice(1)
      : urlObj.pathname;

    if (key.startsWith(BUCKET_NAME + '/')) {
      key = key.substring(BUCKET_NAME.length + 1);
    }
    
    logger.debug(`S3 UTILS: Extracted key: ${key}`);
    return decodeURIComponent(key);
  } catch (error) {
    logger.error(`S3 UTILS: Error extracting key from URL: ${s3Url}`, error);
    throw new CustomError(
      "Invalid S3 URL format",
      RESPONSE_MSG_CODE.BAD_REQUEST,
      true
    );
  }
};

export const downloadFromS3 = async (key: string): Promise<Buffer> => {
  try {
    logger.debug(`S3 UTILS: Downloading file from S3 with bucket: ${BUCKET_NAME}, key: ${key}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
    };

    const result = await s3.getObject(params).promise();

    if (!result.Body) {
      throw new CustomError(
        "File not found in S3",
        RESPONSE_MSG_CODE.NOT_FOUND,
        true
      );
    }

    logger.debug(`S3 UTILS: File downloaded successfully from S3`);
    return result.Body as Buffer;
  } catch (error) {
    logger.error(`S3 UTILS: Error downloading file from S3 with bucket: ${BUCKET_NAME}, key: ${key}: ${error}`);
    if (error instanceof CustomError) {
      throw error;
    }
    throw new CustomError(
      "Failed to download file from S3",
      RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
      true
    );
  }
};