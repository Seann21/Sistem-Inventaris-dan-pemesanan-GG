package id.uas.gudang;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.dao.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api")
class InventoryController {
    private final JdbcClient db;
    private final InventoryService service;

    InventoryController(JdbcClient db, InventoryService service) {
        this.db = db;
        this.service = service;
    }

    @GetMapping("/csrf")
    Map<String,String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken());
    }

    @GetMapping("/products")
    Object products() {
        return db.sql("SELECT id,sku,name,kind,unit,stock,minimum FROM products WHERE archived_at IS NULL ORDER BY sku").query().listOfRows();
    }

    record Product(@NotBlank @Pattern(regexp="[A-Z0-9-]{2,30}") String sku,
                   @NotBlank @Size(max=100) String name,
                   @NotNull @Pattern(regexp="BAHAN|JADI") String kind,
                   @NotBlank @Size(max=20) String unit,
                   @NotNull @PositiveOrZero Integer stock,
                   @NotNull @PositiveOrZero Integer minimum) {}

    @PostMapping("/products")
    @ResponseStatus(CREATED)
    @Transactional
    public void create(@Valid @RequestBody Product p, Authentication auth) {
        db.sql("INSERT INTO products(sku,name,kind,unit,stock,minimum) VALUES(?,?,?,?,?,?)")
            .params(p.sku(),p.name().strip(),p.kind(),p.unit().strip(),p.stock(),p.minimum()).update();
        db.sql("INSERT INTO movements(product_id,delta,balance,actor) SELECT id,stock,stock,? FROM products WHERE sku=?")
            .params(auth.getName(),p.sku()).update();
    }

    record ProductEdit(@NotBlank @Pattern(regexp="[A-Z0-9-]{2,30}") String sku,
                       @NotBlank @Size(max=100) String name,
                       @NotNull @Pattern(regexp="BAHAN|JADI") String kind,
                       @NotBlank @Size(max=20) String unit,
                       @NotNull @PositiveOrZero Integer minimum) {}

    private record CatalogEntry(String sku, String name, String kind, String unit) {}

    private CatalogEntry lockActive(long id) {
        return db.sql("""
            SELECT sku,name,kind,unit FROM products
            WHERE id=? AND archived_at IS NULL FOR UPDATE
            """).param(id).query(CatalogEntry.class).optional()
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND,"Produk tidak ditemukan atau sudah dihapus."));
    }

    private boolean hasPendingOrders(long id) {
        return db.sql("""
            SELECT 1 FROM order_items i JOIN orders o ON o.id=i.order_id
            WHERE i.product_id=? AND o.status='MENUNGGU' LIMIT 1
            """).param(id).query(Integer.class).optional().isPresent();
    }

    @PutMapping("/products/{id}/details")
    @Transactional
    public void edit(@PathVariable long id, @Valid @RequestBody ProductEdit p) {
        var old = lockActive(id);
        boolean pending = hasPendingOrders(id);
        if (pending && (!old.kind().equals(p.kind()) || !old.unit().equals(p.unit().strip())))
            throw new ResponseStatusException(CONFLICT,
                "Jenis dan satuan terkunci selama masih ada pesanan yang menunggu.");

        // Snapshot each historical record only once, before the first subsequent edit.
        db.sql("""
            UPDATE movements SET original_sku=?,original_name=?,original_unit=?
            WHERE product_id=? AND original_sku IS NULL
            """).params(old.sku(),old.name(),old.unit(),id).update();
        db.sql("""
            UPDATE order_items i JOIN orders o ON i.order_id=o.id
            SET i.original_sku=?,i.original_name=?,i.original_unit=?,i.original_kind=?
            WHERE i.product_id=? AND i.original_sku IS NULL AND o.status<>'MENUNGGU'
            """).params(old.sku(),old.name(),old.unit(),old.kind(),id).update();
        db.sql("UPDATE products SET sku=?,name=?,kind=?,unit=?,minimum=? WHERE id=?")
            .params(p.sku(),p.name().strip(),p.kind(),p.unit().strip(),p.minimum(),id).update();
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(NO_CONTENT)
    @Transactional
    public void archive(@PathVariable long id) {
        lockActive(id);
        if (hasPendingOrders(id))
            throw new ResponseStatusException(CONFLICT,
                "Selesaikan atau batalkan pesanan yang menunggu sebelum menghapus produk.");
        db.sql("UPDATE products SET archived_at=CURRENT_TIMESTAMP WHERE id=?").param(id).update();
    }

    record Adjustment(@NotNull @PositiveOrZero Integer stock, @NotNull @PositiveOrZero Integer minimum,
                      @NotNull @PositiveOrZero Integer previous) {}

    @PutMapping("/products/{id}")
    @Transactional
    public void adjust(@PathVariable long id, @Valid @RequestBody Adjustment a, Authentication auth) {
        int stock = db.sql("SELECT stock FROM products WHERE id=? AND archived_at IS NULL FOR UPDATE").param(id).query(Integer.class)
            .optional().orElseThrow(() -> new ResponseStatusException(NOT_FOUND,"Produk tidak ditemukan"));
        if (stock != a.previous()) throw new ResponseStatusException(CONFLICT,"Stok sudah berubah. Muat ulang halaman.");
        db.sql("UPDATE products SET stock=?, minimum=? WHERE id=?").params(a.stock(),a.minimum(),id).update();
        if (stock != a.stock())
            db.sql("INSERT INTO movements(product_id,delta,balance,actor) VALUES(?,?,?,?)")
                .params(id,a.stock()-stock,a.stock(),auth.getName()).update();
    }

    @GetMapping("/orders")
    Object orders() {
        var rows = db.sql("""
            SELECT o.id,o.partner,o.status,o.creator,o.created_at,
                   COALESCE(i.original_kind,p.kind) AS kind,i.product_id,i.qty,
                   COALESCE(i.original_name,p.name) AS name,COALESCE(i.original_sku,p.sku) AS sku,
                   COALESCE(i.original_unit,p.unit) AS unit,p.stock
            FROM orders o JOIN order_items i ON i.order_id=o.id
            JOIN products p ON p.id=i.product_id
            ORDER BY o.id DESC, i.product_id
            """).query().listOfRows();
        var orders = new LinkedHashMap<Long,OrderView>();
        for (var row : rows) {
            long id = ((Number)row.get("id")).longValue();
            var order = orders.computeIfAbsent(id, key -> new OrderView(key,
                row.get("partner").toString(),row.get("status").toString(),row.get("creator").toString(),
                row.get("created_at"),row.get("kind").toString(),new ArrayList<>()));
            order.items().add(new OrderItem(((Number)row.get("product_id")).longValue(),
                row.get("sku").toString(),row.get("name").toString(),row.get("unit").toString(),
                (int)row.get("stock"),(int)row.get("qty")));
        }
        return orders.values();
    }

    record OrderView(long id, String partner, String status, String creator, Object created_at,
                     String kind, List<OrderItem> items) {}
    record OrderItem(long productId, String sku, String name, String unit, int stock, int qty) {}

    @PostMapping("/orders")
    @ResponseStatus(CREATED)
    Map<String,Long> order(@Valid @RequestBody InventoryService.NewOrder o, Authentication auth) {
        return Map.of("id", service.create(o,auth.getName()));
    }

    @PostMapping("/orders/{id}/complete")
    void complete(@PathVariable long id, Authentication auth) {
        service.finish(id,false,auth.getName());
    }

    @PostMapping("/orders/{id}/cancel")
    void cancel(@PathVariable long id, Authentication auth) {
        service.finish(id,true,auth.getName());
    }

    @GetMapping("/movements")
    Object history() {
        return db.sql("""
            SELECT m.id,m.order_id,m.product_id,m.delta,m.balance,m.actor,m.recorded_at,
                   COALESCE(m.original_name,p.name) AS name,COALESCE(m.original_sku,p.sku) AS sku,
                   COALESCE(m.original_unit,p.unit) AS unit FROM movements m
            JOIN products p ON m.product_id=p.id ORDER BY m.id DESC
            """).query().listOfRows();
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> problem(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message",ex.getReason()));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(CONFLICT)
    Object duplicate() {
        return Map.of("message","Kode SKU sudah terdaftar");
    }
}

