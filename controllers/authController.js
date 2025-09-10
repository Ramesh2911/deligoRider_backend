import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import multer from "multer";
import con from '../db/db.js';
import { adminCookie } from '../utils/cookies.js';
dotenv.config();
// Storage engine (files will go inside /uploads)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // make sure uploads/ exists
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

export const upload = multer({ storage });

// =====login======
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: false,
        message: 'Email and password are required',
      });
    }

    const [rows] = await con.query(
      `SELECT * FROM hr_users WHERE role_id='6' and is_active='Y' AND hr_users.email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        status: false,
        message: 'Invalid credentials',
      });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        status: false,
        message: 'Invalid credentials',
      });
    }

    const fullname = `${user.first_name} ${user.last_name}`;

    const responseData = {
      status: 'success',
      role: user.role_id,
      userid: user.id,
      profileimage: user.profile_picture,
      prefix: user.prefix,
      fmname: user.first_name,
      lmname: user.last_name,
      email: user.email,
      mobile: user.mobile,
    };

    adminCookie(process.env.JWT_SECRET, user, res, `${fullname} logged in`);

  } catch (error) {
    console.error('Login Error:', error.message);
    return res.status(500).json({
      status: false,
      message: 'Server error',
    });
  }
};

//======logout======
export const logout = async (req, res) => {
  try {
    res.clearCookie('admin_token', {
      httpOnly: true,
      sameSite: 'none',
      secure: true
    });

    return res.status(200).json({
      status: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout Error:', error.message);
    res.status(500).json({
      status: false,
      message: 'Server error during logout',
    });
  }
};

//======country list ======
export const getCountries = async (req, res) => {
  try {
    const [rows] = await con.query(
      `SELECT * FROM hr_countries WHERE phonecode > 0 AND is_active = '1' ORDER BY hr_countries.name DESC`
    );

    return res.status(200).json({
      status: true,
      message: 'Active countries fetched successfully',
      data: rows,
    });
  } catch (error) {
    console.error('Get Active Countries Error:', error.message);
    return res.status(500).json({
      status: false,
      message: 'Server error while fetching active countries',
    });
  }
};

export const createuser = async (req, res) => {
  let response = { status: false, message: "" };

  try {
    const {
      prefix,
      firstname,
      lastname,
      email,
      password,
      address,
      zipcode,
      countryid,
      areacode,
      phone,
      latitude,
      longitude,
      passport,
      niftaxnumber,
    } = req.body;

    console.log("📩 Incoming body:", req.body);
    console.log("📷 Uploaded file:", req.file);

    if (!firstname || !lastname || !email || !password) {
      return res.json({ status: false, message: "Missing required fields" });
    }

    // ✅ Check if email exists
    const [rows] = await con.query("SELECT id FROM hr_users WHERE email = ?", [email]);
    if (rows.length > 0) {
      return res.json({ status: false, message: "Email already exists" });
    }

    // ✅ Hash password before storing
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ Insert into hr_users
    const [result] = await con.query(
      `INSERT INTO hr_users
       (prefix, first_name, last_name, password, email, country_id, country_code, mobile, address, pincode, latitude, longitude, role_id, built_in, exclude, profile_picture, passport, nif_tax_number, vehicle_type, is_login_active, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 6, 0, 0, ?, ?, ?, 0, 'Y', 'Y')`,
      [
        prefix || "",
        firstname,
        lastname,
        hashedPassword,
        email,
        countryid || "",
        areacode || "",
        phone || "",
        address || "",
        zipcode || "",
        latitude || null,
        longitude || null,
        req.file ? req.file.filename : "", // multer saves filename
        passport || "",
        niftaxnumber || "",
      ]
    );

    const userId = result.insertId;

    response.status = true;
    response.userid = userId;
    response.message = "Created successfully.";
    return res.json(response);

  } catch (err) {
    console.error(err);
    response.status = false;
    response.message = err.message;
    return res.json(response);
  }
};
