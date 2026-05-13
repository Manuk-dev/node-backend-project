import { User, Subscription } from "@prisma/client";

declare module "express-serve-static-core" {
  interface Request {
    user?: User;
    subscription?: Subscription
  }
}