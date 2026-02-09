-- Create table for supported Modbus broker types (similar to mqtt_brokers_list)
CREATE TABLE IF NOT EXISTS modbus_brokers_list (
    key SERIAL PRIMARY KEY,
    id VARCHAR(50) UNIQUE NOT NULL, -- e.g., 'MB_TCP'
    name VARCHAR(100) NOT NULL,    -- e.g., 'Modbus TCP'
    url_template VARCHAR(255)      -- e.g., '{host}:{port}'
);

-- Register default Modbus TCP type
INSERT INTO modbus_brokers_list (id, name, url_template)
VALUES ('MB_TCP', 'Modbus TCP', '{host}:{port}')
ON CONFLICT (id) DO NOTHING;

-- Create table for user-specific Modbus connections
CREATE TABLE IF NOT EXISTS user_modbus_connections (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    broker_id VARCHAR(50) REFERENCES modbus_brokers_list(id),
    host VARCHAR(255) NOT NULL,
    port INTEGER DEFAULT 502,
    unit_id INTEGER DEFAULT 1,
    registers JSONB NOT NULL, -- Array of { name, address, type, quantity }
    inserted_by VARCHAR(100),
    date_of_insertion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_by VARCHAR(100),
    modification_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create table for user-defined alert rules
CREATE TABLE IF NOT EXISTS alert_rules (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    condition_expression TEXT NOT NULL, -- e.g., "tag1 + tag2 > 30"
    is_active BOOLEAN DEFAULT TRUE,
    notify_email BOOLEAN DEFAULT TRUE,
    inserted_by VARCHAR(100),
    date_of_insertion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    modified_by VARCHAR(100),
    modification_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
