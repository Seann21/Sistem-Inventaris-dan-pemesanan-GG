ALTER TABLE products ADD COLUMN archived_at DATETIME NULL;

-- Preserve original labels when the catalog changes.
ALTER TABLE order_items ADD COLUMN original_sku VARCHAR(30),
    ADD COLUMN original_name VARCHAR(100), ADD COLUMN original_unit VARCHAR(20),
    ADD COLUMN original_kind VARCHAR(10);
ALTER TABLE movements ADD COLUMN original_sku VARCHAR(30),
    ADD COLUMN original_name VARCHAR(100), ADD COLUMN original_unit VARCHAR(20);
