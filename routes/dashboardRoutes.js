import express from 'express';
import {
   dutyStats,
   updateRidertatus
} from '../controllers/dashboardController.js';

const dashboardRoutes = express.Router();
dashboardRoutes.get('/duty-stats', dutyStats);
dashboardRoutes.put('/rider-status', updateRidertatus);

export default dashboardRoutes;
