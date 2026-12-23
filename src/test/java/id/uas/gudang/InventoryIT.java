package id.uas.gudang;

import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:mysql://127.0.0.1:33316/gudang_test")
class InventoryIT {
    @Autowired InventoryService service;
    @Autowired JdbcClient db;

    @BeforeEach
    void reset() {
        db.sql("DELETE FROM movements WHERE order_id IS NOT NULL").update();
        db.sql("UPDATE orders SET status='MENUNGGU'").update();
        db.sql("UPDATE products SET stock=100").update();
    }

    int stock(int id) {
        return db.sql("SELECT stock FROM products WHERE id=?").param(id).query(Integer.class).single();
    }

    @Test void multipleProducts() {
        long id = order(10,20);
        service.finish(id,false,"admin");
        assertEquals(90,stock(5));
        assertEquals(80,stock(6));
        assertEquals(2,db.sql("SELECT COUNT(*) FROM movements WHERE order_id=?").param(id).query(Integer.class).single());
    }

    @Test void rollbackEntireOrder() {
        long id = order(10,101);
        assertThrows(ResponseStatusException.class, () -> service.finish(id,false,"admin"));
        assertEquals(100,stock(5));
        assertEquals(100,stock(6));
        assertEquals(0,db.sql("SELECT COUNT(*) FROM movements WHERE order_id=?").param(id).query(Integer.class).single());
        assertEquals("MENUNGGU",db.sql("SELECT status FROM orders WHERE id=?").param(id).query(String.class).single());
    }

    long order(int a,int b) {
        return service.create(new InventoryService.NewOrder("Test",java.util.List.of(
            new InventoryService.Line(5,a),new InventoryService.Line(6,b))),"admin");
    }

    @Test void receiptAndCancellation() {
        service.finish(1,false,"admin");
        assertEquals(300,stock(2));
        service.finish(2,true,"admin");
        assertThrows(ResponseStatusException.class, () -> service.finish(2,false,"admin"));
        assertEquals(100,stock(5));
    }

    @Test void insufficientStockRollsBack() {
        assertThrows(ResponseStatusException.class, () -> service.finish(4,false,"admin"));
        assertEquals(100,stock(8));
        assertEquals("MENUNGGU",db.sql("SELECT status FROM orders WHERE id=4").query(String.class).single());
    }

    @Test void simultaneousSubmissions() throws Exception {
        var pool = Executors.newFixedThreadPool(2);
        var barrier = new CyclicBarrier(2);
        Callable<Integer> send = () -> {
            barrier.await(5,TimeUnit.SECONDS);
            try {
                service.finish(2,false,"admin");
                return 1;
            } catch(ResponseStatusException e) {
                assertEquals(409,e.getStatusCode().value());
                return 0;
            }
        };
        try {
            var a = pool.submit(send);
            var b = pool.submit(send);
            assertEquals(1,a.get()+b.get());
            assertEquals(20,stock(5));
            assertEquals(1,db.sql("SELECT COUNT(*) FROM movements WHERE order_id=2").query(Integer.class).single());
        } finally {
            pool.shutdownNow();
        }
    }
}
