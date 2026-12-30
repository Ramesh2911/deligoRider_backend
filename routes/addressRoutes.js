import express from 'express';
import {
import { createRequire } from 'module';

var require = createRequire(import.meta.url);
var module = { exports: {} };

   getAddress,
   updateAddress
}
   from '../controllers/addressController.js';

const addressRoutes = express.Router();
addressRoutes.get('/address/:user_id', getAddress);
addressRoutes.put('/address/:user_id/:id', updateAddress);

