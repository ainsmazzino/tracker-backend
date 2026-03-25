const pool = require('../db/pool');

exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT i.*, m.model_name FROM items i
       LEFT JOIN models m ON i.model_id = m.id
       ORDER BY i.id DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get items error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get models linked to a specific item name (for transaction dropdown)
exports.getModelsByItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    // Get the item_name for this item, then find all models linked to items with that name
    const item = await pool.query('SELECT item_name FROM items WHERE id = $1', [itemId]);
    if (item.rows.length === 0) return res.status(404).json({ error: 'Item not found' }); 
    const result = await pool.query(
      `SELECT DISTINCT m.id, m.model_name FROM items i
       JOIN models m ON i.model_id = m.id
       WHERE i.item_name = $1 ORDER BY m.model_name`,
      [item.rows[0].item_name]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get models by item error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { item_name, model_id } = req.body;
    if (!item_name || !model_id) {
      return res.status(400).json({ error: 'Item name and model are required' });
    } 
    const result = await pool.query(
      'INSERT INTO items (item_name, model_id) VALUES ($1, $2) RETURNING *',
      [item_name, model_id]
    ); 
    // Fetch with model name joined
    const full = await pool.query(
      `SELECT i.*, m.model_name FROM items i
       LEFT JOIN models m ON i.model_id = m.id WHERE i.id = $1`,
      [result.rows[0].id]
    );
    res.status(201).json(full.rows[0]);
  } catch (err) {
    console.error('Create item error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { item_name, model_id } = req.body; 
    const result = await pool.query(
      'UPDATE items SET item_name=$1, model_id=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
      [item_name, model_id, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' }); 
    const full = await pool.query(
     `SELECT i.*, m.model_name FROM items i
      LEFT JOIN models m ON i.model_id = m.id WHERE i.id = $1`,
     [result.rows[0].id]
    );
    res.json(full.rows[0]);
  } catch (err) {
    console.error('Update item error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM items WHERE id=$1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ message: 'Item deleted', item: result.rows[0] });
  } catch (err) {
    console.error('Delete item error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};