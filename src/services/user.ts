import { User } from "@prisma/client";
import { CustomError } from "../utils/customError";
import { USER_RESPONSE_MSG } from "../utils/consts/responseMsg";
import { RESPONSE_MSG_CODE } from "../utils/consts/reponse";
import bcrypt from "bcryptjs";
import { prisma } from "../config/db";

const getUser = (userData: User | null) => {
  if (userData) {
    return userData;
  }
  return new CustomError(
    USER_RESPONSE_MSG.ERR_GETTING_USER,
    RESPONSE_MSG_CODE.INTERNAL_SERVER_ERROR,
    true
  );
};

const changePassword = async (
  userId: string,
  previousPassword: string,
  newPassword: string
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return new CustomError(
      USER_RESPONSE_MSG.ERR_GETTING_USER,
      RESPONSE_MSG_CODE.NOT_FOUND,
      true
    );
  }
  const isPasswordCorrect = await bcrypt.compare(
    previousPassword,
    user.password
  );
  if (!isPasswordCorrect) {
    return new CustomError(
      "Previous password is incorrect",
      RESPONSE_MSG_CODE.BAD_REQUEST,
      true
    );
  }
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
  return { message: "Password changed successfully" };
};

export const UserService = {
  getUser,
  changePassword,
};
