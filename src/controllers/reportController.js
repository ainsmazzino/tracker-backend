const pool = require('../db/pool');

// Field mapping: frontend field name -> SQL expression
const FIELD_MAP = {
  customer_name: 'c.customer_name',
  address_line1: 'c.address_line1',
  address_line2: 'c.address_line2',
  address_line3: 'c.address_line3',
  customer_gst: 'c.gst',
  customer_pin_code: 'c.pin_code',
  customer_email: 'c.email',
  customer_unit: 't.customer_unit',
  item_name: 'i.item_name',
  model_name: 'm.model_name',
  serial_number: 't.serial_number',
  invoice_number: 't.invoice_number',
  invoice_date: 't.invoice_date',
  dc_number: 't.dc_number',
  dc_date: 't.dc_date',
  remarks: 't.remarks',
  created_at: 't.created_at'
};

exports.generate = async (req, res) => {
  try {
    const { selectFields, groupByFields, orderByField, orderDirection, customerFilter } = req.body;

    if (!selectFields || selectFields.length === 0) {
      return res.status(400).json({ error: 'At least one field must be selected' });
    }

    // Validate all fields
    const validFields = Object.keys(FIELD_MAP);
    for (const f of selectFields) {
      if (!validFields.includes(f)) return res.status(400).json({ error: `Invalid field: ${f}` });
    }

    // Build SELECT clause
    const selectCols = selectFields.map(f => `${FIELD_MAP[f]} AS ${f}`).join(', ');

    // Base query
    let query = `SELECT ${selectCols} FROM transactions t
      LEFT JOIN customers c ON t.customer_id = c.id
      LEFT JOIN items i ON t.item_id = i.id
      LEFT JOIN models m ON t.model_id = m.id`;

    const params = [];

    // Customer filter
    if (customerFilter && customerFilter.length > 0 && selectFields.includes('customer_name')) {
      params.push(customerFilter);
      query += ` WHERE c.customer_name = ANY($${params.length})`;
    }

    // GROUP BY
    if (groupByFields && groupByFields.length > 0) {
      const groupCols = groupByFields
        .filter(f => validFields.includes(f))
        .map(f => FIELD_MAP[f]);
      if (groupCols.length > 0) {
        query += ` GROUP BY ${groupCols.join(', ')}`;
        // When grouping, we need all select fields in GROUP BY or use aggregate
        // For simplicity, add all select fields to GROUP BY
        const allSelectCols = selectFields.map(f => FIELD_MAP[f]);
        const combined = [...new Set([...groupCols, ...allSelectCols])];
        query = query.replace(/GROUP BY .+/, `GROUP BY ${combined.join(', ')}`);
      }
    }

    // ORDER BY
    if (orderByField && validFields.includes(orderByField)) {
      const dir = orderDirection === 'desc' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${FIELD_MAP[orderByField]} ${dir}`;
    } 
    const result = await pool.query(query, params);
    res.json({ data: result.rows, fields: selectFields });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ error: 'Server error generating report' });
  }
};