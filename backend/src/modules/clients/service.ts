import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';

interface ClientData {
  name: string;
  phone: string;
  cpf: string;
  address?: string;
  notes?: string;
}

export async function listClients(search?: string) {
  let query = 'SELECT * FROM clients';
  const params: any[] = [];

  if (search) {
    query += ' WHERE name LIKE ? OR cpf LIKE ? OR phone LIKE ?';
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam);
  }

  query += ' ORDER BY created_at DESC';

  return queryAll(query, params);
}

export async function getClient(id: number) {
  const client = queryOne('SELECT * FROM clients WHERE id = ?', [id]);
  
  if (!client) {
    const error = new Error('Cliente não encontrado') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  return client;
}

export async function createClient(data: ClientData) {
  const existing = queryOne<{ id: number }>('SELECT id FROM clients WHERE cpf = ?', [data.cpf]);
  
  if (existing) {
    const error = new Error('CPF já cadastrado') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  const result = db.run(`
    INSERT INTO clients (name, phone, cpf, address, notes)
    VALUES (?, ?, ?, ?, ?)
  `, [data.name, data.phone, data.cpf, data.address || null, data.notes || null]);

  return getClient(result.lastInsertRowid as number);
}

export async function updateClient(id: number, data: ClientData) {
  await getClient(id);

  const existing = queryOne<{ id: number }>(
    'SELECT id FROM clients WHERE cpf = ? AND id != ?',
    [data.cpf, id]
  );
  
  if (existing) {
    const error = new Error('CPF já cadastrado para outro cliente') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  db.run(`
    UPDATE clients 
    SET name = ?, phone = ?, cpf = ?, address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [data.name, data.phone, data.cpf, data.address || null, data.notes || null, id]);

  return getClient(id);
}

export async function deleteClient(id: number) {
  await getClient(id);
  
  const hasLoans = queryOne<{ id: number }>('SELECT id FROM loans WHERE client_id = ? LIMIT 1', [id]);
  
  if (hasLoans) {
    const error = new Error('Cliente possui empréstimos vinculados e não pode ser removido') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  db.run('DELETE FROM clients WHERE id = ?', [id]);
}
