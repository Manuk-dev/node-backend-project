import express from "express";

import {PackageController} from "../controllers/package";

const packageRouter = express.Router();

packageRouter.get("/", PackageController.getPackages)

export default packageRouter;