package id.uas.gudang;

import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import java.util.List;
import java.io.IOException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class SecurityConfig {
    static final class Account extends User {
        final long revision;

        Account(String name, String hash, boolean enabled, String role, long revision) {
            super(name, hash, enabled, true, true, true,
                List.of(new SimpleGrantedAuthority("ROLE_" + role)));
            this.revision = revision;
        }
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    UserDetailsService users(JdbcClient db) {
        return username -> db.sql("""
                SELECT username,password_hash,enabled,role,session_version
                FROM users WHERE username=? AND role='ADMIN'
                """).param(username)
            .query((rs,n) -> new Account(rs.getString(1),rs.getString(2),rs.getBoolean(3),
                rs.getString(4),rs.getLong(5)))
            .optional().orElseThrow(() -> new UsernameNotFoundException("Akun tidak ditemukan"));
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, JdbcClient db) throws Exception {
        // Compare against the revision captured at authentication, even after reactivation.
        http.addFilterBefore(new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                            FilterChain chain) throws IOException, ServletException {
                var auth = SecurityContextHolder.getContext().getAuthentication();
                if (request.getServletPath().startsWith("/api/") && auth != null
                        && auth.getPrincipal() instanceof Account user
                        && db.sql("SELECT 1 FROM users WHERE username=? AND role='ADMIN' AND enabled=1 AND session_version=?")
                            .params(user.getUsername(),user.revision).query(Integer.class).optional().isEmpty()) {
                    new SecurityContextLogoutHandler().logout(request,response,auth);
                    response.setStatus(401);
                    return;
                }
                chain.doFilter(request,response);
            }
        }, AuthorizationFilter.class);
        return http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/index.html", "/assets/**", "/api/csrf", "/api/demo-accounts", "/error").permitAll()
                .anyRequest().hasRole("ADMIN"))
            .exceptionHandling(e -> e.authenticationEntryPoint((req,res,ex) -> res.setStatus(401)))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((req,res,a) -> res.setStatus(204))
                .failureHandler((req,res,e) -> res.setStatus(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((req,res,a) -> res.setStatus(204)))
            .build();
    }
}

