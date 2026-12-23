package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class V3__DemoUsers extends BaseJavaMigration {
    @Override
    public void migrate(Context context) throws Exception {
        var encoder = new BCryptPasswordEncoder();
        try (var insert = context.getConnection().prepareStatement(
                "INSERT INTO users(username,password_hash,role) VALUES('admin',?,'ADMIN'),('staf',?,'STAF')")) {
            insert.setString(1, "{bcrypt}" + encoder.encode("AdminDemo!23"));
            insert.setString(2, "{bcrypt}" + encoder.encode("StafDemo!23"));
            insert.executeUpdate();
        }
    }
}
