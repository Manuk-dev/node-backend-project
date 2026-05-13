import express from 'express';
import { DashboardController } from '../controllers/dashboard';

const dashboardRouter = express.Router();

dashboardRouter.get('/summary', DashboardController.getSummary);

export default dashboardRouter; 