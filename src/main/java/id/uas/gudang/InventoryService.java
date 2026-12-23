package id.uas.gudang;

import org.springframework.jdbc.core.simple.JdbcClient;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
class InventoryService {
    private final JdbcClient db;

    InventoryService(JdbcClient db) {
        this.db = db;
    }

    record Line(@Positive long productId, @Positive int qty) {}
    record NewOrder(@NotBlank @Size(max=100) String partner,
                    @NotEmpty List<@NotNull @Valid Line> items) {}

    @Transactional
    public long create(NewOrder order, String actor) {
        var ids = new HashSet<Long>();
        String kind = null;
        for (var line : order.items().stream().sorted(Comparator.comparingLong(Line::productId)).toList()) {
            if (!ids.add(line.productId()))
                throw new ResponseStatusException(BAD_REQUEST, "Produk yang sama cukup diisi sekali");
            String current = db.sql("SELECT kind FROM products WHERE id=? AND archived_at IS NULL FOR SHARE")
                .param(line.productId()).query(String.class).optional()
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Produk tidak ditemukan"));
            if (kind != null && !kind.equals(current))
                throw new ResponseStatusException(BAD_REQUEST, "Pisahkan pesanan bahan baku dan barang jadi");
            kind = current;
        }
        var key = new GeneratedKeyHolder();
        db.sql("INSERT INTO orders(partner,creator) VALUES(?,?)")
            .params(order.partner().strip(),actor).update(key);
        long id = key.getKey().longValue();
        for (var line : order.items())
            db.sql("INSERT INTO order_items(order_id,product_id,qty) VALUES(?,?,?)")
                .params(id,line.productId(),line.qty()).update();
        return id;
    }

    @Transactional
    public void finish(long id, boolean cancel, String actor) {
        // Lock the order first so retries cannot post the same movement twice.
        var status = db.sql("SELECT status FROM orders WHERE id=? FOR UPDATE")
            .param(id).query(String.class).optional()
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Pesanan tidak ditemukan"));
        if (!status.equals("MENUNGGU"))
            throw new ResponseStatusException(CONFLICT, "Pesanan sudah diproses");
        if (!cancel) {
            // Lock products in the same order even when two carts list them differently.
            var items = db.sql("SELECT product_id,qty FROM order_items WHERE order_id=? ORDER BY product_id")
                .param(id).query(Line.class).list();
            for (var line : items) postMovement(id, line, actor);
        }
        db.sql("UPDATE orders SET status=? WHERE id=?").params(cancel ? "BATAL" : "SELESAI",id).update();
    }

    private void postMovement(long id, Line row, String actor) {
        var product = db.sql("SELECT sku, kind, stock FROM products WHERE id=? FOR UPDATE")
            .param(row.productId()).query(ProductRow.class).single();
        int delta = product.kind().equals("BAHAN") ? row.qty() : -row.qty();
        long balance = (long) product.stock() + delta;
        if (balance < 0 || balance > Integer.MAX_VALUE)
            throw new ResponseStatusException(CONFLICT, product.sku() + (balance < 0 ? " kekurangan stok" : " melebihi kapasitas"));
        db.sql("UPDATE products SET stock=? WHERE id=?").params(balance,row.productId()).update();
        db.sql("INSERT INTO movements(order_id,product_id,delta,balance,actor) VALUES(?,?,?,?,?)")
            .params(id,row.productId(),delta,balance,actor).update();
    }

    record ProductRow(String sku, String kind, int stock) {}
}
