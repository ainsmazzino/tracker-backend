const pool = require('../db/pool');

exports.getAll = async (req, res) => {
  try {
    const query = [
      'SELECT t.*,',
      'c.customer_name, c.address_line1, c.address_line2, c.address_line3,',
      'c.gst AS customer_gst, c.pin_code AS customer_pin_code,',
      'c.email AS customer_email, c.unit_count,',
      'i.item_name, m.model_name',
      'FROM transactions t',
      'LEFT JOIN customers c ON t.customer_id = c.id',
      'LEFT JOIN items i ON t.item_id = i.id',
      'LEFT JOIN models m ON t.model_id = m.id',
      'ORDER BY t.id DESC'
    ].join(' ');

    const result = await pool.query(query);

    const txIds = result.rows.map(r => r.id);
    let attachments = [];
    if (txIds.length > 0) {
      const attResult = await pool.query(
        'SELECT * FROM transaction_attachments WHERE transaction_id = ANY($1)',
        [txIds]
      );
      attachments = attResult.rows;
    }

    const data = result.rows.map(row => ({
      ...row,
      attachments: attachments.filter(a => a.transaction_id === row.id)
    }));

    res.json(data);
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      customer_id, customer_unit, item_id, model_id,
      serial_number, invoice_number, invoice_date,
      dc_number, dc_date, remarks
    } = req.body;

    if (!customer_id) {
      return res.status(400).json({ error: 'Customer is required' });
    }

    const query = [
      'INSERT INTO transactions',
      '(customer_id, customer_unit, item_id, model_id,',
      'serial_number, invoice_number, invoice_date,',
      'dc_number, dc_date, remarks)',
      'VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      'RETURNING *'
    ].join(' ');

    const result = await pool.query(query, [
      customer_id,
      customer_unit || '',
      item_id || null,
      model_id || null,
      serial_number || '',
      invoice_number || '',
      invoice_date || null,
      dc_number || '',
      dc_date || null,
      remarks || ''
    ]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create transaction error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.uploadAttachments = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const inserted = [];
    for (const file of files) {
      const result = await pool.query(
        'INSERT INTO transaction_attachments (transaction_id, file_name, file_url, file_size) VALUES ($1, $2, $3, $4) RETURNING *',
        [transactionId, file.originalname, '/uploads/' + file.filename, file.size]
      );
      inserted.push(result.rows[0]);
    }

    res.status(201).json(inserted);
  } catch (err) {
    console.error('Upload attachments error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      customer_id, customer_unit, item_id, model_id,
      serial_number, invoice_number, invoice_date,
      dc_number, dc_date, remarks
    } = req.body;

    const query = [
      'UPDATE transactions SET',
      'customer_id=$1, customer_unit=$2, item_id=$3, model_id=$4,',
      'serial_number=$5, invoice_number=$6, invoice_date=$7,',
      'dc_number=$8, dc_date=$9, remarks=$10, updated_at=NOW()',
      'WHERE id=$11 RETURNING *'
    ].join(' ');

    const result = await pool.query(query, [
      customer_id, customer_unit, item_id, model_id,
      serial_number, invoice_number, invoice_date,
      dc_number, dc_date, remarks, id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update transaction error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM transaction_attachments WHERE transaction_id=$1', [id]);
    const result = await pool.query('DELETE FROM transactions WHERE id=$1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};