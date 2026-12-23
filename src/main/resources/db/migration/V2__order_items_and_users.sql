CREATE TABLE users (
    username VARCHAR(50) PRIMARY KEY,
    password_hash VARCHAR(100) NOT NULL,
    role ENUM('ADMIN','STAF') NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE order_items (
    order_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    qty INT NOT NULL CHECK (qty > 0),
    PRIMARY KEY (order_id, product_id),
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);
INSERT INTO order_items(order_id, product_id, qty)
SELECT id, product_id, qty FROM orders;

ALTER TABLE movements ADD UNIQUE KEY uq_movement_item (order_id, product_id);
ALTER TABLE movements DROP INDEX order_id;
ALTER TABLE orders DROP FOREIGN KEY orders_ibfk_1, DROP CHECK orders_chk_1;
ALTER TABLE orders DROP COLUMN product_id, DROP COLUMN qty;
