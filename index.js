const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const app = express();
app.use(express.json());
// создание бд файла
const db = new sqlite3.Database('./db.sqlite', (err) => {
  if (err) {
    console.error('Cannot open DB', err);
    process.exit(1);
  }
});

// Инициализация таблицы (самая простая)
db.run(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    qty INTEGER DEFAULT 0
  )
`);

// Тестовый роут
app.get('/ping', (req, res) => res.send('pong'));

// Получить все записи
app.get('/items', (req, res) => {
  db.all('SELECT * FROM items ORDER BY id', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Создать запись
app.post('/items', (req, res) => {
  const { name, qty = 0 } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  db.run('INSERT INTO items (name, qty) VALUES (?, ?)', [name, qty], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, name, qty });
  });
});

// Получить одну запись
app.get('/items/:id', (req, res) => {
  db.get('SELECT * FROM items WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });
});

// Обновить запись
app.put('/items/:id', (req, res) => {
  const { name, qty } = req.body;
  if (name === undefined && qty === undefined) return res.status(400).json({ error: 'Nothing to update' });

  db.get('SELECT * FROM items WHERE id = ?', [req.params.id], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const newName = name !== undefined ? name : existing.name;
    const newQty = qty !== undefined ? qty : existing.qty;

    db.run('UPDATE items SET name = ?, qty = ? WHERE id = ?', [newName, newQty, req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: Number(req.params.id), name: newName, qty: newQty });
    });
  });
});

// Удалить запись
app.delete('/items/:id', (req, res) => {
  db.run('DELETE FROM items WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  });
});

// Закрыть БД при остановке
process.on('SIGINT', () => {
  db.close(() => process.exit(0));
});

const PORT =  3000;
app.listen(PORT, () => console.log(`Listening ${PORT}`));