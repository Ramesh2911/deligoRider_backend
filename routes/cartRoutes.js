import express from 'express';
import {
   getMyCart,
} from '../controllers/addressController.js';

const cartRoutes = express.Router();
cartRoutes.get('/getmycart', getMyCart);

export default cartRoutes;