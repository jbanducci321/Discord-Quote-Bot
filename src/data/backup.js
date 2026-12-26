import mysql from 'mysql2/promise';
import { openConnection } from '../../db.js';

const NUMERIC_TYPES = new Set([
    'TINY', 'SHORT', 'LONG', 'INT24', 'LONGLONG', 'FLOAT', 'DOUBLE', 'DECIMAL', 'NEWDECIMAL', 'YEAR'
]);

// Keeps every value exactly as MySQL prints it, so dates and big numbers survive the round trip
function readRawValue(field) {
    // TEXT columns arrive as BLOB. Fail on anything that isn't clean text rather than corrupt it.
    if (field.type.includes('BLOB') || field.type === 'BIT' || field.type === 'GEOMETRY') {
        const buffer = field.buffer();
        return buffer === null ? null : new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    }

    const value = field.string();
    return value !== null && NUMERIC_TYPES.has(field.type) ? mysql.raw(value) : value;
}

// Builds one .sql file with the structure and rows of every quote_bot_ table. Only reads from the
// database. To restore, import the file into an empty database (e.g. phpMyAdmin's Import tab).
export async function buildBackup() {
    const connection = await openConnection();

    try {
        await connection.query("SET time_zone = '+00:00'");
        await connection.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');

        const [tableRows] = await connection.query("SHOW TABLES LIKE 'quote\\_bot\\_%'");
        const tables = tableRows.map(row => Object.values(row)[0]);

        if (tables.length === 0) {
            throw new Error('No quote_bot_ tables found to back up.');
        }

        const lines = [
            `-- Quote bot backup, ${new Date().toISOString()}`,
            'SET NAMES utf8mb4;',
            "SET time_zone = '+00:00';"
        ];
        let rowCount = 0;

        for (const table of tables) {
            const tableId = mysql.escapeId(table);
            const [[structure]] = await connection.query(`SHOW CREATE TABLE ${tableId}`);
            const [rows, fields] = await connection.query({
                sql: `SELECT * FROM ${tableId} ORDER BY 1`,
                rowsAsArray: true,
                typeCast: readRawValue
            });
            const columns = fields.map(field => mysql.escapeId(field.name)).join(', ');

            lines.push('', `-- ${table}: ${rows.length} rows`, `${structure['Create Table']};`);

            for (const row of rows) {
                const values = row.map(value => mysql.escape(value)).join(', ');
                lines.push(`INSERT INTO ${tableId} (${columns}) VALUES (${values});`);
            }

            rowCount += rows.length;
        }

        return { sql: lines.join('\n') + '\n', tableCount: tables.length, rowCount };
    } finally {
        connection.destroy();
    }
}
