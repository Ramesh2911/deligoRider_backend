import con from "../db/db.js";

export const getDeliveryLocation = async (req, res) => {
  try {
    const { orderId } = req.query;

    if (!orderId) {
      return res.status(400).json({
        status: false,
        message: "orderId is required in query",
      });
    }

    const orderIdInt = parseInt(orderId, 10);
    if (isNaN(orderIdInt)) {
      return res.status(400).json({
        status: false,
        message: "Invalid orderId format",
      });
    }
   
    const [result] = await con.query(
      `SELECT o.oid, o.vendor_id, u.id, u.latitude, u.longitude
       FROM deligo.hr_order o
       LEFT JOIN deligo.hr_users u ON o.vendor_id = u.id
       WHERE o.oid = ?`,
      [orderIdInt]
    );

    if (!result || result.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No delivery location found for this orderId",
      });
    }

    return res.status(200).json({
      status: true,
      data: result[0], 
    });
  } catch (error) {
    console.error("Error in getDeliveryLocation:", error);
    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};



