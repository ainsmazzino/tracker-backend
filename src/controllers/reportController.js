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
  invoice_date_date: 'DATE(t.invoice_date)',
  invoice_date_month: "TO_CHAR(t.invoice_date, 'YYYY-MM')",
  invoice_date_year: "TO_CHAR(t.invoice_date, 'YYYY')",
  dc_number: 't.dc_number',
  dc_date: 't.dc_date',
  remarks: 't.remarks',
  created_at: 't.created_at'
};

// Count box field mapping: key -> what to COUNT
const COUNT_FIELD_MAP = {
  item_name: { sql: 'i.id', label: 'Item Count' },
  customer_name: { sql: 'c.id', label: 'Customer Count' },
  model_name: { sql: 'm.id', label: 'Model Count' },
  invoice_date_date: { sql: 't.invoice_date', label: 'Date Count' },
  invoice_date_month: { sql: "TO_CHAR(t.invoice_date, 'YYYY-MM')", label: 'Month Count' },
  invoice_date_year: { sql: "TO_CHAR(t.invoice_date, 'YYYY')", label: 'Year Count' },
  address_line2: { sql: 'c.address_line2', label: 'Address Line 2 Count' },
  address_line3: { sql: 'c.address_line3', label: 'Address Line 3 Count' }
};

exports.generate = async (req, res) => {
  try {
    const { selectFields, groupByFields, orderByField, orderDirection, customerFilter, countFields } = req.body;

    if (!selectFields || selectFields.length === 0) {
      return res.status(400).json({ error: 'At least one field must be selected' });
    }

    const validFields = Object.keys(FIELD_MAP);
    for (const f of selectFields) {
      if (!validFields.includes(f)) {
        return res.status(400).json({ error: 'Invalid field: ' + f });
      }
    }

    // Check if this is a count-based report
    const isCountReport = countFields && countFields.length > 0;

    let selectCols;
    let needsGroupBy = false;
    let returnFields;

    if (isCountReport) {
      // Build SELECT with selection fields + COUNT fields
      const selParts = selectFields.map(f => FIELD_MAP[f] + ' AS ' + f);

      const countParts = [];
      const countLabels = [];
      for (const cf of countFields) {
        if (!COUNT_FIELD_MAP[cf]) continue;
        const info = COUNT_FIELD_MAP[cf];
        const alias = cf + '_count';
        countParts.push('COUNT(DISTINCT ' + info.sql + ') AS ' + alias);
        countLabels.push(alias);
      }

      selectCols = selParts.concat(countParts).join(', ');
      returnFields = selectFields.concat(countLabels);
      needsGroupBy = true;
    } else {
      selectCols = selectFields.map(f => FIELD_MAP[f] + ' AS ' + f).join(', ');
      returnFields = selectFields;
    }

    let query = 'SELECT ' + selectCols + ' FROM transactions t'
      + ' LEFT JOIN customers c ON t.customer_id = c.id'
      + ' LEFT JOIN items i ON t.item_id = i.id'
      + ' LEFT JOIN models m ON t.model_id = m.id';

    const params = [];

    // Customer filter
    if (customerFilter && customerFilter.length > 0 && selectFields.includes('customer_name')) {
      params.push(customerFilter);
      query += ' WHERE c.customer_name = ANY($' + params.length + ')';
    }

    // GROUP BY
    if (isCountReport) {
      // Group by all selection fields
      const groupCols = selectFields.map(f => FIELD_MAP[f]);
      query += ' GROUP BY ' + groupCols.join(', ');
    } else if (groupByFields && groupByFields.length > 0) {
      const groupCols = groupByFields
        .filter(f => validFields.includes(f))
        .map(f => FIELD_MAP[f]);
      if (groupCols.length > 0) {
        const allSelectCols = selectFields.map(f => FIELD_MAP[f]);
        const combined = [];
        const seen = new Set();
        for (const col of groupCols.concat(allSelectCols)) {
          if (!seen.has(col)) { seen.add(col); combined.push(col); }
        }
        query += ' GROUP BY ' + combined.join(', ');
      }
    }

    // ORDER BY
    if (orderByField && validFields.includes(orderByField)) {
      const dir = orderDirection === 'desc' ? 'DESC' : 'ASC';
      query += ' ORDER BY ' + FIELD_MAP[orderByField] + ' ' + dir;
    } else if (isCountReport && countFields.length > 0) {
      // Default: order by first count field descending
      const firstCountAlias = countFields[0] + '_count';
      query += ' ORDER BY ' + firstCountAlias + ' DESC';
    }

    const result = await pool.query(query, params);
    res.json({ data: result.rows, fields: returnFields });
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({ error: 'Server error generating report' });
  }
};