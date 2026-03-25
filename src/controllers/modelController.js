const pool = require('../db/pool');

exports.getAll = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM models ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Get models error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { model_name } = req.body;
    if (!model_name) return res.status(400).json({ error: 'Model name is required' });

    const result = await pool.query(
      'INSERT INTO models (model_name) VALUES ($1) RETURNING *',
      [model_name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create model error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { model_name } = req.body;

   const result = await pool.query(
     'UPDATE models SET model_name=$1, updated_at=NOW() WHERE id=$2 RETURNING *',
     [model_name, id]
   );
   if (result.rows.length === 0) return res.status(404).json({ error: 'Model not found' });
   res.json(result.rows[0]);
  } catch (err) {
    console.error('Update model error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM models WHERE id=$1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Model not found' });
    res.json({ message: 'Model deleted', model: result.rows[0] });
  } catch (err) {
    console.error('Delete model error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};