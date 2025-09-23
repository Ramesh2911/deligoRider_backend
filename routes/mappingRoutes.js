import express from 'express';
import {
   getDeliveryLocation,
}
   from '../controllers/mappingController.js';

const mappingRoutes = express.Router();
mappingRoutes.get('/getDeliveryLocation', getDeliveryLocation);

export default mappingRoutes;