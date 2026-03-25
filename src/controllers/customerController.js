const pool = require('../db/pool');

exports.getAll = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customers ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Get customers error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { customer_name, address_line1, address_line2, address_line3, gst, unit_count, pin_code, email } = req.body;
    if (!customer_name) return res.status(400).json({ error: 'Customer name is required' });

    const result = await pool.query(
      `INSERT INTO customers (customer_name, address_line1, address_line2, address_line3, gst, unit_count, pin_code, email)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [customer_name, address_line1 || '', address_line2 || '', address_line3 || '', gst || '', unit_count || 1, pin_code || '', email || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create customer error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { customer_name, address_line1, address_line2, address_line3, gst, unit_count, pin_code, email } = req.body;

    const result = await pool.query(
      `UPDATE customers SET customer_name=$1, address_line1=$2, address_line2=$3, address_line3=$4,
       gst=$5, unit_count=$6, pin_code=$7, email=$8, updated_at=NOW() WHERE id=$9 RETURNING *`,
      [customer_name, address_line1, address_line2, address_line3, gst, unit_count, pin_code, email, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update customer error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM customers WHERE id=$1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer deleted', customer: result.rows[0] });
  } catch (err) {
    console.error('Delete customer error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};