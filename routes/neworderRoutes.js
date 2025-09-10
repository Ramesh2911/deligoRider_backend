import express from 'express';
import {
   getNewOrder,
   getVendorLoaction,
   orderAccept,
   orderReject,
   updateDutyStatus
} from '../controllers/neworderController.js';

const neworderRoutes = express.Router();
neworderRoutes.get('/getneworder', getNewOrder);
neworderRoutes.post('/orderreject', orderReject);
neworderRoutes.post('/orderaccept', orderAccept);
neworderRoutes.post('/updateDutyStatus', updateDutyStatus);
neworderRoutes.get('/getvendorloaction', getVendorLoaction);
export default neworderRoutes;