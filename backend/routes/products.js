const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { body, validationResult, query } = require('express-validator');

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1 }).toInt(),
    query('sort').optional().isString(),
    query('order').optional().isIn(['asc', 'desc']),
    query('category').optional().isString()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let { page = 1, limit = 50, sort = 'id', order = 'asc', category } = req.query;
      const offset = (page - 1) * limit;

      const allowedSortFields = ['id', 'name', 'stock', 'category', 'brand'];
      if (!allowedSortFields.includes(sort)) sort = 'id';

      const orderUpper = order && order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

      let whereClause = '';
      const params = [];

      if (category) {
        whereClause = 'WHERE category = ?';
        params.push(category);
      }

      const totalRow = await getAsync(
        `SELECT COUNT(*) as count FROM products ${whereClause}`,
        params
      );
      const total = totalRow ? totalRow.count : 0;

      const rows = await allAsync(
        `SELECT * FROM products ${whereClause} ORDER BY ${sort} ${orderUpper} LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      res.json({
        data: rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (err) {
      console.error('Error fetching products:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.get('/search', async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || name.trim() === '') {
      const rows = await allAsync('SELECT * FROM products');
      return res.json({ data: rows });
    }
    const likeParam = `%${name}%`;
    const rows = await allAsync(
      'SELECT * FROM products WHERE name LIKE ? COLLATE NOCASE',
      [likeParam]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('Error searching products:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, unit, category, brand, stock, status, image } = req.body;

      const existing = await getAsync('SELECT id FROM products WHERE name = ?', [name]);
      if (existing) {
        return res.status(400).json({ error: 'Product with this name already exists' });
      }

      const result = await runAsync(
        `INSERT INTO products (name, unit, category, brand, stock, status, image)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, unit || null, category || null, brand || null, stock, status || null, image || null]
      );

      const created = await getAsync('SELECT * FROM products WHERE id = ?', [result.lastID]);
      res.status(201).json(created);
    } catch (err) {
      console.error('Error creating product:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { name, unit, category, brand, stock, status, image, userInfo } = req.body;

      const existing = await getAsync('SELECT * FROM products WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({ error: 'Product not found' });
      }

      if (name && name !== existing.name) {
        const duplicate = await getAsync(
          'SELECT id FROM products WHERE name = ? AND id != ?',
          [name, id]
        );
        if (duplicate) {
          return res
            .status(400)
            .json({ error: 'Another product with this name already exists' });
        }
      }

      const oldStock = existing.stock;
      const newStock = stock !== undefined ? stock : oldStock;

      const updatedFields = {
        name: name !== undefined ? name : existing.name,
        unit: unit !== undefined ? unit : existing.unit,
        category: category !== undefined ? category : existing.category,
        brand: brand !== undefined ? brand : existing.brand,
        stock: newStock,
        status: status !== undefined ? status : existing.status,
        image: image !== undefined ? image : existing.image
      };

      await runAsync(
        `UPDATE products
         SET name = ?, unit = ?, category = ?, brand = ?, stock = ?, status = ?, image = ?
         WHERE id = ?`,
        [
          updatedFields.name,
          updatedFields.unit,
          updatedFields.category,
          updatedFields.brand,
          updatedFields.stock,
          updatedFields.status,
          updatedFields.image,
          id
        ]
      );

      if (newStock !== oldStock) {
        await runAsync(
          `INSERT INTO inventory_history
            (product_id, old_quantity, new_quantity, change_date, user_info)
           VALUES (?, ?, ?, ?, ?)`,
          [
            id,
            oldStock,
            newStock,
            new Date().toISOString(),
            userInfo || 'system'
          ]
        );
      }

      const updated = await getAsync('SELECT * FROM products WHERE id = ?', [id]);
      res.json(updated);
    } catch (err) {
      console.error('Error updating product:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await getAsync('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await runAsync('DELETE FROM inventory_history WHERE product_id = ?', [id]);
    await runAsync('DELETE FROM products WHERE id = ?', [id]);

    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/import', upload.single('csvFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'CSV file is required' });
  }

  const filePath = req.file.path;
  let added = 0;
  let skipped = 0;

  const products = [];

  fs.createReadStream(filePath)
    .pipe(csv())
    .on('data', row => {
      products.push(row);
    })
    .on('end', async () => {
      try {
        for (const row of products) {
          const name = row.name || row.Name;
          if (!name) {
            skipped++;
            continue;
          }
          const stock = parseInt(row.stock || row.Stock || '0', 10) || 0;
          const unit = row.unit || row.Unit || null;
          const category = row.category || row.Category || null;
          const brand = row.brand || row.Brand || null;
          const status = row.status || row.Status || null;

          const existing = await getAsync('SELECT id FROM products WHERE name = ?', [name]);
          if (existing) {
            skipped++;
          } else {
            await runAsync(
              `INSERT INTO products (name, unit, category, brand, stock, status)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [name, unit, category, brand, stock, status]
            );
            added++;
          }
        }

        fs.unlink(filePath, () => {});

        res.json({
          message: 'Import completed',
          added,
          skipped
        });
      } catch (err) {
        console.error('Error importing CSV:', err);
        fs.unlink(filePath, () => {});
        res.status(500).json({ error: 'Internal server error' });
      }
    })
    .on('error', err => {
      console.error('Error reading CSV file:', err);
      fs.unlink(filePath, () => {});
      res.status(500).json({ error: 'Error reading CSV file' });
    });
});

router.get('/export', async (req, res) => {
  try {
    const rows = await allAsync('SELECT * FROM products');

    const headers = ['id', 'name', 'unit', 'category', 'brand', 'stock', 'status', 'image'];
    const csvLines = [];
    csvLines.push(headers.join(','));

    for (const row of rows) {
      const line = headers
        .map(h => {
          const val = row[h] !== null && row[h] !== undefined ? String(row[h]) : '';
          if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return '"' + val.replace(/"/g, '""') + '"';
          }
          return val;
        })
        .join(',');
      csvLines.push(line);
    }

    const csvData = csvLines.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="products.csv"'
    );
    res.status(200).send(csvData);
  } catch (err) {
    console.error('Error exporting CSV:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/history', async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await allAsync(
      'SELECT * FROM inventory_history WHERE product_id = ? ORDER BY change_date DESC',
      [id]
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('Error fetching history:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
