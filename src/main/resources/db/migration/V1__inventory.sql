CREATE TABLE products (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 sku VARCHAR(30) NOT NULL UNIQUE,
 name VARCHAR(100) NOT NULL,
 kind ENUM('BAHAN','JADI') NOT NULL,
 unit VARCHAR(20) NOT NULL,
 stock INT NOT NULL CHECK(stock >= 0),
 minimum INT NOT NULL CHECK(minimum >= 0)
);

CREATE TABLE orders (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 product_id BIGINT NOT NULL,
 partner VARCHAR(100) NOT NULL,
 qty INT NOT NULL CHECK(qty > 0),
 status ENUM('MENUNGGU','SELESAI','BATAL') NOT NULL DEFAULT 'MENUNGGU',
 creator VARCHAR(50) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(product_id) REFERENCES products(id)
);

CREATE TABLE movements (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 order_id BIGINT UNIQUE,
 product_id BIGINT NOT NULL,
 delta INT NOT NULL,
 balance INT NOT NULL,
 actor VARCHAR(50) NOT NULL,
 recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(order_id) REFERENCES orders(id),
 FOREIGN KEY(product_id) REFERENCES products(id)
);

INSERT INTO products(sku,name,kind,unit,stock,minimum) VALUES
('BB-001','Tembakau Virginia','BAHAN','kg',1240,500),
('BB-002','Cengkeh kering','BAHAN','kg',85,100),
('BB-003','Kertas ambri','BAHAN','rol',320,100),
('BB-004','Filter selulosa','BAHAN','boks',740,300),
('BJ-001','Surya 16','JADI','karton',480,120),
('BJ-002','International 12','JADI','karton',76,100),
('BJ-003','Signature 12','JADI','karton',350,100),
('BJ-004','Merah 12','JADI','karton',625,150);
INSERT INTO movements(product_id,delta,balance,actor) SELECT id,stock,stock,'Saldo awal' FROM products;
INSERT INTO orders(product_id,partner,qty,creator) VALUES
(2,'Koperasi Tani Makmur',200,'admin'),(5,'Distribusi Jaya Timur',80,'admin'),
(1,'CV Daun Nusantara',350,'admin'),(8,'PT Mitra Niaga',120,'admin');
