import con from '../db/db.js';
//===== getNewOrder =====
export const getNewOrder = async (req, res) => {
  try {
    const { userid } = req.query;

    if (!userid) {
      return res.status(400).json({ status: false, error: "userid is required" });
    }

    // ✅ Rider details
    const sqlDeliveryBoy = `
      SELECT * 
      FROM hr_delivery_boy 
      WHERE userid = ? 
      ORDER BY create_time DESC 
      LIMIT 1
    `;
    const [deliveryBoy] = await con.query(sqlDeliveryBoy, [userid]);

    // ✅ Order counts (only today’s)
    const sqlCounts = `
      SELECT 
        COUNT(*) AS totalorder,
        SUM(CASE WHEN status = 4 THEN 1 ELSE 0 END) AS totalcomporder,
        SUM(CASE WHEN status < 4 THEN 1 ELSE 0 END) AS totalpendingorder
      FROM hr_order     
      WHERE delivery_id = ? 
        AND created_time >= CURDATE()
        AND created_time < CURDATE() + INTERVAL 1 DAY
    `;
    const [resultsring] = await con.query(sqlCounts, [userid]);

    // ✅ Rider online status
    const sqlonline = `SELECT is_online FROM hr_users WHERE id=?`;
    const [resultsonline] = await con.query(sqlonline, [userid]);

    // ✅ Today’s earning
    const sqlEarning = `
      SELECT COALESCE(SUM(delivery_amount), 0) AS todayEarning
      FROM hr_order
      WHERE delivery_id = ? 
        AND status = 4 
        AND created_time >= CURDATE()
        AND created_time < CURDATE() + INTERVAL 1 DAY
    `;
    const [earningResult] = await con.query(sqlEarning, [userid]);

    // ✅ This week’s earning
    const sqlWeekEarning = `
      SELECT COALESCE(SUM(delivery_amount), 0) AS weekEarning
      FROM hr_order
      WHERE delivery_id = ?
        AND status = 4
        AND YEARWEEK(created_time, 1) = YEARWEEK(CURDATE(), 1)
    `;
    const [weekResult] = await con.query(sqlWeekEarning, [userid]);

    // ✅ Today’s orders list
    const sqlOrders = `
      SELECT 
        o.oid as id,
        o.full_name AS customerName,
        o.mobile AS customerPhone,
        o.shipping_address AS location,
        COALESCE(SUM(oi.quantity), 0) AS items, 
        o.total_amount AS amount,
        o.delivery_amount AS driverEarnings,
        o.status,
        o.created_time AS createdTime
      FROM hr_order o
      LEFT JOIN hr_order_item oi ON oi.order_id = o.oid
      WHERE o.delivery_id = ? 
        AND o.created_time >= CURDATE()
        AND o.created_time < CURDATE() + INTERVAL 1 DAY
      GROUP BY o.oid
      ORDER BY o.created_time DESC
    `;
    const [orders] = await con.query(sqlOrders, [userid]);

    return res.json({
      status: true,
      rider: deliveryBoy[0] ?? null,
      totalorder: resultsring[0]?.totalorder ?? 0,
      totalcomporder: resultsring[0]?.totalcomporder ?? 0,
      totalpendingorder: resultsring[0]?.totalpendingorder ?? 0,
      rideronline: resultsonline[0]?.is_online ?? null,
      todayEarning: earningResult[0]?.todayEarning ?? 0,
      weekEarning: weekResult[0]?.weekEarning ?? 0,
      orders: orders ?? []
    });

  } catch (error) {
    console.error("Server error:", error);
    res.status(500).json({ status: false, error: "Internal server error" });
  }
};


export const updateDutyStatus = async (req, res) => {
  try {
    const { userid, is_online } = req.body;

    if (!userid) {
      return res.status(400).json({ status: false, message: "userid required" });
    }

    const sql = `UPDATE hr_users SET is_online=? WHERE id=?`;
    const [result] = await con.query(sql, [is_online, userid]);

    if (result.affectedRows > 0) {
      res.json({ status: true, message: "Duty status updated" });
    } else {
      res.json({ status: false, message: "User not found" });
    }
  } catch (err) {
    console.error("updateDutyStatus error:", err);
    res.status(500).json({ status: false, message: "Internal server error" });
  }
};



//===== Accept Order =====
export const orderAccept = async (req, res) => {
  let connection;

  try {
    const { orderId, userId, latitude, longitude } = req.body;

    if (!orderId || !userId) {
      return res.status(400).json({
        status: false,
        message: 'orderId and userId are required',
      });
    }

    // Get a connection from the pool
    connection = await con.getConnection();
    await connection.beginTransaction();

    // 1️⃣ Atomic update: accept only if still unassigned
    const [activateResult] = await connection.query(
      `UPDATE hr_order 
       SET delivery_id = ?, 
           delivery_accept_latitude = ?, 
           delivery_accept_longitude = ? 
       WHERE oid = ? 
         AND status = '2' 
         AND delivery_id = '0'`,
      [userId, latitude || null, longitude || null, orderId]
    );

    if (activateResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({
        status: false,
        message: 'Order already accepted or invalid',
      });
    }

    // 2️⃣ Delete old delivery boy entries (if any)
    await connection.query(
      `DELETE FROM hr_delivery_boy WHERE orderid = ?`,
      [orderId]
    );

    // 3️⃣ Commit transaction
    await connection.commit();

    // 4️⃣ Success response
    return res.json({
      status: true,
      message: 'Order accepted successfully',
    });

  } catch (err) {
    console.error('❌ Error in orderAccept:', err);
    if (connection) await connection.rollback();
    return res.status(500).json({ status: false, message: 'Server error' });
  } finally {
    if (connection) connection.release(); // Release connection back to pool
  }
};


export const orderReject = async (req, res) => {
  try {
    const { userId, orderId } = req.body;

    if (!userId || !orderId) {
      return res.status(400).json({ status: false, error: "userId and orderId are required" });
    }

    const sql = `DELETE FROM hr_delivery_boy WHERE userid = ? AND orderid = ?`;

    console.log("SQL:", sql, "Params:", [userId, orderId]);

    const [result] = await con.query(sql, [userId, orderId]);

    if (result.affectedRows > 0) {
      return res.json({ status: true, message: "Order rejected successfully" });
    } else {
      return res.json({ status: false, message: "No matching record found" });
    }

  } catch (error) {
    console.error("Server error:", error);
    res.status(500).json({ status: false, error: "Internal server error" });
  }
};

export const getVendorLoaction = async (req, res) => {
  try {
    const { orderId } = req.query;

    if (!orderId) {
      return res.status(400).json({ status: false, error: 'orderId is required' });
    }

   

    const [rows] = await con.execute(`
      SELECT latitude, longitude 
      FROM hr_users 
      WHERE id = (
        SELECT vendor_id 
        FROM hr_order 
        WHERE oid = ?
      )
    `, [orderId]);

    if (rows.length === 0) {
      return res.status(404).json({ status: false, error: 'Vendor not found' });
    }

    return res.status(200).json({ status: true, data: rows[0] });

  } catch (error) {
    console.error("Server error:", error);
    res.status(500).json({ status: false, error: "Internal server error" });
  }
};