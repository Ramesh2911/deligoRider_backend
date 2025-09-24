import express from 'express';
import multer from "multer";
import { verifyToken } from '../middleware/auth.js';
const upload = multer({ storage: multer.memoryStorage() });

import {
   createuser,
   getCountries,
   login,
   logout,
   sendResetOtp,
   resendResetOtp,
   verifyResetOtp,
   resetPassword,
   changePassword
} from '../controllers/authController.js';

const authRoutes = express.Router();
authRoutes.post('/login', login);
authRoutes.post('/logout', verifyToken, logout);
authRoutes.post('/reset-password-otp', sendResetOtp);
authRoutes.post('/resend-reset-otp', resendResetOtp);
authRoutes.post('/verify-reset-otp', verifyResetOtp);
authRoutes.put('/reset-password', resetPassword);
authRoutes.post("/createuser", upload.single("profile_image"), createuser);
authRoutes.get('/country-list', getCountries);
authRoutes.put("/change-password", verifyToken, changePassword);


export default authRoutes;