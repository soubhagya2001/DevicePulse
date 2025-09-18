const db = require("../db/db");

class SqlRepository{
    constructor(){
        this.db = db;
    }

    async getTableSchema() {
        const query = `
            SELECT 
                cols.table_schema,
                cols.table_name,
                cols.column_name,
                cols.data_type,
                fk.target_table,
                fk.target_column
            FROM information_schema.columns cols
            LEFT JOIN (
                SELECT
                    kcu.table_schema,
                    kcu.table_name,
                    kcu.column_name,
                    ccu.table_name AS target_table,
                    ccu.column_name AS target_column
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu
                     ON tc.constraint_name = kcu.constraint_name
                    AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage ccu
                     ON ccu.constraint_name = tc.constraint_name
                    AND ccu.table_schema = tc.table_schema
                WHERE tc.constraint_type = 'FOREIGN KEY'
            ) fk
            ON cols.table_schema = fk.table_schema
            AND cols.table_name = fk.table_name
            AND cols.column_name = fk.column_name
            WHERE cols.table_schema NOT IN ('pg_catalog', 'information_schema')
            ORDER BY cols.table_schema, cols.table_name, cols.ordinal_position;
        `;
    
        const result = await this.db.query(query);
        return result.rows;
    }

    async queryToExecute(query){
        const result = await this.db.query(query);
        return result.rows;
    }
    
}

module.exports = SqlRepository;