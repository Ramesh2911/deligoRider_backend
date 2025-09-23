import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../config/awsConfig.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import jwt from "jsonwebtoken";

async function getImageUrl(key) {
  if (!key) return null;
  const cleanedKey = key.replace(/^https?:\/\/[^/]+\/[^/]+\//, "");

  const command = new GetObjectCommand({
    Bucket: "deligo.image",
    Key: cleanedKey, 
  });

  return await getSignedUrl(s3, command, { expiresIn: 3600 });
}


// ===== admin cookie =======
export const adminCookie = async (jwt_secret, user, res, message) => {
    const expiresIn = 30 * 24 * 60 * 60 * 1000;
    const token = jwt.sign(
        {
            id: user.id,
            email: user.email
        },
        jwt_secret,
        { expiresIn: '30d' }
    );

    const expiresAt = new Date(Date.now() + expiresIn);

     const profile_picture = await getImageUrl(user.profile_picture);

    res.status(200)
        .cookie('admin_token', token, {
            httpOnly: true,
            maxAge: expiresIn,
            sameSite: 'none',
            secure: true
        })
        .json({
            status: true,
            message: message,
            user: {
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role_id || '',
                userid: user.id || '',
                profile_picture,
                prefix: user.prefix || '', 
                email: user.email,
                country_id:user.country_id,
                country_code:user.country_code,
                mobile:user.mobile,
                address:user.address,
                pincode:user.pincode,
                is_online:user.is_online,
                token: token,
                token_expires_at: expiresAt.toISOString()
            }
        });
};
