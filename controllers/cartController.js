import con from '../db/db.js';

//=====getMyCart=======
export const getMyCart = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const sql = `
      SELECT 
        u.id  AS vendor_id,
        COALESCE(u.business_name, CONCAT(u.first_name, ' ', u.last_name)) AS vendor_name,
        u.company_name  AS vendor_image,     -- replace with a real image/logo column
        p.pid           AS product_id,
        p.product_name  AS product_name,
        p.product_image AS product_image,
        p.sku           AS sku,
        p.brand         AS brand,
        p.mrp_price     AS mrp,
        COALESCE(coi.unit_price, p.price)    AS price,
        coi.quantity    AS quantity,
        p.product_cat   AS category,
        p.product_sub_cat AS sub_category,
        p.product_unit_id AS product_unit_id
      FROM hr_cart_order_item AS coi
      JOIN hr_product AS p  ON p.pid = coi.product_id
      JOIN hr_users   AS u  ON u.id  = p.vendor_id
      WHERE coi.user_id = ?
        AND coi.quantity > 0
      ORDER BY u.id, p.product_name
    `;

    const [rows] = await con.query(sql, [userId]); // ✅ use `con` instead of `pool`

    // Group by vendor_id
    const byVendor = new Map();

    for (const r of rows) {
      if (!byVendor.has(r.vendor_id)) {
        byVendor.set(r.vendor_id, {
          id: String(r.vendor_id),
          name: r.vendor_name,
          image: r.vendor_image || null, // vendor logo or fallback
          distance: null,                // compute if you store lat/lng
          deliveryTime: null,            // estimate if you track SLA
          items: [],
        });
      }

      byVendor.get(r.vendor_id).items.push({
        id: String(r.product_id),
        name: r.product_name,
        image: r.product_image || null,
        price: Number(r.price),
        mrp: Number(r.mrp ?? r.price),
        quantity: Number(r.quantity),
        isVeg: r.sub_category?.toString().toLowerCase().includes('veg') || null, 
        category: String(r.category ?? ''),
        weight: r.product_unit_id ? `Unit ${r.product_unit_id}` : null,
        sku: r.sku,
        brand: r.brand || null,
      });
    }

    res.json(Array.from(byVendor.values()));

  } catch (error) {
    console.error("Error fetching cart:", error);
    res.status(500).json({ error: "Something went wrong" });
  }
};
