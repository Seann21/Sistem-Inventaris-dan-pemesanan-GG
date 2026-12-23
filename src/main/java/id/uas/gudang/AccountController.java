package id.uas.gudang;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api")
class AccountController {
    private final JdbcClient db;
    private final PasswordEncoder encoder;

    AccountController(JdbcClient db, PasswordEncoder encoder) {
        this.db = db;
        this.encoder = encoder;
    }

    record ProfileUpdate(@NotBlank @Size(max=100) String fullName,
                         @Email @Size(max=160) String email) {
        String contact() {
            return email == null || email.isBlank() ? null : email.strip();
        }
    }
    record Profile(String username, String fullName, String email, String role) {}
    record PasswordChange(String currentPassword, String newPassword) {}
    record Demo(String username, String password) {}

    @GetMapping("/demo-accounts")
    List<Demo> demos(@Value("${app.demo-accounts:true}") boolean enabled) {
        if (!enabled) return List.of();
        // Only the original public demo credentials can be returned.
        return List.of(new Demo("admin","AdminDemo!23"))
            .stream().filter(demo -> db.sql("SELECT password_hash FROM users WHERE username=? AND enabled=1 AND role='ADMIN'")
                .param(demo.username()).query(String.class).optional()
                .map(hash -> encoder.matches(demo.password(),hash)).orElse(false))
            .toList();
    }

    @GetMapping("/me")
    Profile me(Authentication auth) {
        return db.sql("""
            SELECT username, full_name, email, CONCAT('ROLE_',role) AS role
            FROM users WHERE username=?
            """).param(auth.getName()).query(Profile.class).single();
    }

    @PutMapping("/me")
    Profile edit(@Valid @RequestBody ProfileUpdate data, Authentication auth) {
        db.sql("UPDATE users SET full_name=?,email=? WHERE username=?")
            .params(data.fullName().strip(),data.contact(),auth.getName()).update();
        return me(auth);
    }

    @PutMapping("/me/password")
    @ResponseStatus(NO_CONTENT)
    void changePassword(@RequestBody PasswordChange data, Authentication auth,
                        HttpServletRequest request, HttpServletResponse response) {
        String next = data.newPassword();
        if (next == null || next.isBlank() || next.length() < 8 ||
                next.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(BAD_REQUEST,"Gunakan minimal 8 karakter dan maksimal 72 byte.");
        String hash = db.sql("SELECT password_hash FROM users WHERE username=?")
            .param(auth.getName()).query(String.class).single();
        if (data.currentPassword() == null || !encoder.matches(data.currentPassword(),hash))
            throw new ResponseStatusException(BAD_REQUEST,"Kata sandi saat ini salah.");
        if (encoder.matches(next,hash))
            throw new ResponseStatusException(BAD_REQUEST,"Pilih kata sandi yang berbeda.");
        var user = (SecurityConfig.Account) auth.getPrincipal();
        int updated = db.sql("""
            UPDATE users SET password_hash=?,session_version=session_version+1
            WHERE username=? AND session_version=? AND enabled=1
            """).params(encoder.encode(next),auth.getName(),user.revision).update();
        if (updated != 1)
            throw new ResponseStatusException(CONFLICT,"Sesi berubah. Silakan masuk kembali.");
        new SecurityContextLogoutHandler().logout(request,response,auth);
    }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(CONFLICT)
    Map<String,String> duplicate() {
        return Map.of("message","Email sudah digunakan akun lain.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> problem(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("message",error.getReason()));
    }
}
